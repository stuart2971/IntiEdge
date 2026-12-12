/* Public IntiEdge Insights page: lists published posts, or renders a single
   post when ?post=<id> is present. Reads from Supabase using the public anon
   key (Row Level Security limits anon access to published posts only). */
(function () {
  var statusEl = document.getElementById('insightsStatus');
  var listEl = document.getElementById('insightsList');
  var detailEl = document.getElementById('insightsDetail');
  var toolsEl = document.getElementById('insightsTools');
  var searchEl = document.getElementById('insightsSearch');
  var categoryEl = document.getElementById('insightsCategory');
  var sortEl = document.getElementById('insightsSort');
  var format = window.IEInsightFormat;
  var posts = [];

  var url = window.IE_SUPABASE_URL, key = window.IE_SUPABASE_ANON_KEY;

  function setStatus(msg) {
    statusEl.textContent = msg;
    statusEl.style.display = 'block';
  }
  function escapeText(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : s;
    return d.innerHTML;
  }
  function fmtDate(s) {
    try {
      return new Date(s).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return ''; }
  }
  // Post bodies are stored as HTML (from the visual editor) and sanitized before
  // display; posts written earlier in Markdown are still rendered by the
  // Markdown renderer. Both paths block scripts/unsafe URLs.
  function renderBody(body) {
    if (!body) return '';
    if (/^\s*</.test(body)) {
      // Quill's getSemanticHTML stored every word space as &nbsp;, which stops
      // the browser from wrapping lines; restore normal spaces before display.
      body = body.replace(/&nbsp;| /g, ' ');
      if (window.DOMPurify) {
        return window.DOMPurify.sanitize(body, {
          ALLOWED_TAGS: ['h2', 'h3', 'h4', 'p', 'br', 'strong', 'em', 'u', 's', 'a', 'ul', 'ol', 'li', 'blockquote', 'img', 'code', 'pre', 'hr', 'span'],
          ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title'],
          ALLOWED_URI_REGEXP: /^(https?:|mailto:|#|\/)/i
        });
      }
      return '';
    }
    return window.ieRenderMarkdown(body);
  }

  var postId = new URLSearchParams(location.search).get('post');
  // Single-post view slims the hero (CSS hides its h1/lede) so the post title
  // is the page's only h1.
  if (postId) { document.body.classList.add('post-view'); }

  if (!url || !key || typeof window.supabase === 'undefined') {
    listEl.style.display = 'none';
    setStatus('Insights are coming soon. Check back shortly.');
    return;
  }

  var sb = window.supabase.createClient(url, key);

  if (postId) { loadDetail(postId); } else { loadList(); }

  function loadList() {
    sb.from('posts')
      .select('id,title,excerpt,body,created_at')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .then(function (res) {
        if (res.error) { setStatus('Insights are temporarily unavailable. Please try again later.'); return; }
        var rows = res.data || [];
        if (!rows.length) { setStatus('No insights published yet. Check back soon.'); return; }
        posts = rows.map(function (p) {
          var parts = format.splitExcerpt(p.excerpt);
          p.category = parts.category;
          p.summary = parts.summary;
          p.searchText = format.normalize([p.title, p.excerpt, format.plainText(p.body)].join(' '));
          return p;
        });
        var categories = Array.from(new Set(posts.map(function (p) { return p.category; }).filter(Boolean))).sort();
        categoryEl.innerHTML = '<option value="">All categories</option>' + categories.map(function (c) {
          return '<option value="' + escapeText(c).replace(/"/g, '&quot;') + '">' + escapeText(c) + '</option>';
        }).join('') + (posts.some(function (p) { return !p.category; }) ? '<option value="__none">Uncategorized</option>' : '');
        toolsEl.hidden = false;
        renderList();
      }).catch(function () { setStatus('Insights are temporarily unavailable. Please try again later.'); });
  }

  function renderList() {
    var words = format.normalize(searchEl.value).split(' ').filter(Boolean);
    var rows = posts.filter(function (p) {
      return (!categoryEl.value || (categoryEl.value === '__none' ? !p.category : p.category === categoryEl.value)) &&
        words.every(function (word) { return p.searchText.indexOf(word) !== -1; });
    }).sort(function (a, b) {
      return (new Date(a.created_at) - new Date(b.created_at)) * (sortEl.value === 'oldest' ? 1 : -1) || a.title.localeCompare(b.title);
    });
    document.getElementById('insightsCount').textContent = rows.length + ' of ' + posts.length + ' insights · ' + (sortEl.value === 'oldest' ? 'Oldest first' : 'Newest first');
    statusEl.style.display = 'none';
    if (!rows.length) setStatus('No insights match your search. Try another keyword or reset the filters.');
    listEl.innerHTML = rows.map(function (p) {
          return '<a class="post-card" href="insights.html?post=' + encodeURIComponent(p.id) + '">' +
            '<div class="date">' + fmtDate(p.created_at) + '</div>' +
            (p.category ? '<span class="post-category">' + escapeText(p.category) + '</span>' : '') +
            '<h3>' + escapeText(p.title) + '</h3>' +
            (p.summary ? '<p>' + escapeText(p.summary) + '</p>' : '') +
            '<span class="more">Read more</span></a>';
        }).join('');
        listEl.style.display = '';
  }
  toolsEl.addEventListener('submit', function (e) { e.preventDefault(); });
  searchEl.addEventListener('input', renderList);
  categoryEl.addEventListener('change', renderList);
  sortEl.addEventListener('change', renderList);
  toolsEl.addEventListener('reset', function (e) {
    e.preventDefault();
    searchEl.value = ''; categoryEl.value = ''; sortEl.value = 'newest';
    renderList();
  });

  function loadDetail(id) {
    listEl.style.display = 'none';
    sb.from('posts')
      .select('*')
      .eq('id', id)
      .eq('published', true)
      .maybeSingle()
      .then(function (res) {
        if (res.error || !res.data) {
          setStatus('That insight could not be found.');
          detailEl.innerHTML = '<a class="more" href="insights.html">Back to all insights</a>';
          detailEl.style.display = '';
          return;
        }
        var p = res.data;
        detailEl.innerHTML =
          '<a class="back more" href="insights.html">Back to all insights</a>' +
          '<div class="date">' + fmtDate(p.created_at) + '</div>' +
          '<h1>' + escapeText(p.title) + '</h1>' +
          '<div class="post-body">' + renderBody(p.body || '') + '</div>';
        detailEl.style.display = '';
        document.title = p.title + ' | IntiEdge Insights';
      });
  }
})();
