// DRAWING A SHARED NOTE: the card (one 1080 x 1350 picture, the size a phone shows best) and the PDF's A4 pages, on
// a canvas, in the Dots look: paper, a white card with a thin ink edge, the shelf's dot, Figtree. The layout itself
// (blocks, lines, pages) is ui/logic/share-layout.mjs.
import { blocksOf, fitInside, fitLines, paginate, wrapLines } from '../logic/share-layout.mjs';
import { dotColor, INK, PAPER } from '../logic/dots.mjs';
import { dayWords } from '../logic/share-note.mjs';

const GREY = '#6B7780';
const FONT = 'Figtree, -apple-system, "Helvetica Neue", Arial, sans-serif';
const font = (size, weight = 400) => `${weight} ${size}px ${FONT}`;

// Figtree is ready before anything is drawn (a canvas does not wait for it by itself).
async function fontsReady() {
  try { await Promise.all([document.fonts.load(font(40, 700)), document.fonts.load(font(40, 400)), document.fonts.load(font(40, 600))]); } catch { /* the stand-in fonts draw */ }
}

// A photo of the note as a drawable picture, or null when it can't be had.
async function pictureOf(store, name) {
  try {
    const url = await store?.fileUrl?.(name);
    if (!url) return null;
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch { return null; }
}

const canvasOf = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'top';
  return { canvas, ctx };
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// The shelf's dot and name on one line.
function shelfLine(ctx, note, x, y, size) {
  ctx.fillStyle = dotColor(note.shelf);
  ctx.beginPath();
  ctx.arc(x + size * 0.45, y + size * 0.55, size * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GREY;
  ctx.font = font(size, 600);
  ctx.fillText(note.shelf, x + size * 1.4, y);
}

// The words as rows to draw, each { height, gap?, draw(ctx, x, y) }, `width` wide with text `size` px.
function rowsOf(note, width, size, ctx) {
  const color = dotColor(note.shelf);
  const lead = size * 1.45;
  const rows = [];
  for (const block of blocksOf(note.words)) {
    if (block.type === 'gap') { rows.push({ height: size * 0.7, gap: true, draw: () => {} }); continue; }
    const heading = block.type === 'heading';
    const indent = block.type === 'item' || block.type === 'point' ? size * 1.5 : 0;
    ctx.font = font(heading ? size * 1.2 : size, heading ? 700 : 400);
    const measure = (t) => ctx.measureText(t).width;
    wrapLines(block.text, width - indent, measure).forEach((line, i) => {
      rows.push({ height: heading ? size * 1.7 : lead, draw: (c, x, y) => {
        c.font = font(heading ? size * 1.2 : size, heading ? 700 : 400);
        c.fillStyle = block.done ? GREY : INK;
        c.fillText(line, x + indent, y + (heading ? size * 0.3 : 0));
        if (i > 0) return;
        const cy = y + size * 0.58;
        if (block.type === 'item') {
          c.beginPath();
          c.arc(x + size * 0.5, cy, size * 0.42, 0, Math.PI * 2);
          if (block.done) { c.fillStyle = color; c.fill(); } else { c.strokeStyle = color; c.lineWidth = Math.max(2, size / 14); c.stroke(); }
        } else if (block.type === 'point' && block.mark) {
          c.fillStyle = GREY;
          c.fillText(block.mark, x, y);
        } else if (block.type === 'point') {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x + size * 0.45, cy, size * 0.16, 0, Math.PI * 2);
          c.fill();
        }
      } });
    });
  }
  return rows;
}

// A photo drawn to fill its box (cut to the box's shape), with round corners.
function photoInto(ctx, img, x, y, w, h, r) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

// THE CARD: one picture. A photo at the top when the note has one, the title, as many words as fit, and at the foot
// STKRS and the day.
export async function drawCard(note, store) {
  await fontsReady();
  const W = 1080;
  const H = 1350;
  const { canvas, ctx } = canvasOf(W, H);
  const pad = 64;
  const x = pad * 2;
  const inner = W - pad * 4;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 30);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  let y = pad * 2;
  shelfLine(ctx, note, x, y, 30);
  y += 30 + 40;
  const img = note.photos[0] ? await pictureOf(store, note.photos[0].name) : null;
  if (img) {
    const h = Math.min(560, Math.round(inner * (img.naturalHeight / img.naturalWidth)));
    photoInto(ctx, img, x, y, inner, h, 18);
    y += h + 44;
  }
  const foot = H - pad * 2 - 26;
  const plainTitle = !note.words && !img;
  const titleSize = plainTitle ? 84 : 60;
  ctx.font = font(titleSize, 700);
  const measure = (t) => ctx.measureText(t).width;
  const titleLines = fitLines(wrapLines(note.title, inner, measure), plainTitle ? 6 : 3, inner, measure);
  ctx.fillStyle = INK;
  titleLines.forEach((line) => { ctx.fillText(line, x, y); y += titleSize * 1.15; });
  y += 28;
  const room = foot - 40 - y;
  // Short words are set bigger, so a short note fills its card; longer ones at 38px, cut with … when they run over.
  const big = rowsOf(note, inner, 48, ctx);
  const rows = big.reduce((sum, row) => sum + row.height, 0) <= room ? big : rowsOf(note, inner, 38, ctx);
  let used = 0;
  const shown = [];
  for (const row of rows) { if (used + row.height > room) break; shown.push(row); used += row.height; }
  for (const row of shown) { row.draw(ctx, x, y); y += row.height; }
  if (shown.length < rows.length) { ctx.fillStyle = GREY; ctx.font = font(38); ctx.fillText('…', x, y - 12); }
  ctx.fillStyle = GREY;
  ctx.font = font(26, 700);
  ctx.fillText('STKRS', x, foot);
  ctx.font = font(26);
  const day = dayWords(note.day);
  ctx.fillText(day, x + inner - ctx.measureText(day).width, foot);
  return canvas;
}

