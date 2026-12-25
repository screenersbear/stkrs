// Shared helpers for the browser tests.
import cfg from '../../kit.config.mjs';

export { cfg };

export const CLICKABLE = [
  'button',
  'a[href]',
  '[role="button"]',
  '[role="tab"]',
  '[role="menuitem"]',
  '[onclick]',
  'input[type="button"]',
  'input[type="submit"]',
  'input[type="checkbox"]',
  'input[type="radio"]',
  'summary',
  'label[for]',
].join(',');

/** Collect every problem a page reports while we use it. */
export function watch(page, origin) {
  const problems = [];
  const ignored = (text) => cfg.ignoreConsoleErrors.some((s) => text.includes(s));
  page.on('console', (m) => {
    // "Failed to load resource" is reported below with its URL, so skip the URL-less duplicate.
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource') && !ignored(m.text())) {
      problems.push(`console.error: ${m.text()}`);
    }
  });
  page.on('response', (r) => {
    if (r.url().startsWith(origin) && r.status() >= 400 && !ignored(r.url())) {
      problems.push(`HTTP ${r.status()} for ${r.url()}`);
    }
  });
  // A reload cancels what the page was still fetching (its look every two seconds, code that loads after the wall):
  // that is the browser leaving, not a failure (Safari says "Importing a module script
  // failed"). It counts unless the page left within the second.
  let left = 0;
  let cancelled = [];
  page.on('framenavigated', (frame) => {
    if (frame !== page.mainFrame()) return;
    left = Date.now();
    for (const one of cancelled) if (left - one.at < 1000) problems.splice(problems.indexOf(one.said), 1);
    cancelled = [];
  });
  const leaving = (said) => {
    const at = Date.now();
    if (at - left < 1000) return;
    cancelled.push({ said, at });
    problems.push(said);
  };
  page.on('pageerror', (e) => {
    const said = `JS crash: ${e.message}`;
    if (e.message === 'Importing a module script failed.') leaving(said); else problems.push(said);
  });
  page.on('requestfailed', (r) => {
    if (!r.url().startsWith(origin) || ignored(r.url())) return;
    const why = r.failure()?.errorText;
    const said = `request failed: ${r.url()} (${why})`;
    if (/aborted|cancelled/i.test(why ?? '')) leaving(said); else problems.push(said);
  });
  // Never let an alert/confirm freeze the run. Dismiss = the "cancel" path.
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  return problems;
}

/**
 * Tag every visible, clickable, same-site element with data-safety-idx
 * and return a fingerprint + human label for each, in page order.
 */
export async function markClickables(page) {
  return page.evaluate(
    ({ sel, skip }) => {
      document.querySelectorAll('[data-safety-idx]').forEach((e) => e.removeAttribute('data-safety-idx'));
      const out = [];
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        // 1px or smaller: a label kept for screen readers only, which no one can see to click.
        if (r.width <= 1 || r.height <= 1 || cs.visibility === 'hidden' || cs.display === 'none') continue;
        // Folded inside a closed <details> (or any part the browser is not drawing): no one can see it to click it until
        // its summary is pressed, and that press is tested on its own (the clicks it reveals come one level deeper).
        if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true })) continue;
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
        // Inside an inert part (a swipe page or panel that isn't showing): nobody can click it until it's shown,
        // and the click that shows it is tested on its own.
        if (el.closest('[inert]')) continue;
        if (skip.some((s) => el.closest(s))) continue;
        if (el.tagName === 'A') {
          const href = el.getAttribute('href') || '';
          if (/^(mailto:|tel:|sms:|javascript:)/i.test(href)) continue;
          const u = new URL(el.href, location.href);
          if (u.origin !== location.origin || el.target === '_blank' || el.hasAttribute('download')) continue;
        }
        const label = (
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          el.innerText ||
          el.value ||
          el.id ||
          el.getAttribute('class') ||
          el.tagName
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 60);
        const fp = [el.tagName, el.id, el.getAttribute('class'), el.getAttribute('href'), label].join('|');
        el.setAttribute('data-safety-idx', String(out.length));
        out.push({ fp, label: `<${el.tagName.toLowerCase()}> "${label}"` });
      }
      return out;
    },
    { sel: CLICKABLE, skip: cfg.skipClickSelectors },
  );
}

/** A brand new, isolated browser tab (fresh storage) with the same device settings as the project. */
export async function freshPage(browser, testInfo, path) {
  const u = testInfo.project.use;
  const ctx = await browser.newContext({
    baseURL: u.baseURL,
    viewport: u.viewport,
    userAgent: u.userAgent,
    deviceScaleFactor: u.deviceScaleFactor,
    isMobile: u.isMobile,
    hasTouch: u.hasTouch,
  });
  const page = await ctx.newPage();
  const problems = watch(page, new URL(u.baseURL).origin);
  await page.goto(path);
  await page.waitForLoadState('networkidle').catch(() => {});
  return { ctx, page, problems };
}

export async function clickIdx(page, idx) {
  await page.locator(`[data-safety-idx="${idx}"]`).first().click({ timeout: 3000 });
  await page.waitForTimeout(cfg.settleMs);
}

/** The page has started: its tabs, bar and buttons work (it asks the engine who it is first). On a busy Mac a press can beat that. */
export const started = (page) => page.locator('html[data-view]').waitFor();
/** An open note's log takes presses (its code loads the first time a note is opened). */
export const logReady = (page) => page.locator('.sheet[data-log-ready]').waitFor();

