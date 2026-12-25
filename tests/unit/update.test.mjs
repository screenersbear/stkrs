// @vitest-environment node
// THE MAC APP UPDATES ITSELF (Starky, 2026-12-17: "update itself."). The rules, the look at GitHub and the updater, with
// real git in a temp folder: a repo there stands in for GitHub, and its Setup.command for the real one.
import { afterAll, describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changesApp, LOOK_EVERY_MS, mayGoAlone, REPO_URL, SILENT_MS, SKIP_MS, skipped, updateFiles, updateWords, WAIT_NOTE_MS, waitNote } from '../../engine/logic/update.mjs';
import { FRESH_MS, halfDone, mayRestart, OPEN_MS, REST_MS, waitWhy } from '../../ui/logic/quiet.mjs';
import { makeUpdater } from '../../engine/update.mjs';
import { makeApp } from '../../engine/app.mjs';

const MIN = 60_000;

describe('when STKRS may restart', () => {
  it('waits two minutes after his last touch, half an hour with something open', () => {
    expect([REST_MS, OPEN_MS]).toEqual([2 * MIN, 30 * MIN]);
    expect(mayRestart({ touchedMs: REST_MS - 1 })).toBe(false);
    expect(mayRestart({ touchedMs: REST_MS })).toBe(true);
    expect(mayRestart({ touchedMs: REST_MS, open: true })).toBe(false);
    expect(mayRestart({ touchedMs: OPEN_MS - 1, open: true })).toBe(false);
    expect(mayRestart({ touchedMs: OPEN_MS, open: true })).toBe(true);
  });
  it('never with a popup waiting or photos not kept yet, however long', () => {
    expect(mayRestart({ touchedMs: 1e12, asking: true })).toBe(false);
    expect(mayRestart({ touchedMs: 1e12, files: 1 })).toBe(false);
    expect(halfDone()).toBe(false);
    expect(halfDone({ asking: true })).toBe(true);
    expect(halfDone({ files: 2 })).toBe(true);
    expect(halfDone({ files: 0 })).toBe(false);
  });
  it('stays put when it does not know', () => {
    expect(mayRestart()).toBe(false);
    expect(mayRestart({ touchedMs: NaN })).toBe(false);
  });
  // Dec 23: STKRS had been closed; opened again, the fix waited until he was busy in it.
  it('goes in at once when STKRS has just opened and he has not pressed anything yet', () => {
    expect(FRESH_MS).toBe(90_000);
    expect(mayRestart({ touchedMs: 0, fresh: true })).toBe(true);
    expect(mayRestart({ touchedMs: 0, fresh: true, open: true })).toBe(false);
    expect(mayRestart({ touchedMs: 1e12, fresh: true, asking: true })).toBe(false);
    expect(mayRestart({ touchedMs: 0, fresh: true, files: 1 })).toBe(false);
  });
  it('says why it waits', () => {
    expect(waitWhy({ touchedMs: 0, asking: true, files: 1, open: true })).toBe('a popup is open');
    expect(waitWhy({ touchedMs: 0, files: 1, open: true })).toBe('photos are not kept yet');
    expect(waitWhy({ touchedMs: OPEN_MS - 1, open: true })).toBe('a note or the jot box is open');
    expect(waitWhy({ touchedMs: OPEN_MS, open: true })).toBe('');
    expect(waitWhy({ touchedMs: REST_MS - 1 })).toBe('in use');
    expect(waitWhy({ touchedMs: REST_MS })).toBe('');
    expect(waitWhy()).toBe('in use');
  });
});

