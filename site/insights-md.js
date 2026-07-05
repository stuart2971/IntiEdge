/* Tiny, dependency-free Markdown renderer for IntiEdge Insights.
   Supports: # / ## / ### headings, **bold**, *italic* / _italic_, `code`,
   [text](https://... or mailto:...), ![alt](https://...) images,
   - / * bullet lists, 1. numbered lists, > blockquotes, --- horizontal rules,
   and paragraphs with soft line breaks.

   Security: every piece of author text is HTML-escaped before any formatting
   is applied, so raw HTML in a post can never execute. Links are restricted to
   http(s) and mailto. Exposed as window.ieRenderMarkdown(text). */
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inline(s) {
    s = esc(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Images: ![alt](https://...). Handled before links because the syntaxes
    // overlap. src is restricted to http(s); alt is already HTML-escaped.
    s = s.replace(
      /!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g,
      '<img src="$2" alt="$1" loading="lazy">'
    );
    s = s.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/_([^_]+)_/g, '<em>$1</em>');
    return s;
  }

  function render(md) {
    if (!md) return '';
    md = String(md).replace(/\r\n/g, '\n');
    var blocks = md.split(/\n{2,}/);
    var out = [];
    blocks.forEach(function (raw) {
      var b = raw.replace(/\s+$/, '');
      if (!b.trim()) return;

      var h = b.match(/^(#{1,3})\s+([\s\S]+)/);
      if (h) {
        // # -> h2 (heading), ## -> h3 (subheading), ### -> h4 (small heading);
        // the post's own title is the page h1, so body headings start at h2.
        var tag = h[1].length === 1 ? 'h2' : (h[1].length === 2 ? 'h3' : 'h4');
        out.push('<' + tag + '>' + inline(h[2].trim()) + '</' + tag + '>');
        return;
      }
      if (/^(-{3,}|\*{3,})$/.test(b.trim())) {
        out.push('<hr>');
        return;
      }

      var lines = b.split('\n');
      if (lines.every(function (l) { return /^>\s?/.test(l); })) {
        out.push('<blockquote>' +
          lines.map(function (l) { return inline(l.replace(/^>\s?/, '')); }).join('<br>') +
          '</blockquote>');
        return;
      }
      if (lines.every(function (l) { return /^\s*[-*]\s+/.test(l); })) {
        out.push('<ul>' +
          lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*[-*]\s+/, '')) + '</li>'; }).join('') +
          '</ul>');
        return;
      }
      if (lines.every(function (l) { return /^\s*\d+\.\s+/.test(l); })) {
        out.push('<ol>' +
          lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*\d+\.\s+/, '')) + '</li>'; }).join('') +
          '</ol>');
        return;
      }
      out.push('<p>' + lines.map(inline).join('<br>') + '</p>');
    });
    return out.join('\n');
  }

  window.ieRenderMarkdown = render;
})();
