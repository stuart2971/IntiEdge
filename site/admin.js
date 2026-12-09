/* IntiEdge Insights admin: email/password login (no sign-up) and a post editor.
   All writes are authorized server-side by Supabase Row Level Security, which
   only permits the configured admin email to create/update/delete posts. */
(function () {
  var url = window.IE_SUPABASE_URL, key = window.IE_SUPABASE_ANON_KEY;

  var notConfigured = document.getElementById('notConfigured');
  var loginView = document.getElementById('loginView');
  var adminView = document.getElementById('adminView');

  if (!url || !key || typeof window.supabase === 'undefined') {
    notConfigured.style.display = 'block';
    return;
  }

  var sb = window.supabase.createClient(url, key);
  var editingId = null;

  // ---- elements ----
  var loginForm = document.getElementById('loginForm');
  var loginEmail = document.getElementById('loginEmail');
  var loginPassword = document.getElementById('loginPassword');
  var loginStatus = document.getElementById('loginStatus');

  var whoami = document.getElementById('whoami');
  var postForm = document.getElementById('postForm');
  var fTitle = document.getElementById('fTitle');
  var fExcerpt = document.getElementById('fExcerpt');
  var fDate = document.getElementById('fDate');
  var fPublished = document.getElementById('fPublished');
  var formTitle = document.getElementById('formTitle');
  var saveStatus = document.getElementById('saveStatus');
  var resetBtn = document.getElementById('resetBtn');
  var postsAdmin = document.getElementById('postsAdmin');
  var editorStatus = document.getElementById('editorStatus');
  var fImage = document.getElementById('fImage');

  var pwForm = document.getElementById('pwForm');
  var pwNew = document.getElementById('pwNew');
  var pwStatus = document.getElementById('pwStatus');
  var signOutBtn = document.getElementById('signOutBtn');

  function escapeText(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }
  function fmtDate(s) { try { return new Date(s).toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return ''; } }

  // ---- visual (WYSIWYG) editor: Quill ----
  function setEditorStatus(msg, isErr) {
    editorStatus.textContent = msg || '';
    editorStatus.className = 'editor-status' + (msg ? ' show' : '') + (isErr ? ' err' : '');
  }

  var quill = new Quill('#editor', {
    theme: 'snow',
    placeholder: 'Write your insight here. Use the toolbar to add headings, bold, lists, links, and images.',
    modules: {
      toolbar: {
        container: [
          [{ header: [2, 3, 4, false] }],
          ['bold', 'italic', 'underline'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          ['blockquote', 'link', 'image'],
          ['clean']
        ],
        handlers: { image: function () { fImage.click(); } }
      }
    }
  });

  // New posts are stored as HTML. Posts written earlier in Markdown are upgraded
  // to HTML the first time they are opened for editing.
  function bodyToHtml(body) {
    if (!body) return '';
    if (/^\s*</.test(body)) return body;                       // already HTML
    return window.ieRenderMarkdown ? window.ieRenderMarkdown(body) : body;
  }
  function setEditorHtml(html) {
    quill.setContents([]);
    if (html) quill.clipboard.dangerouslyPasteHTML(html);
  }
  function getEditorHtml() {
    var html = quill.getSemanticHTML();
    // Quill represents an empty editor as an empty paragraph / lone <br>.
    if (/^\s*(<p>\s*(<br\s*\/?>)?\s*<\/p>\s*)*$/i.test(html)) return '';
    // getSemanticHTML writes every word space as &nbsp;, which would stop the
    // public page from wrapping lines; store normal spaces instead.
    return html.replace(/&nbsp;| /g, ' ');
  }

  // ---- image upload (Supabase Storage bucket 'insights-images', public) ----
  fImage.addEventListener('change', function () {
    var file = fImage.files && fImage.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { setEditorStatus('Please choose an image file.', true); fImage.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) { setEditorStatus('Image is over 5 MB. Please use a smaller file.', true); fImage.value = ''; return; }
    setEditorStatus('Uploading image...', false);
    var ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    var path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    sb.storage.from('insights-images').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type })
      .then(function (res) {
        if (res.error) { setEditorStatus('Upload failed: ' + res.error.message, true); fImage.value = ''; return; }
        var pub = sb.storage.from('insights-images').getPublicUrl(path);
        var publicUrl = pub && pub.data && pub.data.publicUrl;
        if (!publicUrl) { setEditorStatus('Uploaded, but no public URL was returned.', true); fImage.value = ''; return; }
        var range = quill.getSelection(true);
        var at = range ? range.index : quill.getLength();
        quill.insertEmbed(at, 'image', publicUrl, 'user');
        quill.setSelection(at + 1, 0);
        setEditorStatus('Image added.', false);
        fImage.value = '';
      });
  });

  sb.auth.getSession().then(function (r) {
    if (r.data.session) { enterAdmin(r.data.session); }
    else { loginView.style.display = 'block'; }
  });

  // ---- login ----
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    loginStatus.textContent = 'Signing in...';
    loginStatus.className = 'form-status';
    sb.auth.signInWithPassword({ email: loginEmail.value.trim(), password: loginPassword.value })
      .then(function (res) {
        if (res.error) { loginStatus.textContent = res.error.message || 'Sign-in failed.'; loginStatus.className = 'form-status err'; return; }
        loginPassword.value = '';
        enterAdmin(res.data.session);
      });
  });

  function enterAdmin(session) {
    loginView.style.display = 'none';
    adminView.style.display = 'block';
    var email = session && session.user ? session.user.email : '';
    whoami.textContent = email;
    loadPosts();
  }

  // ---- list posts (author sees drafts + published via RLS) ----
  function loadPosts() {
    postsAdmin.innerHTML = '<p class="muted-note">Loading...</p>';
    sb.from('posts').select('id,title,published,created_at').order('created_at', { ascending: false })
      .then(function (res) {
        if (res.error) { postsAdmin.innerHTML = '<p class="form-status err">Could not load posts: ' + escapeText(res.error.message) + '</p>'; return; }
        var rows = res.data || [];
        if (!rows.length) { postsAdmin.innerHTML = '<p class="muted-note">No posts yet. Write your first insight above.</p>'; return; }
        postsAdmin.innerHTML = rows.map(function (p) {
          return '<div class="post-row" data-id="' + p.id + '">' +
            '<div class="pr-main"><b>' + escapeText(p.title) + '</b>' +
            '<span class="pr-meta">' + fmtDate(p.created_at) + ' &middot; ' +
            (p.published ? '<span class="pill-on">Published</span>' : '<span class="pill-off">Draft</span>') + '</span></div>' +
            '<div class="pr-actions"><button type="button" class="mini" data-act="edit">Edit</button>' +
            '<button type="button" class="mini danger" data-act="del">Delete</button></div></div>';
        }).join('');
      });
  }

  postsAdmin.addEventListener('click', function (e) {
    var btn = e.target.closest('button'); if (!btn) return;
    var row = e.target.closest('.post-row'); var id = row && row.getAttribute('data-id');
    if (!id) return;
    if (btn.getAttribute('data-act') === 'edit') { startEdit(id); }
    else if (btn.getAttribute('data-act') === 'del') { del(id); }
  });

  function startEdit(id) {
    sb.from('posts').select('*').eq('id', id).single().then(function (res) {
      if (res.error || !res.data) { return; }
      var p = res.data;
      editingId = p.id;
      fTitle.value = p.title || '';
      fExcerpt.value = p.excerpt || '';
      fDate.value = p.created_at ? String(p.created_at).slice(0, 10) : '';
      setEditorHtml(bodyToHtml(p.body));
      fPublished.checked = !!p.published;
      formTitle.textContent = 'Edit post';
      resetBtn.style.display = '';
      setEditorStatus('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function del(id) {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    sb.from('posts').delete().eq('id', id).then(function (res) {
      if (res.error) { window.alert('Delete failed: ' + res.error.message); return; }
      if (editingId === id) resetForm();
      loadPosts();
    });
  }

  // ---- save (insert or update) ----
  postForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = fTitle.value.trim();
    if (!title) { saveStatus.textContent = 'A title is required.'; saveStatus.className = 'form-status err'; return; }
    var record = {
      title: title,
      excerpt: fExcerpt.value.trim() || null,
      body: getEditorHtml(),
      published: fPublished.checked,
      updated_at: new Date().toISOString()
    };
    // Optional posted date: store at noon UTC so the calendar day is stable in
    // every timezone. Blank on a new post leaves the DB default (now()).
    var dateVal = fDate.value;
    if (dateVal) {
      record.created_at = dateVal + 'T12:00:00Z';
    }
    saveStatus.textContent = 'Saving...';
    saveStatus.className = 'form-status';
    var op = editingId
      ? sb.from('posts').update(record).eq('id', editingId)
      : sb.from('posts').insert(record);
    op.then(function (res) {
      if (res.error) { saveStatus.textContent = 'Save failed: ' + res.error.message; saveStatus.className = 'form-status err'; return; }
      saveStatus.textContent = editingId ? 'Post updated.' : 'Post created.';
      saveStatus.className = 'form-status ok';
      resetForm();
      loadPosts();
    });
  });

  function resetForm() {
    editingId = null;
    postForm.reset();
    setEditorHtml('');
    formTitle.textContent = 'New post';
    resetBtn.style.display = 'none';
    setEditorStatus('');
  }
  resetBtn.addEventListener('click', resetForm);

  // ---- change password ----
  pwForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if ((pwNew.value || '').length < 8) { pwStatus.textContent = 'Use at least 8 characters.'; pwStatus.className = 'form-status err'; return; }
    pwStatus.textContent = 'Updating...';
    pwStatus.className = 'form-status';
    sb.auth.updateUser({ password: pwNew.value }).then(function (res) {
      if (res.error) { pwStatus.textContent = res.error.message; pwStatus.className = 'form-status err'; return; }
      pwNew.value = '';
      pwStatus.textContent = 'Password updated.';
      pwStatus.className = 'form-status ok';
    });
  });

  // ---- sign out ----
  signOutBtn.addEventListener('click', function () {
    sb.auth.signOut().then(function () { location.reload(); });
  });
})();