// THE PDF'S PAGES: A4 at 150 dots an inch. The shelf, the title and the day at the top of the first page, then the
// words, then each photo with its caption, and the page number at the foot of every page.
export async function drawPages(note, store) {
  await fontsReady();
  const W = 1240;
  const H = 1754;
  const m = 130;
  const inner = W - m * 2;
  const measureCtx = canvasOf(1, 1).ctx;
  measureCtx.font = font(64, 700);
  const titleLines = wrapLines(note.title, inner, (t) => measureCtx.measureText(t).width);
  const rows = [
    { height: 70, draw: (c, x, y) => shelfLine(c, note, x, y, 26) },
    ...titleLines.map((line) => ({ height: 76, draw: (c, x, y) => { c.font = font(64, 700); c.fillStyle = INK; c.fillText(line, x, y); } })),
    { height: 70, draw: (c, x, y) => { c.font = font(26); c.fillStyle = GREY; c.fillText(dayWords(note.day), x, y + 14); } },
    ...rowsOf(note, inner, 30, measureCtx),
  ];
  for (const photo of note.photos) {
    const img = await pictureOf(store, photo.name);
    if (!img) continue;
    const size = fitInside(img.naturalWidth, img.naturalHeight, inner, H - m * 2 - 120);
    rows.push({ height: size.height + 40, draw: (c, x, y) => photoInto(c, img, x, y + 30, size.width, size.height, 12) });
    if (photo.caption) {
      measureCtx.font = font(26);
      wrapLines(photo.caption, inner, (t) => measureCtx.measureText(t).width).forEach((line) => rows.push({ height: 40, draw: (c, x, y) => { c.font = font(26); c.fillStyle = GREY; c.fillText(line, x, y); } }));
    }
  }
  const pages = paginate(rows, H - m * 2 - 60);
  return pages.map((page, i) => {
    const { canvas, ctx } = canvasOf(W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    let y = m;
    for (const row of page) { row.draw(ctx, m, y); y += row.height; }
    ctx.fillStyle = GREY;
    ctx.font = font(22, 700);
    ctx.fillText('STKRS', m, H - m + 30);
    ctx.font = font(22);
    const n = `${i + 1} / ${pages.length}`;
    ctx.fillText(n, W - m - ctx.measureText(n).width, H - m + 30);
    return canvas;
  });
}

// A canvas as JPEG bytes and as a Blob.
export async function jpegOf(canvas, quality = 0.9) {
  const blob = await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('The picture could not be made.'))), 'image/jpeg', quality));
  return { blob, bytes: new Uint8Array(await new Response(blob).arrayBuffer()) }; // Response: Safari 12 has no blob.arrayBuffer()
}