describe('the update rules', () => {
  it('keeps its files in the support folder, the code apart from ~/Developer', () => {
    const at = updateFiles('/s');
    expect(at).toEqual({ source: '/s/source', version: '/s/version.txt', running: '/s/running.txt', skip: '/s/skip.txt', updater: '/s/app/bin/stkrs-updater.mjs', log: '/s/logs/update.log', lock: '/s/updating.txt' });
    expect(updateFiles(undefined).skip).toBe('skip.txt');
    expect(REPO_URL).toBe('https://github.com/screenersbear/stkrs.git');
    expect([LOOK_EVERY_MS, SILENT_MS, SKIP_MS]).toEqual([5 * MIN, 30 * MIN, 24 * 60 * MIN]);
  });
  it('knows a change to the app from notes and tests', () => {
    for (const name of ['bin/a.mjs', 'engine/app.mjs', 'mac/main.swift', 'scripts/sign-app.sh', 'ui/app.js', 'Setup.command', 'package.json', 'README.md\nui/index.html']) expect(changesApp(name), name).toBe(true);
    for (const name of ['', null, 'README.md', 'docs/ui/x.md', 'tests/unit/ui/a.mjs', 'package.json.md', 'old/Setup.command', 'windows/start.ps1\nhub.json\n']) expect(changesApp(name), String(name)).toBe(false);
  });
  it('leaves a version that did not start alone for a day', () => {
    expect(skipped(' abc\n', 0)).toBe('abc');
    expect(skipped('abc', SKIP_MS)).toBe('');
    expect(skipped(null, 5)).toBe('');
    expect(skipped('abc', Infinity)).toBe('');
  });
  it('goes without the page only when it is long silent and nothing was half written', () => {
    expect(mayGoAlone({ ready: 'a', silentMs: SILENT_MS, half: false })).toBe(true);
    expect(mayGoAlone({ ready: 'a', silentMs: SILENT_MS - 1, half: false })).toBe(false);
    expect(mayGoAlone({ ready: 'a', silentMs: SILENT_MS, half: true })).toBe(false);
    expect(mayGoAlone({ ready: '', silentMs: SILENT_MS, half: false })).toBe(false);
  });
  // Dec 23: a fix waited all night and nothing said why.
  it('says once an hour why a version still waits', () => {
    const base = { ready: 'abcdef0123', waitedMs: WAIT_NOTE_MS, sinceNoteMs: WAIT_NOTE_MS, silentMs: 0, why: 'a popup is open' };
    expect(WAIT_NOTE_MS).toBe(60 * MIN);
    expect(waitNote(base)).toBe('update: abcdef0 has waited 1 h: a popup is open');
    expect(waitNote({ ...base, waitedMs: 3 * WAIT_NOTE_MS - 1 })).toMatch(/waited 2 h/);
    expect(waitNote({ ...base, why: '' })).toMatch(/: the page has not said it may$/);
    expect(waitNote({ ...base, silentMs: SILENT_MS })).toMatch(/: the page has said nothing for 30 min$/);
    expect(waitNote({ ...base, silentMs: SILENT_MS + MIN - 1, half: true })).toMatch(/nothing for 30 min and something in it was half written$/);
    expect(waitNote({ ...base, silentMs: SILENT_MS - 1 })).toMatch(/a popup is open$/);
    expect(waitNote({ ...base, waitedMs: WAIT_NOTE_MS - 1 })).toBe('');
    expect(waitNote({ ...base, sinceNoteMs: WAIT_NOTE_MS - 1 })).toBe('');
    expect(waitNote({ ...base, ready: '' })).toBe('');
    expect(waitNote()).toBe('');
  });
  it('says what there is to say, and nothing otherwise', () => {
    expect(updateWords()).toBe('');
    expect(updateWords({ ready: 'a', skip: 'b' })).toMatch(/^Update ready/);
    expect(updateWords({ skip: 'b' })).toMatch(/put back$/);
  });
});

