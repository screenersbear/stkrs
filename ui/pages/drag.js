// MOVING CARDS BY DRAGGING (Starky, 2026-12-03). Mouse: the card lifts after a few pixels of movement. Touch: press and
// hold a quarter second, so a plain swipe still scrolls. Keyboard: the arrow keys on a focused card move it one place.
// A card moves only among its own group (pinned among pinned, loose among loose). While it is held, the others slide
// out of its way (0.2s, calm, no bounce; none with reduced motion) and it floats on a chartreuse block. On letting go,
// onMove gets the group's ids in their new order; ui/logic/order.mjs works out the one place that changes.
import { shortestColumn } from '../logic/card-html.mjs';

const HOLD_MS = 250;
const START_PX = 5;
const EDGE_PX = 60;
const calm = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Puts the cards, in this order, back into the box's columns (each into the shortest), sliding each from where it was.
export function repack(box, cards) {
  const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
  const cols = [...box.children].filter((c) => c.classList.contains('card-col'));
  for (const col of cols) col.replaceChildren();
  for (const card of cards) cols[shortestColumn(cols.map((c) => c.offsetHeight))].append(card);
  box.order = cards;
  if (!calm()) return;
  for (const card of cards) {
    const was = before.get(card);
    const now = card.getBoundingClientRect();
    const dx = was.left - now.left;
    const dy = was.top - now.top;
    if (dx || dy) card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.4, 0, .2, 1)' });
  }
}

const idsOf = (cards) => cards.map((c) => c.dataset.id);

// The scrolling part of the page the wall sits in: the wall itself under the pinned band, or (a narrow Mac window) the
// whole page.
const scrolls = (box) => box && box.scrollHeight > box.clientHeight;
const scrollerOf = (el) => [el.closest('.view'), el.closest('.middle')].find(scrolls) ?? document.getElementById('main');

// ctx: { onMove(ids, id) }. Wired once per element; a later call only swaps the handler.
export function wireDrag(el, ctx) {
  el.dragCtx = ctx;
  if (el.dragWired) return;
  el.dragWired = true;
  let press = null;
  let drag = null;
  let swallow = false;

  const done = () => {
    clearTimeout(press?.timer);
    press = null;
    removeEventListener('pointermove', onPointerMove);
    removeEventListener('pointerup', onPointerUp);
    removeEventListener('pointercancel', onCancel);
  };

  function lift() {
    const { card, box } = press;
    const r = card.getBoundingClientRect();
    const ghost = card.cloneNode(true);
    ghost.classList.add('card-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` });
    document.body.append(ghost);
    card.classList.add('card-held');
    document.documentElement.classList.add('dragging');
    drag = { card, box, ghost, offX: press.x - r.left, offY: press.y - r.top, start: idsOf(box.order), last: null };
  }

  function follow(x, y) {
    drag.ghost.style.left = `${x - drag.offX}px`;
    drag.ghost.style.top = `${y - drag.offY}px`;
    const scroller = scrollerOf(el);
    const edge = scroller.getBoundingClientRect();
    if (y < edge.top + EDGE_PX) scroller.scrollTop -= 10;
    else if (y > edge.bottom - EDGE_PX) scroller.scrollTop += 10;
    const under = document.elementFromPoint(x, y)?.closest('.card');
    if (!under || under === drag.card || under.closest('.cards') !== drag.box || under === drag.last) {
      if (!under) drag.last = null;
      return;
    }
    drag.last = under;
    const order = [...drag.box.order];
    order.splice(order.indexOf(drag.card), 1);
    order.splice(order.indexOf(under) + (order.indexOf(under) >= drag.box.order.indexOf(drag.card) ? 1 : 0), 0, drag.card);
    repack(drag.box, order);
  }

  function onPointerMove(e) {
    if (!press) return;
    if (drag) return follow(e.clientX, e.clientY);
    const far = Math.hypot(e.clientX - press.x, e.clientY - press.y) > START_PX;
    if (!far) return undefined;
    if (press.touch) return done(); // moved before the hold: it is a scroll
    lift();
    return follow(e.clientX, e.clientY);
  }

  function onPointerUp() {
    if (drag) {
      const { card, box, ghost, start } = drag;
      ghost.remove();
      card.classList.remove('card-held');
      document.documentElement.classList.remove('dragging');
      drag = null;
      swallow = true;
      setTimeout(() => { swallow = false; }, 400);
      const ids = idsOf(box.order);
      if (ids.join('\n') !== start.join('\n')) el.dragCtx.onMove(ids, card.dataset.id);
    }
    done();
  }

  function onCancel() {
    if (drag) {
      drag.ghost.remove();
      drag.card.classList.remove('card-held');
      document.documentElement.classList.remove('dragging');
      repack(drag.box, drag.start.map((id) => drag.box.order.find((c) => c.dataset.id === id)));
      drag = null;
    }
    done();
  }

  el.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.card');
    if (!card || e.button !== 0 || !card.closest('.cards')?.order) return;
    press = { card, box: card.closest('.cards'), x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
    if (press.touch) press.timer = setTimeout(() => { if (press) lift(); }, HOLD_MS);
    addEventListener('pointermove', onPointerMove);
    addEventListener('pointerup', onPointerUp);
    addEventListener('pointercancel', onCancel);
  });
  // Once a card is held, the finger moves the card, not the page.
  el.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (e) => { if (drag || press?.touch) e.preventDefault(); });
  // The press that ends a drag is not also a press on the card.
  el.addEventListener('click', (e) => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);

  el.addEventListener('keydown', (e) => {
    const delta = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    const open = e.target.closest('.card-open');
    if (!delta || !open || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const card = open.closest('.card');
    const box = card.closest('.cards');
    if (!box?.order) return;
    e.preventDefault();
    el.dragCtx.onKey(idsOf(box.order), card.dataset.id, delta);
  });
}
