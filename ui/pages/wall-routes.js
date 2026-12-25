// Draws the dotted routes between notes and the pages that grew from them (ui/logic/wall-routes.mjs finds the way).
// Runs each time the cards are packed: after a filter, a search or a change of width. No animation.
import { routeFor, routesSvg } from '../logic/wall-routes.mjs';

export function drawRoutes(el) {
  el.querySelector('.wall-routes')?.remove();
  const pages = [...el.querySelectorAll('.card[data-grew]')];
  if (!pages.length || !el.clientWidth) return;
  const box = el.getBoundingClientRect();
  const rectOf = (node) => {
    const r = node.getBoundingClientRect();
    return { left: r.left - box.left, right: r.right - box.left, top: r.top - box.top + el.scrollTop, bottom: r.bottom - box.top + el.scrollTop };
  };
  const cards = [...el.querySelectorAll('.card')].filter((card) => card.getClientRects().length); // not one in a folded month
  const rects = cards.map(rectOf);
  const endOf = (card) => {
    const dot = rectOf(card.querySelector('.card-top .dot') ?? card);
    return { rect: rects[cards.indexOf(card)], y: (dot.top + dot.bottom) / 2 };
  };
  const size = { width: el.clientWidth, height: el.scrollHeight };
  const routes = pages.map((page) => {
    const note = cards.find((card) => card.dataset.id === page.dataset.grew);
    return note ? routeFor(endOf(note), endOf(page), rects, size) : null;
  });
  el.insertAdjacentHTML('beforeend', routesSvg(routes, size));
}
