// OPTIONS' HTML (Dots), for the Mac and for the phone: the shelves with their dots and counts, being in step with
// the other device (two dots joined by a line), and the key to the dots. Pure strings.
import { escapeHtml as esc } from './markdown.mjs';
import { icon } from './icons.mjs';
import { dotSvg, INK, ringSvg } from './dots.mjs';
import { keyHtml, shelfListHtml } from './wall-html.mjs';
import { defaultSize, textSizeHtml } from './text-size.mjs';
import { isClosed } from './became.mjs';
import { binSettingsHtml } from './bin-html.mjs';
import { projectsOf } from './projects.mjs';

const head = `<div class="sheet-head"><button type="button" class="ring-btn" data-act="close" aria-label="Back to the wall">${icon('back')}</button>
  <span class="sh">Options</span><span class="ring-space"></span></div>`;
// A named way out at the foot as well as the back ring (handoff 25).
const CLOSE = '<p class="way-out"><button type="button" class="b-second" data-act="close">Close</button></p>';

// Two dots joined by a line: in step. The second is a ring while they are not (yet) joined.
export function stepHtml(line, joined) {
  return `<p class="step-row">${dotSvg({ color: INK, cut: 'full' }, 20)}<span class="join${joined ? '' : ' off'}"></span>${joined ? dotSvg({ color: INK, cut: 'full' }, 20) : ringSvg(20)}<span>${esc(line)}</span></p>`;
}

const keyBlock = `<button type="button" class="b-second" data-act="how">How STKRS works</button><h3 class="sh">How to read a dot</h3>${keyHtml(12)}<p class="dim">The color is the shelf. The shelf's name is always written beside it too.</p>`;
// review: the weekly review's part (ui/logic/review-html.mjs), made by Options once it has loaded that.
const shelves = (scraps, review = '', bin = []) => `<h3 class="sh">Shelves</h3>${shelfListHtml(scraps, { s: 20 })}${projectsHtml(scraps)}${archiveHtml(scraps)}${review}${binSettingsHtml(bin)}`;

// Projects: how many there are. New project is the dashed folder at the end of the wall's Projects row (handoff 9A).
export function projectsHtml(scraps) {
  const n = projectsOf(scraps).length;
  const words = n ? `${n} ${n === 1 ? 'project' : 'projects'} on the wall.` : 'A project holds notes that belong together.';
  return `<h3 class="sh">Projects</h3><p class="dim">${words} The + at the end of the Projects row, at the top of the wall, starts a new one.</p>`;
}

// The archive: how many notes are put away, and the way to see them (on the wall, until Back to the wall).
export function archiveHtml(scraps) {
  const n = scraps?.filter(isClosed).length ?? 0;
  const words = n ? `${n} ${n === 1 ? 'note' : 'notes'} in the archive, kept in your files.` : 'Nothing archived yet. Archive takes a note off the wall and keeps it.';
  return `<h3 class="sh">Archive</h3><p class="dim">${words}</p><button type="button" class="b-second" data-act="archive">Open the archive</button>`;
}

// The page on a computer. machine: 'mac' or 'pc', so it says the right one. s: { machine, scraps, folder, mother, line, pairLink, pairError, qr (svg), textSize, review (html) }
export function macSettingsHtml(s) {
  const pc = s.machine === 'pc';
  const here = pc ? 'this PC' : 'this Mac';
  const pair = s.pairLink
    ? `<li><p><b>Scan this with your iPhone's camera.</b> STKRS opens. Tap Share, then Add to Home Screen. From then on, anything you jot there is on ${here} in seconds.</p>
        <div class="qr" aria-label="Pairing code for your phone">${s.qr}</div>
        <button type="button" class="b-second" data-act="copy-link">No camera handy? Copy the link for Safari on the phone</button></li>`
    : `<li><p>Make a key that can only reach your private notes. GitHub opens with it filled in: under Repository access choose <b>Only select repositories</b>, pick <b>rounds-data</b> (your one sync repository; a key you already made for it works too), then Generate token and copy it.</p>
        <button type="button" class="b-second" data-act="new-key">Make a phone key on GitHub</button></li>
      <li><p>Paste the key here. STKRS checks it, then shows a code. The key is never kept on ${here}.</p>
        <form class="line-form" data-own="key"><label class="visually-hidden" for="phone-key">Phone key</label><input id="phone-key" type="password" placeholder="github_pat_…" autocomplete="off" spellcheck="false"><button type="submit" class="ring-btn small" aria-label="Check the key">${icon('done', 18)}</button></form>
        ${s.pairError ? `<p class="field-error">${esc(s.pairError)}</p>` : ''}</li>`;
  return `${head}<div class="sheet-body options">${textSizeHtml(s.textSize ?? defaultSize('mac'), 'mac')}${shelves(s.scraps, s.review, s.bin)}
    <h3 class="sh">Your phone</h3>${stepHtml(s.line || `Your phone sends its notes to your private repo; ${here} picks them up by itself.`, !!s.line)}<ol class="steps">${pair}</ol>
    <h3 class="sh">Your notes</h3><p class="dim">Every note is one plain markdown file, here and in your private sync repository rounds-data, in its stkrs folder. Mother, Claude or any app can read them.</p>
      <p><code>${esc(s.folder)}</code></p><button type="button" class="b-second" data-act="folder">Show the folder in ${pc ? 'File Explorer' : 'Finder'}</button>
    <h3 class="sh">Mother</h3>${stepHtml(s.mother ? 'Connected: she reads your notes and hears what each one became.' : `Mother is not on ${here} yet.`, !!s.mother)}
    ${keyBlock}${CLOSE}</div>`;
}

// phone: { scraps, paired, line, standalone, textSize, review (html) }
export function phoneSettingsHtml(s) {
  const pairing = s.paired
    ? `${stepHtml(s.line || 'In step with your Mac', true)}<button type="button" class="b-second" data-act="sync">Sync now</button> <button type="button" class="b-second" data-act="forget">Unpair this phone</button>`
    : `${stepHtml('Not paired yet: notes stay on this device.', false)}<p class="dim">Open STKRS on your Mac, go to Options, and scan the code it shows with this phone's camera. Or paste the link from your Mac here.</p>
       <form class="line-form" data-own="link"><label class="visually-hidden" for="pair-link">Pairing link</label><input id="pair-link" placeholder="Paste the link from your Mac" autocomplete="off" spellcheck="false"><button type="submit" class="ring-btn small" aria-label="Pair">${icon('done', 18)}</button></form>`;
  const home = s.standalone ? '' : '<h3 class="sh">On your home screen</h3><p class="dim">In Safari tap Share, then Add to Home Screen. STKRS then opens like an app, straight to the jot line.</p>';
  return `${head}<div class="sheet-body options">${textSizeHtml(s.textSize ?? defaultSize('phone'), 'phone')}${shelves(s.scraps, s.review, s.bin)}<h3 class="sh">This device</h3>${pairing}${home}${keyBlock}${CLOSE}</div>`;
}
