// A Blob as base64 (what GitHub and the engine take for a photo or a file), read by the browser itself.
export function blobToBase64(blob) {
  return new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => fail(reader.error ?? new Error('Could not read that file.'));
    reader.readAsDataURL(blob);
  });
}
