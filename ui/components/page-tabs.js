// Writing / Log, pressed at the top of an open page (ui/logic/log-html.mjs pageTabsHtml draws them): shows one or the
// other at once, without drawing the page again (so nothing being typed is lost), from the top.
export function showPageTab(el, tab) {
  for (const b of el.querySelectorAll('[data-page-tab]')) b.setAttribute('aria-pressed', String(b.dataset.pageTab === tab));
  el.querySelector('.page-cols')?.classList.toggle('on-log', tab === 'log');
  const body = el.querySelector('.sheet-body');
  if (body) body.scrollTop = 0;
}
