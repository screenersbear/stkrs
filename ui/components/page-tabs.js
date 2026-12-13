// Writing / Log, pressed at the top of an open page (ui/logic/log-html.mjs pageTabsHtml draws them): shows one or the
// other at once, without drawing the page again (so nothing being typed is lost).
// The writing keeps its scroll place while the log is shown (handoff 16); the log opens at its top.
export function showPageTab(el, tab) {
  const cols = el.querySelector('.page-cols');
  const body = el.querySelector('.sheet-body');
  if (body && cols && !cols.classList.contains('on-log') && tab === 'log') el.dataset.wordsAt = String(body.scrollTop);
  for (const b of el.querySelectorAll('[data-page-tab]')) b.setAttribute('aria-pressed', String(b.dataset.pageTab === tab));
  cols?.classList.toggle('on-log', tab === 'log');
  if (!body) return;
  body.scrollTop = 0;
  const at = Number(el.dataset.wordsAt || 0);
  if (tab !== 'log' && at) requestAnimationFrame(() => { (el.querySelector('.sheet-body') ?? body).scrollTop = at; }); // once the writing is laid out
}
