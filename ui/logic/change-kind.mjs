// CHANGING WHAT KIND OF NOTE IT IS, BY HAND (Starky, 2026-12-03: "the words never change"). A line, points, a checklist
// and a page are four ways to hold the same words, so a change of kind changes only the marks in front of the lines.
// Every line shows in every kind (2026-12-24: a titled note made a checklist hid its first line; a checklist made a line
// kept its "- [ ]"; a page made a line showed its raw log). Pure; ui/pages/scrap.js does the press, with Undo.
import { asChecklist, asPoints, isMoreOfItem, itemsOf, jotAsList, pointsOf } from './words.mjs';
import { entriesOf, wordsOfPage } from './page-log.mjs';

const MARK = /^(\s*)[-*•]\s+(\[[ xX]\]\s?)?/;
const marked = (line) => MARK.test(line);
const plain = (line) => line.replace(MARK, '$1');
const each = (text, change) => text.split('\n').map(change).join('\n');

// The words with each kind's own marks. titled: he gave the note a title of its own, so its first line is a line like any
// other; without one, the first line of plain words stays as the title.
export function wordsForKind(text, kind, titled = false) {
  const words = String(text ?? '');
  if (kind === 'note') return each(words, plain);
  if (kind !== 'list' && kind !== 'points') return words;
  const any = itemsOf(words).length + pointsOf(words).length > 0;
  if (kind === 'points') {
    if (any) return asPoints(words);
    return titled ? each(words, (l) => (l.trim() ? `- ${l.trim()}` : l)) : asPoints(jotAsList(words));
  }
  if (!any) return titled ? jotAsList(`○ ${words.replace(/^\s+/, '')}`) : jotAsList(words);
  // Some lines have marks already: those get a box, and the others, which a checklist would not show, become items too.
  let head = !titled;
  let open = false;
  return words.split('\n').filter((l) => l.trim()).map((line) => {
    const own = marked(line);
    const first = head;
    head = false;
    if (!own && open && isMoreOfItem(line)) return line; // more words of the item over it
    open = own || !first;
    if (own) return asChecklist(line);
    return first ? line : `- [ ] ${line.trim()}`;
  }).join('\n');
}

// A page with a log stays a page: its updates have nowhere to go in the other kinds.
export const staysPage = (scrap) => scrap?.kind === 'page' && entriesOf(scrap.text).some((e) => !(e.app && /^Started as /.test(e.text)));

// The note as another kind. It says he picked it (kindBy), so typing on does not turn it back. The same kind, or a page
// that has to stay one: the note as it was.
export function asKind(scrap, kind, now) {
  if (kind === scrap.kind || staysPage(scrap)) return scrap;
  const words = scrap.kind === 'page' ? wordsOfPage(scrap.text) : scrap.text;
  return { ...scrap, kind, kindBy: 'you', text: wordsForKind(words, kind, !!scrap.title), changed: now };
}
