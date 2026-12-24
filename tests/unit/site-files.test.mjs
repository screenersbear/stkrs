import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { filledWorker, siteFiles } from '../../engine/logic/site-files.mjs';

describe('siteFiles', () => {
  it('lists every file with the page first, and old/ apart', () => expect(siteFiles(['index.html', 'ui.js', 'old/app.js', 'data/a.js'])).toEqual({
    today: ['./', './data/a.js', './index.html', './ui.js'], old: ['./old/app.js'] }));
  it('leaves out itself, the build name and hidden files', () => expect(siteFiles(['sw.js', 'version.txt', '.nojekyll', 'a/.DS_Store', 'a.css']).today).toEqual(['./', './a.css']));
  it('is only the page for nothing', () => {
    expect(siteFiles([])).toEqual({ today: ['./'], old: [] });
    expect(siteFiles(undefined)).toEqual({ today: ['./'], old: [] });
  });
});

describe('filledWorker', () => {
  const real = readFileSync('ui/sw.js', 'utf8');
  it('puts the build and its files into the real sw.js', () => {
    const text = filledWorker(real, { build: 'abc123', paths: ['index.html', 'app.js', 'old/app.js'] });
    expect(text).toContain("const CACHE_NAME = 'stkrs-abc123'");
    expect(text).toContain('const FILES = ["./","./app.js","./index.html"]');
    expect(text).toContain('const OLD_FILES = ["./old/app.js"]');
  });
  it('gives each build a name of its own', () => expect(filledWorker(real, { build: 1, paths: [] })).not.toBe(filledWorker(real, { build: 2, paths: [] })));
  it('takes a name with $ in it as it is', () => expect(filledWorker(real, { build: 1, paths: ['$&.js'] })).toContain('"./$&.js"'));
  it('stops when a line it fills in is gone', () => {
    expect(() => filledWorker('', { build: 1, paths: [] })).toThrow(/no line/);
    expect(() => filledWorker(undefined, { build: 1, paths: [] })).toThrow(/no line/);
  });
});
