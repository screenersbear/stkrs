// The read-only copy a shared link opens (read.html). The note is in the link after the #: squeezed (deflate) or
// plain (ui/logic/share-link.mjs). Nothing is fetched and nothing is kept.
import { codeOfHash, noteOfPayload } from '../logic/share-link.mjs';
import { readHtml } from '../logic/share-html.mjs';

async function opened(code) {
  if (!code) return null;
  if (!code.squeezed) return noteOfPayload(new TextDecoder().decode(code.bytes));
  if (typeof DecompressionStream !== 'function') return null;
  try {
    const stream = new Blob([code.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return noteOfPayload(await new Response(stream).text());
  } catch { return null; }
}

async function show() {
  const note = await opened(codeOfHash(location.hash));
  document.getElementById('read').innerHTML = readHtml(note);
  if (note) document.title = `${note.title} · STKRS`;
}

window.addEventListener('hashchange', show);
show();
