// A PAGE, READ (a scrap grown into a page shows its words set like a page, not raw marks). A small, safe markdown
// reader: headings, lists, checkboxes, bold, italic (*one* or _one_), links that start with http, and paragraphs. Everything else is
// shown as written. All text is escaped first, so nothing in a note can run as code.

export const escapeHtml = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Bold, italic and links inside one line (already escaped).
export function inline(escaped) {
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

// The page's HTML.
export function pageHtml(text) {
  const out = [];
  let list = null;
  let para = [];
  const flushPara = () => { if (para.length) out.push(`<p>${para.join('<br>')}</p>`); para = []; };
  const flushList = () => { if (list) out.push(`</${list}>`); list = null; };
  for (const raw of String(text ?? '').split('\n')) {
    const line = escapeHtml(raw);
    const head = /^(#{1,3})\s+(.*)$/.exec(line);
    const box = /^\s*[-*]\s+\[( |x|X)\]\s?(.*)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if (head) { flushPara(); flushList(); out.push(`<h${head[1].length + 1}>${inline(head[2])}</h${head[1].length + 1}>`); continue; }
    const want = box || bullet ? 'ul' : numbered ? 'ol' : null;
    if (want) {
      flushPara();
      if (list !== want) { flushList(); out.push(`<${want}>`); list = want; }
      if (box) out.push(`<li class="${box[1] === ' ' ? 'todo' : 'done'}">${inline(box[2])}</li>`);
      else out.push(`<li>${inline((bullet ?? numbered)[1])}</li>`);
      continue;
    }
    flushList();
    para.push(inline(line));
  }
  flushPara();
  flushList();
  return out.join('');
}
