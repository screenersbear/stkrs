// FINDING A SCRAP AGAIN: every word he types must be somewhere in its words, its shelf or what it became. Accents and
// capitals don't matter.

const fold = (text) => String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const wordsOf = (query) => fold(query).split(/\s+/).filter(Boolean);

export function matches(scrap, query) {
  const words = wordsOf(query);
  if (!words.length) return true;
  const hay = fold(`${scrap.text} ${scrap.shelf} ${scrap.became.join(' ')} ${scrap.becameNote} ${scrap.filedNote ?? ''}`);
  return words.every((w) => hay.includes(w));
}

export const findIn = (scraps, query) => (scraps ?? []).filter((s) => matches(s, query));
