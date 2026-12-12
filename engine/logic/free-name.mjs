// A NAME NOT YET TAKEN in a folder: "Beach shoot.pdf", then "Beach shoot 2.pdf", "Beach shoot 3.pdf" ... so a shared
// PDF or card never writes over one kept before. taken(name) -> true when that name is already there.
export function freeName(name, taken) {
  const m = /^(.*?)(\.[a-z0-9]+)?$/i.exec(String(name ?? ''));
  const stem = m[1] || 'STKRS';
  const ending = m[2] ?? '';
  if (!taken(`${stem}${ending}`)) return `${stem}${ending}`;
  for (let n = 2; n < 1000; n += 1) if (!taken(`${stem} ${n}${ending}`)) return `${stem} ${n}${ending}`;
  return `${stem} ${Date.now()}${ending}`;
}
