// THE PHONE SITE'S OWN COPY (ui/sw.js): which files it stores when it goes in, and under which name, so a new build has
// all of itself on the phone before the last one's copy goes. tools/build-site.mjs writes them into the built sw.js.

// paths: every file of the site, from its top, with /. Gives { today, old }: old/ apart, for browsers that need it.
export function siteFiles(paths) {
  const all = [...(paths ?? [])].filter((p) => !/(^|\/)\./.test(p) && p !== 'sw.js' && p !== 'version.txt').sort();
  return { today: ['./', ...all.filter((p) => !p.startsWith('old/')).map((p) => `./${p}`)], old: all.filter((p) => p.startsWith('old/')).map((p) => `./${p}`) };
}

// ui/sw.js as text -> the built one. Fails when a line it fills in is not there, so a build never goes out without it.
export function filledWorker(text, { build, paths }) {
  const { today, old } = siteFiles(paths);
  return [["const CACHE_NAME = '[^']*'", `const CACHE_NAME = 'stkrs-${build}'`], ['const FILES = \\[[^\\]]*\\]', `const FILES = ${JSON.stringify(today)}`],
    ['const OLD_FILES = \\[[^\\]]*\\]', `const OLD_FILES = ${JSON.stringify(old)}`]].reduce((now, [line, next]) => {
    if (!new RegExp(line).test(now)) throw new Error(`sw.js has no line for ${next.slice(0, 20)}`);
    return now.replace(new RegExp(line), () => next);
  }, String(text));
}
