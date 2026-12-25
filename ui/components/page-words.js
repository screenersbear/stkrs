// THE PAGE'S WORDS, AS THEY LOOK (Starky, 2026-12-12). A box he writes in where a heading is big, a bullet is a dot
// and a checkbox is a ring to tick, in place of the old plain text box that showed "##" and "- [ ]". Its value is
// still the page's plain markdown (ui/logic/page-lines.mjs does the reading and writing), so ui/pages/scrap.js keeps
// it exactly as before. Return carries a list on; the writing tools work on the lines the caret touches.
import { editorHtml, enterLines, backLine, lineOf, pasteLines, runsText, shownLength, tickLine, toolLines, withShortcut } from '../logic/page-lines.mjs';
import { toolKey } from '../logic/write-tools.mjs';
import { noted, redone, startUndo, undoKey, undone } from '../logic/undo-list.mjs';

const BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE)$/;
const TICK_WIDTH = 34; // the ring's room at the left of a checkbox line: a press there ticks it

// The lines under a node, as { mark, runs }: each block is a line, a <br> ends one, loose text makes one.
function readLines(root) {
  const lines = [];
  let cur = null;
  const start = (mark) => { cur = { mark, runs: [] }; lines.push(cur); };
  const walk = (node, b, i) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) { if (!cur) start(''); cur.runs.push({ text: child.data.replace(/ /g, ' '), b, i }); return; }
      if (child.nodeType !== 1) return;
      if (child.tagName === 'BR') { if (!cur) start(''); if (child.nextSibling) cur = null; return; }
      if (BLOCK.test(child.tagName)) { start(child.dataset.mark ?? ''); walk(child, b, i); cur = null; return; }
      const weight = child.style.fontWeight;
      const bold = b || /^(B|STRONG)$/.test(child.tagName) || weight === 'bold' || Number(weight) >= 600;
      walk(child, bold, i || /^(I|EM)$/.test(child.tagName) || child.style.fontStyle === 'italic');
    });
  };
  walk(root, false, false);
  return lines;
}
const textOf = (fragment) => { const box = document.createElement('div'); box.appendChild(fragment); return readLines(box).map((l) => runsText(l.runs)).join(''); };
const mdOf = (line) => (line.dataset.mark ?? '') + readLines(line).map((l) => runsText(l.runs)).join('');

class PageWords extends HTMLElement {
  get value() { return readLines(this).map((l) => l.mark + runsText(l.runs)).join('\n'); }

  set value(text) { this.innerHTML = editorHtml(text); this.showEmpty(); this.steps = startUndo(this.value); }

  connectedCallback() {
    if (this.wired) return;
    this.wired = true;
    this.showEmpty();
    this.steps = startUndo(this.value); // what Command-Z goes back through (ui/logic/undo-list.mjs)
    this.addEventListener('beforeinput', (e) => { if (/^history/.test(e.inputType)) { e.preventDefault(); this.goBack(e.inputType === 'historyRedo'); } });
    this.addEventListener('keydown', (e) => this.onKey(e));
    this.addEventListener('input', () => this.onInput());
    this.addEventListener('paste', (e) => this.onPaste(e));
    this.addEventListener('drop', (e) => e.preventDefault()); // dropped web pages would bring their own markup
    this.addEventListener('click', (e) => this.onClick(e));
  }

  showEmpty() { this.classList.toggle('empty', !this.value); }

  // The line that holds a node (a child of this box).
  lineOf(node) {
    let at = node;
    while (at && at.parentNode !== this) at = at.parentNode;
    return at;
  }

  // Where the caret is: { range, line (its element), index, at (letters shown before it in its line) }.
  caret() {
    const sel = getSelection();
    if (!sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!this.contains(range.startContainer)) return null;
    const line = range.startContainer === this ? this.childNodes[range.startOffset] || this.lastChild : this.lineOf(range.startContainer);
    if (!line) return null;
    const before = document.createRange();
    before.setStart(line, 0);
    before.setEnd(range.startContainer === this ? line : range.startContainer, range.startContainer === this ? 0 : range.startOffset);
    return { range, line, index: [...this.childNodes].indexOf(line), at: before.toString().length };
  }

