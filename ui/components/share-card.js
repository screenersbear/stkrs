// THE CARD (Starky, 2026-12-12: "a shareable card that's basically a jpeg"): 1080 x 1350 pictures, the size a phone
// shows best, in the Dots look. A note that fits is one card. One that doesn't becomes a set to swipe through (his
// words: "if the card cant fit everything, it should be a couple images"): the writing runs on over more cards, never
// cut, and a page's update photos get cards of their own, four to a card. The log's words run on with the writing. Each card says "2 / 3" at its foot.
import { fitLines, paginate, wrapLines } from '../logic/share-layout.mjs';
import { INK, PAPER } from '../logic/dots.mjs';
import { chunksOf, dayWords, framesOf, withLogWords } from '../logic/share-note.mjs';
import { canvasOf, font, fontsReady, GREY, photoInto, pictureOf, roundRect, rowsOf, shelfLine } from './share-draw.js';

const W = 1080;
const H = 1350;
const PAD = 64;
const X = PAD * 2;
const INNER = W - PAD * 4;
const FOOT = H - PAD * 2 - 26;
const GAP = 24;

// A blank card: paper, the white card with its ink edge, the shelf at the top. Gives { canvas, ctx, top }: where
// the card's own content starts.
function blankCard(note) {
  const { canvas, ctx } = canvasOf(W, H);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, PAD, PAD, W - PAD * 2, H - PAD * 2, 30);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  shelfLine(ctx, note, X, PAD * 2, 30);
  return { canvas, ctx, top: PAD * 2 + 70 };
}

// STKRS at the foot, and at the right the day on the first card and "2 / 3" when there is more than one.
function foot(ctx, note, n, of) {
  ctx.fillStyle = GREY;
  ctx.font = font(26, 700);
  ctx.fillText('STKRS', X, FOOT);
  ctx.font = font(26);
  const right = [n === 1 ? dayWords(note.day) : '', of > 1 ? `${n} / ${of}` : ''].filter(Boolean).join('  ·  ');
  ctx.fillText(right, X + INNER - ctx.measureText(right).width, FOOT);
}

// Square photo frames `size` wide in rows of `across`, centred, each with its day under it in small grey words.
async function drawFrames(ctx, frames, store, y, across, size) {
  const from = X + Math.floor((INNER - (size * across + GAP * (across - 1))) / 2);
  for (const [i, f] of frames.entries()) {
    const left = from + (i % across) * (size + GAP);
    const top = y + Math.floor(i / across) * (size + 56);
    const img = await pictureOf(store, f.name);
    if (img) photoInto(ctx, img, left, top, size, size, 12);
    else { ctx.fillStyle = PAPER; roundRect(ctx, left, top, size, size, 12); ctx.fill(); }
    ctx.fillStyle = GREY;
    ctx.font = font(24, 600);
    ctx.fillText(f.when, left, top + size + 14);
  }
}
const SMALL = Math.floor((INNER - GAP * 2) / 3); // a frame in the strip of three
const STRIP = SMALL + 40; // the strip and its days
const GRID_TOP = PAD * 2 + 70 + 60; // under "Updates"
const LARGE = Math.min(Math.floor((INNER - GAP) / 2), Math.floor((FOOT - 30 - GRID_TOP) / 2) - 56); // two by two

// note: the shared note. Its log, when it goes, is written under the words (each update's day as a small heading) and
// its update photos come as the strip or the photo cards.
export async function drawCards(shared, store) {
  await fontsReady();
  const note = { ...shared, words: withLogWords(shared) };
  const measureCtx = canvasOf(1, 1).ctx;
  const hero = note.photos[0] ? await pictureOf(store, note.photos[0].name) : null;
  const heroHeight = hero ? Math.min(560, Math.round(INNER * (hero.naturalHeight / hero.naturalWidth))) : 0;
  const plainTitle = !note.words && !hero;
  const titleSize = plainTitle ? 84 : 60;
  measureCtx.font = font(titleSize, 700);
  const measure = (t) => measureCtx.measureText(t).width;
  const titleLines = fitLines(wrapLines(note.title, INNER, measure), plainTitle ? 6 : 4, INNER, measure);
  const top = PAD * 2 + 70;
  const wordsTop = top + (hero ? heroHeight + 44 : 0) + titleLines.length * titleSize * 1.15 + 28;
  const bottom = FOOT - 40;
  const frames = framesOf(note.updates);
  // One card when everything fits: short words set bigger, and up to three update photos as a strip over the foot.
  const strip = frames.length && frames.length <= 3 ? STRIP + 20 : 0;
  const big = rowsOf(note, INNER, 48, measureCtx);
  const sum = (rows) => rows.reduce((total, row) => total + row.height, 0);
  const one = sum(big) <= bottom - wordsTop - strip && frames.length <= 3;
  const rows = one ? big : rowsOf(note, INNER, 38, measureCtx);
  // A first card too full for even a few lines (a tall photo and a long title) starts the words on the next card.
  const firstRoom = bottom - wordsTop;
  const textCards = one ? [rows] : firstRoom < 120 ? [[], ...paginate(rows, bottom - top)] : paginate(rows, bottom - top, firstRoom);
  const photoCards = one ? [] : chunksOf(frames, 4);
  const of = textCards.length + photoCards.length;
  const cards = [];
  for (const [i, page] of textCards.entries()) {
    const { canvas, ctx } = blankCard(note);
    let y = top;
    if (i === 0) {
      if (hero) { photoInto(ctx, hero, X, y, INNER, heroHeight, 18); y += heroHeight + 44; }
      ctx.font = font(titleSize, 700);
      ctx.fillStyle = INK;
      titleLines.forEach((line) => { ctx.fillText(line, X, y); y += titleSize * 1.15; });
      y += 28;
    }
    for (const row of page) { row.draw(ctx, X, y); y += row.height; }
    if (one && frames.length) await drawFrames(ctx, frames, store, FOOT - 44 - STRIP, 3, SMALL);
    foot(ctx, note, i + 1, of);
    cards.push(canvas);
  }
  for (const [i, run] of photoCards.entries()) {
    const { canvas, ctx } = blankCard(note);
    ctx.font = font(30, 700);
    ctx.fillStyle = INK;
    ctx.fillText(i === 0 ? 'Log' : 'Log, continued', X, top); // the same name the PDF and the page give it
    await drawFrames(ctx, run, store, GRID_TOP, 2, LARGE);
    foot(ctx, note, textCards.length + i + 1, of);
    cards.push(canvas);
  }
  return cards;
}
