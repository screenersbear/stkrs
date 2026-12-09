// Loaded first in the copy for older Safari (old/, iOS 12): the few things the app uses that Safari 12 lacks.
// Today's browsers never load this file.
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
