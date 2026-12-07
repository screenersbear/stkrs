// Whether a file the engine serves is sent gzipped: only words (page, scripts, styles, pictures drawn in lines, data)
// and only to a browser that says it takes gzip. Photos are already as small as they get. Pure: engine/server.mjs zips.
const WORDS = /^(text\/|image\/svg\+xml|application\/json)/;

export function shouldSqueeze(acceptEncoding, type) {
  if (!WORDS.test(String(type ?? ''))) return false;
  return String(acceptEncoding ?? '').split(',').some((part) => {
    const [name, q] = part.trim().toLowerCase().split(';');
    return name.trim() === 'gzip' && !/^\s*q\s*=\s*0(\.0*)?\s*$/.test(q ?? '');
  });
}
