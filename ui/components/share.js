// SHARE (Starky, 2026-12-12: "add a share button and add options to share: pdf, a shareable card that's basically a
// jpeg, or a link"). On a page with a log it first asks what goes: the page and its log, just the page, or just the
// log (Starky, 2026-12-13). Then it asks how, in the popup in the middle:
//   PDF   the whole note on A4 pages        Card  one picture of it        Link  a read-only copy anyone can open
// A PDF or a card is made, shown in a second popup, then goes to the phone's (or the Mac's) own share sheet. Where
// there is none, the Mac app keeps it in Downloads and opens it, and a plain browser downloads it.
// The link is ready before the popup shows, so the share sheet or the copy can follow his press straight away (a
// browser lets a page share or copy only right after a press).
import { ask } from './ask.js';
import { toast } from './toast.js';
import { cardNames, hasLog, sharedNote, shareFileName } from '../logic/share-note.mjs';
import { fitsInLink, linkOf, payloadOf } from '../logic/share-link.mjs';
import { GOES, SHARE_PARTS, SHARE_WAYS, readyTitle, readyWords, waysTitle } from '../logic/share-html.mjs';
import { pdfOf } from '../logic/pdf-bytes.mjs';
import { drawPages, jpegOf } from './share-draw.js';
import { drawCards } from './share-card.js';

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

// The files go out: the share sheet where there is one (a set of cards goes as one share, so it posts as a set), else
// the Mac app's Downloads, else downloads. files: [{ blob, name }].
async function sendFiles(files, store) {
  const shared = typeof File === 'function' ? files.map((f) => new File([f.blob], f.name, { type: f.blob.type })) : null;
  if (shared && navigator.canShare?.({ files: shared })) {
    try { await navigator.share({ files: shared, title: files[0].name }); } catch (error) { if (error?.name !== 'AbortError') toast(error.message, true); }
    return;
  }
  if (store?.shareOut) {
    for (const f of files) {
      const got = await store.shareOut(f.name, f.blob);
      if (!got.ok) return toast(got.error || 'It could not be kept.', true);
    }
    return toast(files.length > 1 ? `Kept ${files.length} cards in Downloads and opened them.` : 'Kept in Downloads and opened.');
  }
  for (const f of files) {
    const url = URL.createObjectURL(f.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  return toast('Downloaded.');
}

// Where a file goes next (GOES): the share sheet, the Mac app's Downloads, or a download.
const goesTo = (store) => GOES[navigator.canShare ? 'sheet' : store?.shareOut ? 'mac' : 'download'];

// Made, then shown in the popup with Share (or Keep), so the share sheet follows a press of his.
async function makeAndOffer(way, note, store) {
  toast(way === 'pdf' ? 'Making the PDF…' : 'Making the card…');
  let files;
  let picture;
  let count = 1;
  if (way === 'card') {
    const canvases = await drawCards(note, store);
    count = canvases.length;
    const names = cardNames(note, count);
    files = [];
    for (const [i, canvas] of canvases.entries()) files.push({ blob: (await jpegOf(canvas, 0.92)).blob, name: names[i] });
    picture = URL.createObjectURL(files[0].blob);
  } else {
    const canvases = await drawPages(note, store);
    count = canvases.length;
    const pages = [];
    for (const canvas of canvases) pages.push({ ...(await jpegOf(canvas, 0.88)), width: canvas.width, height: canvas.height });
    files = [{ blob: new Blob([pdfOf(pages.map((p) => ({ jpeg: p.bytes, width: p.width, height: p.height })))], { type: 'application/pdf' }), name: shareFileName(note, 'pdf') }];
    picture = URL.createObjectURL(pages[0].blob);
  }
  const goes = goesTo(store);
  const go = await ask({ title: readyTitle(way, count), words: readyWords(way, count, goes.words), picture, yes: goes.yes, no: 'Not now' });
  URL.revokeObjectURL(picture);
  if (go.ok) await sendFiles(files, store);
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

// scrap: the open note. store: where its photos are (for the PDF and the card). A page with a log asks first what
// goes (the page and its log, just the page, or just the log), then how.
export async function shareNote(scrap, store) {
  let part = '';
  if (hasLog(scrap)) {
    const what = await ask({ title: 'What should go?', picks: SHARE_PARTS, yes: '', no: 'Not now' });
    if (!what.ok) return;
    part = what.pick;
  }
  const note = sharedNote(scrap, part || 'both');
  const link = await linkFor(note);
  const got = await ask({ title: waysTitle(part), picks: SHARE_WAYS, yes: '', no: 'Not now' });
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
