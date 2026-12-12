/* Shared conventions for existing Insights and the optional Friday starter. */
(function () {
  'use strict';
  var categories = {
    'AI & Automation': '🤖', 'AI & Finance': '🔵',
    'AI & Finance Transformation': '🔵', 'AI, Finance & Accountability': '🔵',
    'Finance & Operations': '🔵', 'Finance & Risk': '🔴', 'Finance & Strategy': '🔴',
    'Finance Leadership': '🔵', 'Finance Systems & Leadership': '🔵',
    'Finance Transformation & AI': '🔴', 'Finance, Operations & Strategy': '🔴',
    'Governance & Risk': '🔴', 'Leadership': '🟢', 'Operations Excellence': '🟠',
    'Strategy & Growth': '🟣', 'Strategy, Growth & Risk': '🔴', 'Value Creation': '🟡'
  };
  function escape(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function splitExcerpt(excerpt) {
    var value = String(excerpt || '').trim();
    var match = value.match(/^(.{1,100}?)\s+[-–—](?:\s+([\s\S]*))?$/);
    if (!match) return { category: '', summary: value, prefix: '' };
    var category = match[1].replace(/^[^A-Za-zÀ-ž]+/u, '').trim();
    return category ? { category: category, summary: (match[2] || '').trim(), prefix: match[1].trim() } : { category: '', summary: value, prefix: '' };
  }
  function excerpt(category, summary, original) {
    category = String(category || '').trim(); summary = String(summary || '').trim();
    if (!category) return summary;
    var old = splitExcerpt(original);
    // Preserve the exact original when opening and saving without changing it.
    if (category === old.category && summary === old.summary) return original;
    return (old.category === category ? old.prefix : ((categories[category] || '') + ' ' + category).trim()) + ' - ' + summary;
  }
  function plainText(html) {
    var decoder = document.createElement('textarea');
    decoder.innerHTML = String(html || '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
    return decoder.value.replace(/\s+/g, ' ').trim();
  }
  function normalize(text) {
    return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  }
  function paragraphs(text) {
    return String(text || '').trim().split(/\n\s*\n/).filter(Boolean).map(function (p) {
      return '<p>' + escape(p).replace(/\n/g, '<br>') + '</p>';
    }).join('<p><br></p>');
  }
  function friday(data) {
    var category = String(data.category || '').trim();
    var body = '<p><strong>' + escape(((categories[category] || '') + ' ' + category).trim()) + '</strong></p>' +
      '<h2>' + escape(data.headline) + '</h2>' + paragraphs(data.story);
    if (String(data.note || '').trim()) body += '<h3>📝 IntiEdge Field Note</h3>' + paragraphs(data.note) + '<p>— Lessons from the field</p>';
    body += '<h3>💬 Question for leaders</h3>' + paragraphs(data.question) + '<h3>💡 Friday Takeaway</h3>' + paragraphs(data.takeaway);
    if (String(data.hashtags || '').trim()) body += paragraphs(data.hashtags);
    return body + '<p><br></p><p><strong>Shelly Moffat</strong></p><p>Founder &amp; Principal | IntiEdge Partners Inc.</p><p>Helping organizations turn complexity into clarity through finance, operations, and AI.</p>';
  }
  window.IEInsightFormat = { categories: categories, splitExcerpt: splitExcerpt, excerpt: excerpt, plainText: plainText, normalize: normalize, friday: friday };
})();
