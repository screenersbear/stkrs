// Photos and files picked for a note (ui/logic/attachments.mjs says how they are named and kept). A photo is drawn
// smaller as a JPEG first; anything else goes as it is. The store keeps the bytes: the engine on the Mac, the phone's
// own storage on the phone, and either way they sync to the private repo with the notes.
import { checkFile, fitSize, storedName, withFile } from '../logic/attachments.mjs';

async function shrink(file) {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { width, height } = fitSize(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(img, 0, 0, width, height);
  img.close?.();
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('No picture.'))), 'image/jpeg', 0.85));
}

// { blob, asJpeg }: a photo made smaller, or the file as it is (also when the browser can't draw that photo).
async function prepare(file) {
  if (/^image\//.test(file.type) && !/gif|svg/.test(file.type)) {
    try { return { blob: await shrink(file), asJpeg: true }; } catch { /* kept as it is */ }
  }
  return { blob: file, asJpeg: false };
}

// The note with the picked files added. say(why) tells him about any file left out (empty, too big, too many).
export async function attachTo(scrap, files, store, now, say) {
  let next = scrap;
  for (const file of files ?? []) {
    try {
      const { blob, asJpeg } = await prepare(file);
      const ok = checkFile({ size: blob.size, name: file.name }, next);
      if (!ok.ok) { say(ok.why); continue; }
      const name = storedName(next, file.name, { asJpeg });
      await store.putFile(name, blob);
      next = withFile(next, name, now);
    } catch (error) {
      say(error.message);
    }
  }
  return next;
}

// Puts each photo and file in place: an img gets its picture, a link its address.
export async function showFiles(root, store) {
  if (!store?.fileUrl) return;
  for (const el of root.querySelectorAll('img[data-file]:not([data-shown]), a[data-file]:not([data-shown])')) {
    el.dataset.shown = '1';
    const url = await store.fileUrl(el.dataset.file);
    if (!url) continue;
    if (el.tagName === 'IMG') el.src = url;
    else el.href = url;
  }
}