/**
 * Jot a note from the green bar and keep it with no title (handoff 15, phone and Mac): open the box, the words in the
 * body, Save. The title is asked first, in the box, so no popup comes after.
 */
export async function jot(page, words, { list = false, asPage = false } = {}) {
  await started(page);
  await page.locator('#jot-title').click();
  if (list) await page.locator('#capture .jot-list').click();
  if (asPage) await page.locator('#capture .jot-page').click();
  if (words) await page.locator('#capture-text').fill(words);
  await page.locator('#capture .jot-save').click();
}

/** The same, with a title typed first. */
export async function jotTitled(page, title, words, { asPage = false } = {}) {
  await started(page);
  await page.locator('#jot-title').click();
  if (asPage) await page.locator('#capture .jot-page').click();
  await page.locator('#jot-title').fill(title);
  await page.locator('#capture-text').fill(words);
  await page.locator('#capture .jot-save').click();
}

// The caret to the start of its line. A Mac browser takes Home as "scroll to the top" and leaves the caret where it
// is, so on a Mac the tests press Command-Left, the key a Mac person uses (seen on Starky's Mac, 2026-12-14).
export const LINE_START = process.platform === 'darwin' ? 'Meta+ArrowLeft' : 'Home';

/** The open note is up: its code loads just after the wall, so the first one can come a moment after the press. */
export const noteUp = (page, root, act = 'more') => page.locator(`${root} .acts, ${root} [data-act="${act}"]`).first().waitFor({ state: 'attached' });

/** Press one of an open note's buttons. Page, Archive (Restore), Bin and Color sit behind More since 2026-12-16 (his
 *  pick "Four buttons + More"): More opens first when the button is not showing. root: the open note. */
export async function press(page, act, root = '.sheet') {
  await noteUp(page, root, act);
  const button = page.locator(`${root} [data-act="${act}"]`).first();
  if (!(await button.isVisible())) await page.locator(`${root} .acts [data-act="more"]`).click();
  await button.click();
}

/** Show an open page's log: its Log tab where the log has one (a narrow screen), and on a page with no log yet the
 *  Update ring, which starts one (handoff 22: a new page is just writing). root: the open note. */
export async function showLog(page, root = '.sheet') {
  await noteUp(page, root);
  const update = page.locator(`${root} .acts [data-act="update"]`);
  if (await update.isVisible()) return update.click();
  const tab = page.locator(`${root} [data-page-tab="log"]`);
  if (await tab.isVisible()) await tab.click();
  return undefined;
}

/** Open More, so its buttons show (for checks rather than presses). */
/** Open Move on an open note: it sits inside More now (handoff 23). root: the open note. */
export async function openMove(page, root = '.sheet') {
  await showMore(page, root);
  await page.locator(`${root} .acts [data-act="move"]`).click();
}

/** The open note made its own project AND put inside it, as Make this a project did before handoff 26 (the note now
 *  stays where it was): the Project ring, then Move from the new project's "Where it started" tag. Ends inside the new
 *  project, nothing open. name: the project's name (the note's own title when left out). */
export async function ownProjectWithNote(page, name) {
  await press(page, 'project');
  if (name) await page.locator('.ask #ask-text').fill(name);
  else await page.locator('.ask .ask-name').click();
  await page.locator('.ask [data-ask="yes"]').click();
  await skipStages(page);
  const title = (await page.locator('#project-head .project-name b').textContent()).trim();
  await page.locator('#view-wall .tag.started').click();
  await openMove(page);
  await page.locator('.sheet .pick[data-into]', { hasText: title }).first().click();
  await page.locator('.sheet [data-act="close"]').first().click();
  await page.locator('.sheet').waitFor({ state: 'detached' });
}

export async function showMore(page, root = '.sheet') {
  await noteUp(page, root);
  const more = page.locator(`${root} .acts [data-act="more"]`);
  if (await more.isVisible()) await more.click();
}

/** A new project asks for its stages (item 29): Skip leaves it with the one, "Started". */
export async function skipStages(page) {
  await page.locator('.name-stages [data-ns="skip"]').click();
  await page.locator('.name-stages').waitFor({ state: 'detached' });
}

/** A new project from the New project ring, its stages named (none: Skip). Ends inside it, on its first stage. */
export async function makeProject(page, name, stages = []) {
  await page.locator('#view-wall [data-new-project]').click();
  await page.locator('.ask #ask-text').fill(name);
  await page.keyboard.press('Enter');
  await page.locator('.name-stages').waitFor();
  if (!stages.length) return skipStages(page);
  for (const [i, stage] of stages.entries()) {
    if (i) await page.keyboard.press('Enter'); // on to the next line
    await page.locator('.ns-lines input').nth(i).fill(stage);
  }
  await page.locator('.name-stages [data-ns="start"]').click();
  return page.locator('.name-stages').waitFor({ state: 'detached' });
}

/** New stage in the Stages panel (on the phone, its Stages tab is open already). He goes to it. */
export async function addStage(page, name) {
  await page.locator('.stage-col .sc-new').click();
  await page.locator('#ask-text').fill(name);
  await page.locator('.ask [data-ask="yes"]').click();
  await page.locator('#project-head .stage-line b', { hasText: name }).waitFor({ state: 'attached' });
}
