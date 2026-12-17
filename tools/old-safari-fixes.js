// Loaded first in the copy for older Safari (old/, iOS 12): the few things the app uses that Safari 12 lacks.
// Today's browsers never load this file.
import { boxHas } from '../engine/logic/old-has.mjs';
if (!Element.prototype.replaceChildren) {
  Element.prototype.replaceChildren = function replaceChildren() {
    while (this.lastChild) this.removeChild(this.lastChild);
    for (let i = 0; i < arguments.length; i += 1) this.append(arguments[i]);
  };
}
const readBlob = (blob, how) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader[how](blob);
});
if (window.Blob && !Blob.prototype.arrayBuffer) Blob.prototype.arrayBuffer = function arrayBuffer() { return readBlob(this, 'readAsArrayBuffer'); };
if (window.Blob && !Blob.prototype.text) Blob.prototype.text = function text() { return readBlob(this, 'readAsText'); };

// :has() (Safari 15.4). The copy's styles name a class in its place (engine/logic/old-has.mjs); this puts each class on
// the boxes that hold what the :has() asked for, again whenever the page changes, at most once a frame. Typing inside
// a note changes the page at every letter but never what a :has() asks about, so those changes are let go.
const hasRules = window.stkrsHas || [];
if (hasRules.length) {
  let queued = false;
  const mark = () => {
    queued = false;
    for (const rule of hasRules) {
      const boxes = document.querySelectorAll(rule.subject);
      for (let i = 0; i < boxes.length; i += 1) {
        const on = boxHas(boxes[i], rule);
        if (boxes[i].classList.contains(rule.cls) !== on) boxes[i].classList.toggle(rule.cls, on);
      }
    }
  };
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(mark);
  };
  const typing = (change) => {
    const box = change.target.nodeType === 1 ? change.target : change.target.parentElement;
    return !!(box && box.closest('[contenteditable], textarea'));
  };
  new MutationObserver((changes) => { if (!changes.every(typing)) later(); })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-pressed'] });
  later();
}
