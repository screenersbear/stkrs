// SHARE (Starky, 2026-12-12: "add a share button and add options to share: pdf, a shareable card that's basically a
// jpeg, or a link"). The share ring at the top of an open note asks how, in the popup in the middle:
//   PDF   the whole note on A4 pages        Card  one picture of it        Link  a read-only copy anyone can open
// A PDF or a card is made, shown in a second popup, then goes to the phone's (or the Mac's) own share sheet. Where
// there is none, the Mac app keeps it in Downloads and opens it, and a plain browser downloads it.
// The link is ready before the popup shows, so the share sheet or the copy can follow his press straight away (a
// browser lets a page share or copy only right after a press).
import { ask } from './ask.js';
import { toast } from './toast.js';
import { sharedNote, shareFileName } from '../logic/share-note.mjs';
import { fitsInLink, linkOf, payloadOf } from '../logic/share-link.mjs';
import { GOES, READY, SHARE_WAYS } from '../logic/share-html.mjs';
import { pdfOf } from '../logic/pdf-bytes.mjs';
import { drawCard, drawPages, jpegOf } from './share-draw.js';

// The words as bytes, squeezed (deflate) where the browser can; { bytes, squeezed }.
async function packed(text) {
  const plain = new TextEncoder().encode(text);
  if (typeof CompressionStream !== 'function') return { bytes: plain, squeezed: false };
  try {
    const stream = new Blob([plain]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return { bytes: new Uint8Array(await new Response(stream).arrayBuffer()), squeezed: true };
  } catch { return { bytes: plain, squeezed: false }; }
}

export async function linkFor(note) {
  const { bytes, squeezed } = await packed(payloadOf(note));
  return linkOf(bytes, squeezed);
}

// A file goes out: the share sheet where there is one, else the Mac app's Downloads, else a download.
async function sendFile(blob, name, store) {
  const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
  if (file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); } catch (error) { if (error?.name !== 'AbortError') toast(error.message, true); }
    return;
  }
  if (store?.shareOut) {
    const got = await store.shareOut(name, blob);
    return got.ok ? toast('Kept in Downloads and opened.') : toast(got.error || 'It could not be kept.', true);
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return toast('Downloaded.');
}

// Where a file goes next (GOES): the share sheet, the Mac app's Downloads, or a download.
const goesTo = (store) => GOES[navigator.canShare ? 'sheet' : store?.shareOut ? 'mac' : 'download'];

// Made, then shown in the popup with Share (or Keep), so the share sheet follows a press of his.
async function makeAndOffer(way, note, store) {
  toast(way === 'pdf' ? 'Making the PDF…' : 'Making the card…');
  let blob;
  let picture;
  let count = 1;
  if (way === 'card') {
    const canvas = await drawCard(note, store);
    blob = (await jpegOf(canvas, 0.92)).blob;
    picture = URL.createObjectURL(blob);
  } else {
    const canvases = await drawPages(note, store);
    count = canvases.length;
    const pages = [];
    for (const canvas of canvases) pages.push({ ...(await jpegOf(canvas, 0.88)), width: canvas.width, height: canvas.height });
    blob = new Blob([pdfOf(pages.map((p) => ({ jpeg: p.bytes, width: p.width, height: p.height })))], { type: 'application/pdf' });
    picture = URL.createObjectURL(pages[0].blob);
  }
  const goes = goesTo(store);
  const words = way === 'pdf' ? `${count} ${count === 1 ? 'page' : 'pages'}. ${goes.words}` : goes.words;
  const go = await ask({ title: READY[way], words, picture, yes: goes.yes, no: 'Not now' });
  URL.revokeObjectURL(picture);
  if (go.ok) await sendFile(blob, shareFileName(note, way === 'pdf' ? 'pdf' : 'jpg'), store);
}

// The link goes out: the share sheet where there is one, else copied. If copying is refused, the popup shows it to
// copy by hand.
async function sendLink(link, note) {
  if (navigator.share) {
    try { await navigator.share({ title: note.title, url: link }); return; } catch (error) { if (error?.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(link);
    toast('Link copied. Anyone with it can read this note.');
  } catch {
    await ask({ title: 'Copy this link', words: 'Anyone with it can read this note.', field: { label: 'The link', value: link, oneLine: true }, yes: 'Done', no: 'Close' });
  }
}

// scrap: the open note. store: where its photos are (for the PDF and the card).
export async function shareNote(scrap, store) {
  const note = sharedNote(scrap);
  const link = await linkFor(note);
  const got = await ask({ title: 'Share this note', picks: SHARE_WAYS, yes: '', no: 'Not now' });
  if (!got.ok) return;
  try {
    if (got.pick !== 'link') return await makeAndOffer(got.pick, note, store);
    if (fitsInLink(link)) return await sendLink(link, note);
    const pdf = await ask({ title: 'Too long for a link', words: 'This note has too many words to fit in a link. Share it as a PDF instead?', yes: 'Make a PDF', no: 'Not now' });
    if (pdf.ok) await makeAndOffer('pdf', note, store);
  } catch (error) {
    toast(error.message || 'It could not be shared.', true);
  }
}