  // Puts the caret in line index, after at letters.
  place(index, at) {
    const line = this.childNodes[Math.max(0, Math.min(index, this.childNodes.length - 1))];
    if (!line) return;
    const range = document.createRange();
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    let left = Math.max(0, at);
    let node = walker.nextNode();
    range.setStart(line, 0);
    while (node) {
      if (left <= node.data.length) { range.setStart(node, left); break; }
      left -= node.data.length;
      range.setStart(node, node.data.length);
      node = walker.nextNode();
    }
    range.collapse(true);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  toEnd() { this.focus(); this.place(this.childNodes.length - 1, Infinity); }

  // Lines index..index+count-1 made again from markdown, the caret put back, and the change told (so it is kept).
  swap(index, count, lines, [line, at], tell = true) {
    const made = document.createElement('div');
    made.innerHTML = editorHtml(lines.join('\n'));
    const old = [...this.childNodes].slice(index, index + count);
    const after = old.length ? old[old.length - 1].nextSibling : null;
    old.forEach((n) => n.remove());
    [...made.childNodes].forEach((n) => this.insertBefore(n, after));
    this.place(index + line, at);
    this.showEmpty();
    if (tell) this.changed();
  }

  // A change that stands alone for undo: a paste, a Return, a tick, a writing tool.
  changed() {
    this.alone = true;
    this.dispatchEvent(new Event('input', { bubbles: true }));
    this.alone = false;
  }

  seen() { const c = this.caret(); return { value: this.value, caret: c ? [c.index, c.at] : null }; }

  // One step back (or forward again), told like any change so it is kept.
  goBack(forward) {
    const next = (forward ? redone : undone)(this.steps);
    if (next === this.steps) return;
    this.steps = next;
    this.innerHTML = editorHtml(next.now.value);
    if (next.now.caret) this.place(...next.now.caret); else this.place(this.childNodes.length - 1, Infinity);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // The caret's line split at the caret (anything picked goes first): its markdown before and after.
  split() {
    const picked = getSelection().rangeCount && !getSelection().getRangeAt(0).collapsed;
    if (picked) { this.midway = true; document.execCommand('delete'); this.midway = false; } // one step with what comes in its place
    const c = this.caret();
    if (!c) return null;
    if (c.line.nodeType !== 1) { this.tidy(); return this.split(); }
    const head = document.createRange();
    head.setStart(c.line, 0);
    head.setEnd(c.range.startContainer, c.range.startOffset);
    const tail = document.createRange();
    tail.setStart(c.range.startContainer, c.range.startOffset);
    tail.setEnd(c.line, c.line.childNodes.length);
    return { ...c, head: (c.line.dataset.mark ?? '') + textOf(head.cloneContents()), tail: textOf(tail.cloneContents()) };
  }

  onKey(event) {
    if (event.isComposing) return;
    const back = undoKey(event);
    if (back) { event.preventDefault(); this.goBack(back === 'redo'); return; }
    const tool = toolKey(event);
    if (tool) { event.preventDefault(); this.useTool(tool); return; }
    if (event.key === 'Enter') {
      event.preventDefault();
      const s = this.split();
      if (!s) return;
      const next = enterLines(s.head, s.tail, event.shiftKey);
      this.swap(s.index, 1, next.lines, next.caret);
      return;
    }
    if (event.key !== 'Backspace') return;
    const c = this.caret();
    if (!c || !c.range.collapsed || c.at > 0 || c.line.nodeType !== 1) return;
    const words = backLine(mdOf(c.line));
    if (words === null) return;
    event.preventDefault();
    this.swap(c.index, 1, [words], [0, 0]);
  }

  // Loose text (a select-all and type can leave it) is put back into lines, with the caret where it was.
  tidy() {
    if ([...this.childNodes].every((n) => n.nodeType === 1 && n.classList.contains('ln'))) return;
    const sel = getSelection();
    let shown = 0;
    if (sel.rangeCount && this.contains(sel.getRangeAt(0).startContainer)) {
      const r = document.createRange();
      r.setStart(this, 0);
      r.setEnd(sel.getRangeAt(0).startContainer, sel.getRangeAt(0).startOffset);
      shown = r.toString().length;
    }
    this.innerHTML = editorHtml(this.value);
    const lengths = [...this.childNodes].map((n) => n.textContent.length);
    let index = 0;
    while (index < lengths.length - 1 && shown > lengths[index]) { shown -= lengths[index]; index += 1; }
    this.place(index, shown);
  }

  // After each letter: "- ", "## " or "[ ] " typed at the start of a plain line makes it a bullet, heading or box.
  onInput() {
    this.tidy();
    this.showEmpty();
    this.shortcut();
    if (!this.midway) this.steps = noted(this.steps, this.seen(), { at: Date.now(), step: this.alone });
  }

  shortcut() {
    const c = this.caret();
    if (!c || c.line.nodeType !== 1) return;
    const md = withShortcut(mdOf(c.line));
    if (lineOf(md).mark === (c.line.dataset.mark ?? '')) return;
    const gone = c.line.textContent.length - shownLength(lineOf(md).words);
    this.swap(c.index, 1, [md], [0, c.at - gone], false);
  }

  onPaste(event) {
    const text = event.clipboardData?.getData('text/plain');
    if (text === undefined) return;
    event.preventDefault();
    const s = this.split();
    if (!s) return;
    const next = pasteLines(s.head, text, s.tail);
    this.swap(s.index, 1, next.lines, next.caret);
  }

  // A press on a checkbox's ring ticks it.
  onClick(event) {
    const line = event.target.closest?.('.ln');
    if (!line || !/^(todo|done)$/.test(line.dataset.kind)) return;
    if (event.clientX - line.getBoundingClientRect().left > TICK_WIDTH) return;
    const index = [...this.childNodes].indexOf(line);
    this.swap(index, 1, [tickLine(mdOf(line))], [0, line.textContent.length]);
  }

  // A writing tool pressed: Heading, Bullet and Checkbox change the lines the caret touches; Bold and Italic the
  // words picked.
  useTool(tool) {
    this.focus();
    if (tool === 'bold' || tool === 'italic') {
      this.alone = true;
      document.execCommand('styleWithCSS', false, false);
      document.execCommand(tool);
      this.changed();
      return;
    }
    const c = this.caret() ?? { index: this.childNodes.length - 1, at: Infinity, range: null };
    const endNode = c.range ? c.range.endContainer : null;
    const last = endNode && endNode !== this ? [...this.childNodes].indexOf(this.lineOf(endNode)) : c.index;
    const lines = [...this.childNodes].slice(c.index, Math.max(c.index, last) + 1);
    this.swap(c.index, lines.length, toolLines(tool, lines.map(mdOf)), [0, c.at]);
  }
}

if (!customElements.get('page-words')) customElements.define('page-words', PageWords);
