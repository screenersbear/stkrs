// A PAGE'S LOG (handoff item 8B, Starky, 2026-12-07): the idea's arc, kept in the page's own file under a "Log"
// heading in plain markdown that reads well in any notes app. Newest on top; each update is dated by the app when kept,
// in the clock of the device that kept it, with its offset, so phone and Mac show the same date:
//
//   ## Log
//
//   ### 2026-12-07 09:12 (-05:00)
//   Second pass at the board.
//   ![board-v2.png](../files/20261207-091200-abcd-2-board-v2.png)
//
//   ### 2026-12-01 23:02 (-05:00) · STKRS
//   Started as a note: Summoning sickness, the app
//
// A project's own update ends with the stage it is in (handoff 29), "· in The look 2026-12-21T09:00:00.000Z": the
// stage's name and moment, as in the project's `stages:` line.
// "· STKRS" marks a line the app wrote (drawn with a solid dot). Photos and files are ordinary links to stkrs/files/,
// beside the notes, like any attachment. Pure; ui/pages/page-log.js does the pressing.
import { isFileName, isImage, shownName } from './attachments.mjs';
import { stagesFrom, stagesLine } from './stage-line.mjs';

export const LOG = '## Log';
const HEAD = /^### (\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}) \(([+-]\d{2}:\d{2})\)( · STKRS)?\s*$/;
const LINK = /^!?\[[^\]]*\]\(\.\.\/files\/([^)\s]+)\)$/;
const STAGE = /^· in (\S.*)$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n) => String(n).padStart(2, '0');

// "2026-12-07 09:12 (-05:00)": a moment in the clock of the device it was kept on. offset: minutes, as getTimezoneOffset.
export function stampOf(date, offset = date.getTimezoneOffset()) {
  const local = new Date(date.getTime() - offset * 60000);
  const sign = offset > 0 ? '-' : '+';
  const off = Math.abs(offset);
  return `${local.getUTCFullYear()}-${two(local.getUTCMonth() + 1)}-${two(local.getUTCDate())} ${two(local.getUTCHours())}:${two(local.getUTCMinutes())} (${sign}${two(Math.floor(off / 60))}:${two(off % 60)})`;
}

// "7 Dec · 9:12", as written in the stamp (never moved to another clock).
export function shownStamp(stamp) {
  const m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(String(stamp ?? ''));
  if (!m) return '';
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ''} · ${Number(m[4])}:${m[5]}`;
}

// The moment a stamp names, in ms (for sorting), or NaN.
export const timeOf = (stamp) => {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) \(([+-]\d{2}:\d{2})\)/.exec(String(stamp ?? ''));
  return m ? Date.parse(`${m[1]}T${m[2]}:00${m[3]}`) : NaN;
};

// Where the app's log starts in a page's lines (-1: it has none): the Log heading with a dated update under it. A
// heading of his own that says "Log" is his writing. from: the first update's line.
function logAt(lines) {
  const from = lines.findIndex((l, i) => HEAD.test(l) && lines.slice(0, i).some((one) => one.trim() === LOG));
  return { at: from < 0 ? -1 : lines.slice(0, from).map((l) => l.trim()).lastIndexOf(LOG), from };
}

// { words, entries: [{ at, app, text, files, stage? }] }: his writing above the Log heading, and the updates under it.
// Lines written under the heading before the first update are his too, so they stay in his writing.
export function splitLog(text) {
  const lines = String(text ?? '').split('\n');
  const { at, from } = logAt(lines);
  if (at < 0) return { words: String(text ?? ''), entries: [] };
  const entries = [];
  let open = null;
  for (const line of lines.slice(from)) {
    const head = HEAD.exec(line);
    if (head) { open = { at: `${head[1]} ${head[2]}:${head[3]} (${head[4]})`, app: !!head[5], text: [], files: [] }; entries.push(open); continue; }
    const link = LINK.exec(line.trim());
    const stage = STAGE.test(line) ? stagesFrom(STAGE.exec(line)[1])[0] : null;
    if (link && isFileName(link[1])) open.files.push(link[1]);
    else if (stage) open.stage = stage;
    else open.text.push(line);
  }
  const loose = lines.slice(at + 1, from).some((l) => l.trim());
  const words = lines.slice(0, loose ? from : at).join('\n').replace(/\s+$/, '');
  return { words, entries: entries.map((e) => ({ ...e, text: e.text.join('\n').trim() })) };
}

const linkOf = (name) => `${isImage(name) ? '!' : ''}[${shownName(name)}](../files/${name})`;
const entryText = (e) => [`### ${e.at}${e.app ? ' · STKRS' : ''}`, ...(e.text ? [e.text] : []), ...e.files.map(linkOf), ...(e.stage ? [`· in ${stagesLine([e.stage])}`] : [])].join('\n');

// The page's whole text from its writing and its updates (newest first). No updates: no Log heading.
export function joinLog(words, entries) {
  const body = String(words ?? '').replace(/\s+$/, '');
  if (!entries?.length) return body;
  const sorted = [...entries].sort((a, b) => (timeOf(b.at) || 0) - (timeOf(a.at) || 0));
  return `${body}${body ? '\n\n' : ''}${LOG}\n\n${sorted.map(entryText).join('\n\n')}\n`;
}

export const wordsOfPage = (text) => splitLog(text).words;
export const entriesOf = (text) => splitLog(text).entries;
// New writing above the log, the log kept as it is.
export const withWords = (text, words) => joinLog(words, entriesOf(text));

const tidyText = (t) => String(t ?? '').replace(/\r\n?/g, '\n').split('\n').filter((l) => !HEAD.test(l) && l.trim() !== LOG).join('\n').trim();

// One more update: words and/or files, and for a project's own, the stage it is in. Nothing to keep: the text as it was.
export function addUpdate(text, { words = '', files = [], app = false, stage = null } = {}, date = new Date(), offset) {
  const clean = tidyText(words);
  const kept = (files ?? []).filter(isFileName);
  if (!clean && !kept.length) return String(text ?? '');
  const { words: page, entries } = splitLog(text);
  return joinLog(page, [{ at: stampOf(date, offset), app, text: clean, files: kept, ...(stage ? { stage } : {}) }, ...entries]);
}

// The update at index (newest first) with new words; its date stays what it was. A line the app wrote ("Next phase: a
// shoot") takes his words too (Starky, 2026-12-12) and keeps its solid dot.
export function editUpdate(text, index, words) {
  const { words: page, entries } = splitLog(text);
  if (!entries[index]) return String(text ?? '');
  return joinLog(page, entries.map((e, i) => (i === index ? { ...e, text: tidyText(words) } : e)));
}

export function dropUpdate(text, index) {
  const { words: page, entries } = splitLog(text);
  if (!entries[index]) return String(text ?? '');
  return joinLog(page, entries.filter((_, i) => i !== index));
}

// How many updates the card's foot counts: every line but "Started as a line", "Started from the idea" and the "Next
// phase" lines, which head a log's parts (handoff 20).
export const updateCount = (text) => entriesOf(text).filter((e) => !(e.app && /^(Started as |Next phase: |Started from the [^\n]*$)/.test(e.text))).length;

// Every file named in the log (for numbering new ones so names never clash).
export const logFiles = (text) => entriesOf(text).flatMap((e) => e.files);