const tmp = mkdtempSync(join(tmpdir(), 'stkrs-update-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const sh = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } }).trim();

// GitHub's stand-in. Its Setup puts the version in place and, as the engine does, says it is running.
const SETUP = 'echo "update=$STKRS_UPDATE"\ngit rev-parse HEAD > "$STKRS_HOME/version.txt"\ncp "$STKRS_HOME/version.txt" "$STKRS_HOME/running.txt"\n';
function world(name) {
  const hub = join(tmp, `${name}-hub`);
  const support = join(tmp, `${name}-support`);
  mkdirSync(join(hub, 'ui'), { recursive: true });
  mkdirSync(support);
  sh(hub, 'init', '-q', '-b', 'main');
  sh(hub, 'config', 'uploadpack.allowAnySHA1InWant', 'true'); // as GitHub does
  const merge = (files) => {
    for (const [file, text] of Object.entries(files)) writeFileSync(join(hub, file), text);
    if (files['Setup.command']) chmodSync(join(hub, 'Setup.command'), 0o755); // before the commit, or the next one changes it
    sh(hub, 'add', '.');
    sh(hub, 'commit', '-q', '-m', 'merged');
    return sh(hub, 'rev-parse', 'HEAD');
  };
  const first = merge({ 'Setup.command': SETUP, 'ui/a.js': '1', 'README.md': 'one' });
  const files = updateFiles(support);
  writeFileSync(files.version, `${first}\n`);
  writeFileSync(files.running, `${first}\n`);
  const clock = { t: Date.now() };
  const puts = [];
  const said = [];
  const updater = makeUpdater({ support, url: `file://${hub}`, put: (sha) => puts.push(sha), log: (line) => said.push(line), now: () => clock.t });
  const install = (sha) => spawnSync(process.execPath, ['bin/stkrs-updater.mjs', sha], { encoding: 'utf8', env: { ...process.env, STKRS_HOME: support, STKRS_WAIT_MS: '1500' } });
  const has = (file) => readFileSync(file, 'utf8').trim();
  return { hub, support, files, first, merge, clock, puts, said, updater, install, has };
}

describe('looking at GitHub', () => {
  it('has nothing ready when it is up to date', async () => {
    const w = world('same');
    await w.updater.look();
    expect(w.updater.heard()).toBe('');
    expect(w.updater.go()).toBe(false);
    expect(w.puts).toEqual([]);
  });
  it('keeps a merged change ready for as long as he is busy (the one App Hub lost), and puts in the newest', async () => {
    const w = world('wait');
    await w.updater.look();
    const second = w.merge({ 'ui/a.js': '2' });
    await w.updater.look();
    await w.updater.look();
    await w.updater.look();
    expect(w.updater.heard()).toBe(second);
    expect(w.updater.words()).toMatch(/^Update ready/);
    const third = w.merge({ 'ui/a.js': '3' });
    await w.updater.look();
    expect(w.updater.go()).toBe(true);
    expect(w.puts).toEqual([third]);
    // Once only: the app is about to restart.
    expect(w.updater.go()).toBe(false);
    expect(w.updater.heard()).toBe('');
    // It did not restart after all: ready again.
    w.clock.t += 16 * MIN;
    expect(w.updater.heard()).toBe(third);
    expect(w.updater.go()).toBe(true);
  });
  it('installs nothing for notes and tests alone, and takes in the next real change', async () => {
    const w = world('notes');
    await w.updater.look();
    const notes = w.merge({ 'README.md': 'two' });
    await w.updater.look();
    expect(w.updater.heard()).toBe('');
    expect(w.has(w.files.version)).toBe(notes);
    const real = w.merge({ 'ui/a.js': '2' });
    await w.updater.look();
    expect(w.updater.heard()).toBe(real);
  });
  it('goes by itself when the page has long been silent, but not over something half written', async () => {
    const w = world('silent');
    w.merge({ 'ui/a.js': '2' });
    await w.updater.look();
    w.updater.heard(true);
    w.clock.t += SILENT_MS;
    expect(w.updater.alone()).toBe(false);
    w.updater.heard(false);
    expect(w.updater.alone()).toBe(false);
    w.clock.t += SILENT_MS;
    expect(w.updater.alone()).toBe(true);
    expect(w.puts).toHaveLength(1);
  });
  it('notes in the log once an hour why it still waits, with the page\'s own reason', async () => {
    const w = world('why');
    const ready = w.merge({ 'ui/a.js': '2' });
    await w.updater.look();
    w.updater.heard(true, 'a popup is open');
    expect(w.updater.alone()).toBe(false);
    w.clock.t += WAIT_NOTE_MS;
    w.updater.heard(true, 'a popup is open');
    expect(w.updater.alone()).toBe(false);
    w.clock.t += MIN;
    w.updater.heard(false, 'x'.repeat(200));
    expect(w.updater.alone()).toBe(false);
    expect(w.said.filter((line) => /has waited/.test(line))).toEqual([`update: ${ready.slice(0, 7)} has waited 1 h: a popup is open`]);
    w.clock.t += WAIT_NOTE_MS;
    w.updater.heard(false, 'x'.repeat(200));
    w.updater.alone();
    expect(w.said.at(-1)).toBe(`update: ${ready.slice(0, 7)} has waited 2 h: ${'x'.repeat(80)}`);
    await w.updater.look(); // the same version again: the wait is not counted again from now
    w.clock.t += WAIT_NOTE_MS;
    w.updater.heard();
    w.updater.alone();
    expect(w.said.at(-1)).toMatch(/has waited 3 h: the page has not said it may$/);
  });
  it('waits for the next look when GitHub does not answer, and does nothing where Setup never ran', async () => {
    const w = world('off');
    rmSync(w.hub, { recursive: true });
    await w.updater.look();
    expect(w.said.at(-1)).toMatch(/no copy of the code yet/);
    rmSync(w.files.version);
    await w.updater.look();
    expect(existsSync(w.files.source)).toBe(false);
  });
});

describe('putting it in place', () => {
  it('installs the new version and is done', async () => {
    const w = world('good');
    await w.updater.look();
    const next = w.merge({ 'ui/a.js': '2' });
    await w.updater.look();
    expect(w.install(next).status).toBe(0);
    expect(w.has(w.files.version)).toBe(next);
    expect(w.has(w.files.log)).toContain('update=1');
    expect(existsSync(w.files.skip)).toBe(false);
    await w.updater.look();
    expect(w.updater.heard()).toBe('');
  });
  it('puts the one before back when the new one does not come up, says so, and tries again a day later', async () => {
    const w = world('bad');
    await w.updater.look();
    const bad = w.merge({ 'Setup.command': 'git rev-parse HEAD > "$STKRS_HOME/version.txt"\n' }); // in place, but never running
    await w.updater.look();
    expect(w.install(bad).status).toBe(1);
    expect([w.has(w.files.version), w.has(w.files.running), w.has(w.files.skip)]).toEqual([w.first, w.first, bad]);
    await w.updater.look();
    expect(w.updater.heard()).toBe('');
    expect(w.updater.words()).toMatch(/put back$/);
    const old = new Date(Date.now() - SKIP_MS - MIN);
    utimesSync(w.files.skip, old, old);
    await w.updater.look();
    expect(w.updater.heard()).toBe(bad);
    const fixed = w.merge({ 'Setup.command': SETUP, 'ui/a.js': '2' });
    await w.updater.look();
    expect(w.updater.heard()).toBe(fixed);
  }, 20_000);
  it('leaves everything alone when the new one does not build', async () => {
    const w = world('broken');
    await w.updater.look();
    const bad = w.merge({ 'Setup.command': 'echo no swiftc >&2\nexit 1\n' });
    await w.updater.look();
    expect(w.install(bad).status).toBe(1);
    expect(w.has(w.files.version)).toBe(w.first);
    expect(w.has(w.files.log)).toMatch(/no swiftc[\s\S]*nothing was changed/);
  });
  it('works one at a time', () => {
    const w = world('busy');
    writeFileSync(w.files.lock, `${process.pid}\n`); // this test runner stands in for an updater at work
    expect(w.install('a'.repeat(40)).status).toBe(0);
    expect(w.has(w.files.log)).toMatch(/another update is still at work/);
    expect(w.has(w.files.version)).toBe(w.first);
    writeFileSync(w.files.lock, '999999999\n'); // one that is gone does not count
    expect(w.install('b'.repeat(40)).status).toBe(1);
    expect(w.has(w.files.log)).toMatch(/updating from/);
    expect(existsSync(w.files.lock)).toBe(false);
  });
  // macOS' pgrep and pkill skip their own parents, and the app is one when STKRS runs Setup itself: without -a the
  // update swapped the files under a running app, which never restarted (2026-12-17).
  it('Setup finds and stops the app it runs under', () => {
    const lines = readFileSync('Setup.command', 'utf8').split('\n').filter((line) => /\bp(grep|kill) /.test(line) && !line.trim().startsWith('#'));
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) for (const call of line.match(/\bp(?:grep|kill) [^;|&]*/g)) expect(call, call).toMatch(/^p(grep|kill) -a /);
  });
  it('takes only a version', () => {
    const w = world('odd');
    expect(w.install('main; rm').status).toBe(1);
    expect(w.has(w.files.version)).toBe(w.first);
  });
});

describe('what the engine answers', () => {
  const store = { version: () => 1, list: () => [] };
  it('tells the page a version is ready, and goes when the page says so', () => {
    const heard = [];
    const updater = { heard: (half, why) => { heard.push([half, why]); return 'abc'; }, words: () => 'Update ready', go: () => true };
    const { routes } = makeApp({ store, updater });
    expect(routes['GET /api/version']({ half: '1', why: 'a popup is open' }).update).toBe('abc');
    expect(routes['GET /api/version']({}).update).toBe('abc');
    expect(heard).toEqual([[true, 'a popup is open'], [false, undefined]]);
    expect(routes['GET /api/status']().update).toBe('Update ready');
    expect(routes['POST /api/update']()).toEqual({ ok: true });
  });
  it('has nothing to say on the PC, the demo and a browser', () => {
    const { routes } = makeApp({ store });
    expect(routes['GET /api/version']().update).toBe('');
    expect(routes['GET /api/status']().update).toBe('');
    expect(routes['POST /api/update']()).toEqual({ ok: false });
  });
});
