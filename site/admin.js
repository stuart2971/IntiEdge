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

  var previewOnly = window.IE_ADMIN_PREVIEW === true;
  var format = window.IEInsightFormat;
  var sb = window.supabase.createClient(url, key, { auth: { persistSession: !previewOnly, autoRefreshToken: !previewOnly, detectSessionInUrl: !previewOnly } });
  var editingId = null;
  var originalExcerpt = '';
  var nextNumber = 1;
  var fCategory = document.getElementById('fCategory');
  var tCategory = document.getElementById('tCategory');
  var categoryOptions = document.getElementById('categoryOptions');
  var starterStatus = document.getElementById('starterStatus');
  var postPreview = document.getElementById('postPreview');
  var starterFields = {};
  ['Number', 'Headline', 'Story', 'Note', 'Question', 'Takeaway', 'Hashtags'].forEach(function (name) { starterFields[name.toLowerCase()] = document.getElementById('t' + name); });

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
  var saveButton = postForm.querySelector('[type="submit"]');
  var saving = false;
  var savedEditorState;

  // Task navigation only changes the view; it never resets written content.
  var taskNames = ['editor', 'starter', 'posts', 'decks', 'research', 'account'];
  var activeTask = 'editor';
  var tabList = document.getElementById('adminTabs');
  function taskTab(name) { return document.getElementById('tab' + name.charAt(0).toUpperCase() + name.slice(1)); }
  function showTask(name, focusPanel) {
    activeTask = name;
    if (!tCategory.dataset.researchCategory) tCategory.value = fCategory.value;
    taskNames.forEach(function (task) {
      var selected = task === name;
      taskTab(task).setAttribute('aria-selected', String(selected));
      taskTab(task).tabIndex = selected ? 0 : -1;
      document.getElementById(task + 'Panel').hidden = !selected;
    });
    postForm.hidden = name !== 'editor' && name !== 'starter';
    document.body.classList.toggle('admin-studio-wide', name === 'decks');
    if (name === 'research' && window.ieLoadResearch) window.ieLoadResearch();
    if (focusPanel) {
      var heading = document.getElementById(name === 'editor' ? 'formTitle' : name + 'Heading');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    }
  }
  taskNames.forEach(function (name, index) {
    var tab = taskTab(name);
    tab.addEventListener('click', function () { showTask(name, true); });
    tab.addEventListener('keydown', function (e) {
      var next;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (index + 1) % taskNames.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (index + taskNames.length - 1) % taskNames.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = taskNames.length - 1;
      else return;
      e.preventDefault(); showTask(taskNames[next]); taskTab(taskNames[next]).focus();
    });
  });
  fCategory.addEventListener('input', function () { tCategory.value = fCategory.value; });
  tCategory.addEventListener('input', function () { if (!tCategory.dataset.researchCategory) fCategory.value = tCategory.value; });
  document.addEventListener('ie:research-idea', function (e) {
    var idea = e.detail;
    if (!idea) return;
    var hasWriting = Object.keys(starterFields).some(function (name) { return name !== 'number' && starterFields[name].value.trim(); });
    if (hasWriting && !window.confirm('Replace the Friday starter with this research prompt? Your separate post editor will stay as it is.')) return;
    var categories = {'Finance & strategy':'Finance & Strategy','Operations & value creation':'Finance & Operations','Leadership':'Leadership','Not-for-profit':'Not-for-Profit'};
    Object.keys(starterFields).forEach(function (name) { if (name !== 'number') starterFields[name].value = ''; });
    starterFields.story.value = idea.angle + '\n\nResearch note: ' + idea.title + '\nSource: ' + idea.source + ', ' + idea.date + '\n' + idea.url;
    starterFields.question.value = 'What does this mean for the leaders and organizations you work with?';
    showTask('starter', true);
    tCategory.value = categories[idea.topic] || 'Leadership';
    tCategory.dataset.researchCategory = 'true';
    starterStatus.textContent = 'Source note added. Write your own headline and perspective, then review before continuing to the editor.';
  });
  if (window.matchMedia) {
    var compactNav = window.matchMedia('(max-width:800px)');
    function orientTabs() { tabList.setAttribute('aria-orientation', compactNav.matches ? 'horizontal' : 'vertical'); }
    orientTabs();
    if (compactNav.addEventListener) compactNav.addEventListener('change', orientTabs);
  }
  showTask('editor');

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
  quill.root.setAttribute('role', 'textbox');
  quill.root.setAttribute('aria-label', 'Post body');
  quill.root.setAttribute('aria-multiline', 'true');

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
  function editorState() {
    return JSON.stringify([fTitle.value, fExcerpt.value, fCategory.value, fDate.value, fPublished.checked, getEditorHtml()]);
  }
  function editorChanged() { return editorState() !== savedEditorState; }
  savedEditorState = editorState();
  window.addEventListener('beforeunload', function (e) {
    var starterChanged = Object.keys(starterFields).some(function (name) { return name !== 'number' && starterFields[name].value.trim(); });
    if (editorChanged() || starterChanged) { e.preventDefault(); e.returnValue = ''; }
  });

  // ---- image upload (Supabase Storage bucket 'insights-images', public) ----
  fImage.addEventListener('change', function () {
    if (previewOnly) { setEditorStatus('Uploads are disabled in this preview.', true); return; }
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

  if (previewOnly) {
    document.getElementById('previewNotice').hidden = false;
    [signOutBtn, fPublished, fImage, pwNew, pwForm.querySelector('button'), postForm.querySelector('[type="submit"]')].forEach(function (el) { el.disabled = true; });
    enterAdmin({ user: { email: 'Read-only editor preview' } });
  } else sb.auth.getSession().then(function (r) {
    if (r.data.session) { enterAdmin(r.data.session); }
    else { loginView.style.display = 'block'; }
  });

  // ---- login ----
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (previewOnly) return;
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
    var query = sb.from('posts').select('id,title,excerpt,published,created_at');
    if (previewOnly) query = query.eq('published', true);
    query.order('created_at', { ascending: false })
      .then(function (res) {
        if (res.error) { postsAdmin.innerHTML = '<p class="form-status err">Could not load posts: ' + escapeText(res.error.message) + '</p>'; return; }
        var rows = res.data || [];
        var previousNumber = nextNumber;
        nextNumber = rows.reduce(function (n, p) { var m = p.title.match(/#(\d+)/); return m ? Math.max(n, Number(m[1]) + 1) : n; }, 1);
        if (!editingId && (!starterFields.number.value || starterFields.number.value === String(previousNumber))) starterFields.number.value = nextNumber;
        var names = Object.keys(format.categories).concat(rows.map(function (p) { return format.splitExcerpt(p.excerpt).category; })).filter(Boolean);
        categoryOptions.innerHTML = Array.from(new Set(names)).sort().map(function (name) { return '<option>' + escapeText(name) + '</option>'; }).join('');
        if (!rows.length) { postsAdmin.innerHTML = '<p class="muted-note">No posts yet. Write your first insight above.</p>'; return; }
        postsAdmin.innerHTML = rows.map(function (p) {
          return '<div class="post-row" data-id="' + p.id + '">' +
            '<div class="pr-main"><b>' + escapeText(p.title) + '</b>' +
            '<span class="pr-meta">' + fmtDate(p.created_at) + ' &middot; ' +
            (p.published ? '<span class="pill-on">Published</span>' : '<span class="pill-off">Draft</span>') + '</span></div>' +
            '<div class="pr-actions"><button type="button" class="mini" data-act="edit">Edit</button>' +
            (previewOnly ? '' : '<button type="button" class="mini danger" data-act="del">Delete</button>') + '</div></div>';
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
    if (editorChanged() && !window.confirm('Open this post and replace your unsaved editor changes?')) return;
    document.getElementById('postsStatus').textContent = 'Opening post...';
    sb.from('posts').select('*').eq('id', id).single().then(function (res) {
      if (res.error || !res.data) { document.getElementById('postsStatus').textContent = 'Could not open this post. Please try again.'; return; }
      document.getElementById('postsStatus').textContent = '';
      var p = res.data;
      editingId = p.id;
      fTitle.value = p.title || '';
      originalExcerpt = p.excerpt || '';
      var parts = format.splitExcerpt(originalExcerpt);
      fCategory.value = parts.category;
      fExcerpt.value = parts.summary;
      fDate.value = p.created_at ? String(p.created_at).slice(0, 10) : '';
      setEditorHtml(bodyToHtml(p.body));
      fPublished.checked = !!p.published;
      formTitle.textContent = 'Edit post';
      taskTab('editor').textContent = 'Edit post';
      document.getElementById('starterEditNotice').hidden = false;
      resetBtn.style.display = '';
      postPreview.hidden = true;
      setEditorStatus('');
      savedEditorState = editorState();
      showTask('editor', true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }).catch(function () { document.getElementById('postsStatus').textContent = 'Could not open this post. Please try again.'; });
  }

  function del(id) {
    if (previewOnly) return;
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
    if (activeTask === 'starter') { document.getElementById('applyStarter').click(); return; }
    if (previewOnly) { saveStatus.textContent = 'Saving is disabled in this preview. Use Preview post to review your writing.'; return; }
    if (saving) return;
    var title = fTitle.value.trim();
    if (!title) { saveStatus.textContent = 'A title is required.'; saveStatus.className = 'form-status err'; return; }
    var record = {
      title: title,
      excerpt: format.excerpt(fCategory.value, fExcerpt.value, originalExcerpt) || null,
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
    saving = true; saveButton.disabled = true;
    var op = editingId
      ? sb.from('posts').update(record).eq('id', editingId)
      : sb.from('posts').insert(record);
    op.then(function (res) {
      if (res.error) { saveStatus.textContent = 'Save failed: ' + res.error.message; saveStatus.className = 'form-status err'; return; }
      saveStatus.textContent = editingId ? 'Post updated.' : 'Post created.';
      saveStatus.className = 'form-status ok';
      resetForm();
      loadPosts();
    }).catch(function () {
      saveStatus.textContent = 'Could not confirm the save. Check Your posts before trying again.';
      saveStatus.className = 'form-status err';
    }).finally(function () { saving = false; saveButton.disabled = previewOnly; });
  });

  function resetForm() {
    editingId = null;
    originalExcerpt = '';
    postForm.reset();
    delete tCategory.dataset.researchCategory;
    starterFields.number.value = nextNumber;
    starterStatus.textContent = '';
    postPreview.hidden = true;
    setEditorHtml('');
    formTitle.textContent = 'New post';
    taskTab('editor').textContent = 'New post';
    document.getElementById('starterEditNotice').hidden = true;
    resetBtn.style.display = 'none';
    setEditorStatus('');
    savedEditorState = editorState();
  }
  resetBtn.addEventListener('click', resetForm);

  document.getElementById('applyStarter').addEventListener('click', function () {
    var values = { category: tCategory.dataset.researchCategory ? tCategory.value.trim() : fCategory.value.trim() };
    Object.keys(starterFields).forEach(function (name) { values[name] = starterFields[name].value.trim(); });
    if (!values.category || !/^[1-9]\d*$/.test(values.number) || !values.headline || !values.story || !values.question || !values.takeaway) {
      starterStatus.textContent = 'Add a category, whole insight number, headline, story, question and takeaway.';
      starterStatus.className = 'form-status err'; return;
    }
    if ((getEditorHtml() || fTitle.value.trim() || fExcerpt.value.trim()) && !window.confirm('Replace the current title, summary and body with this Friday Insight? Your current edits will be replaced.')) return;
    fCategory.value = tCategory.value = values.category;
    delete tCategory.dataset.researchCategory;
    fTitle.value = 'IntiEdge Friday Insight #' + values.number.padStart(3, '0');
    fExcerpt.value = values.headline;
    setEditorHtml(format.friday(values));
    postPreview.hidden = true;
    starterStatus.textContent = 'Format applied. Review the body below, choose the date, then preview before saving.';
    starterStatus.className = 'form-status ok';
    setEditorStatus('Friday format applied. Review your post below, then preview before saving.');
    showTask('editor', true);
  });

  document.getElementById('previewPost').addEventListener('click', function () {
    var safe = window.DOMPurify.sanitize(getEditorHtml());
    postPreview.innerHTML = '<p class="muted-note">Post preview</p><h1>' + escapeText(fTitle.value || 'Untitled insight') + '</h1>' +
      '<p class="post-category">' + escapeText(fCategory.value) + '</p><div class="post-body">' + safe + '</div>';
    postPreview.hidden = false;
    postPreview.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---- change password ----
  pwForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (previewOnly) return;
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
    if (previewOnly) return;
    sb.auth.signOut().then(function () { location.reload(); });
  });
})();
