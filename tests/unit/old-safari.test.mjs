// OLDER IPADS (Starky, 2026-12-09: "I have an old ipad mini ... anything in the code that would restrict it?"). The
// phone site has no build step: Safari reads ui/ as written. An iPad mini 4 stops at iOS 15, so nothing in ui/ may need
// a newer Safari. One regex Safari 15 cannot read stops the whole app from loading, so these are checked in the files.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const files = walk('ui');
const code = files.filter((f) => /\.m?js$/.test(f)).map((f) => [f, readFileSync(f, 'utf8')]);
const styles = files.filter((f) => f.endsWith('.css')).map((f) => [f, readFileSync(f, 'utf8')]);
const hits = (list, pattern) => list.flatMap(([f, text]) => text.split('\n').map((line, i) => [f, i + 1, line]))
  .filter(([, , line]) => pattern.test(line)).map(([f, n]) => `${f}:${n}`);

describe('the page runs on Safari 15 (iPad mini 4)', () => {
  it('has the code and the styles to check', () => {
    expect(code.length).toBeGreaterThan(20);
    expect(styles.length).toBeGreaterThan(5);
  });
  it('uses no regex lookbehind (Safari 16.4; the whole app fails to load without it)', () => {
    expect(hits(code, /\(\?<[=!]/)).toEqual([]);
  });
  it('uses no Array .at() or Object.hasOwn (Safari 15.4)', () => {
    expect(hits(code, /\.at\(-?\d|Object\.hasOwn\(/)).toEqual([]);
  });
  it('gives every color-mix and dvh a plain value first in the same rule (Safari 16.2 and 15.4)', () => {
    const bare = styles.flatMap(([f, text]) => [...text.matchAll(/([a-z-]+)\s*:\s*[^;{}]*(color-mix|\d+dvh)[^;{}]*;/g)]
      .filter((m) => {
        const rule = text.slice(text.lastIndexOf('{', m.index), m.index);
        return !new RegExp(`(^|[;{\\s])${m[1]}\\s*:(?![^;]*(color-mix|dvh))`).test(rule);
      }).map((m) => `${f}: ${m[1]}`));
    expect(bare).toEqual([]);
  });
});
