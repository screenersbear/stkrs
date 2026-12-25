// @vitest-environment node
// The engine with real files and real git, all in a temp folder: a bare repo stands in for his sync repo on GitHub,
// one clone is the Mac, another is "the phone" writing straight into the repo. Nothing touches his real folders.
import { afterAll, describe, expect, it } from 'vitest';
import { fileNameFor } from '../../ui/logic/file-names.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeFolderStore, makeMemoryStore, swapIn } from '../../engine/folder-store.mjs';
import { makeGitSync } from '../../engine/sync.mjs';
import { makeApp, checkKeyOnGitHub } from '../../engine/app.mjs';
import { makeMother } from '../../engine/io/mother.mjs';
import { makeDemo, demoScraps } from '../../engine/demo.mjs';
import { newScrap } from '../../ui/logic/ids.mjs';
import { readScrap, writeScrap } from '../../ui/logic/scrap-format.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'stkrs-test-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const sh = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
const scrap = (text, minute = 0) => newScrap(text, { date: new Date(Date.UTC(2026, 11, 2, 14, minute)), random: () => 0.3 });

function setup(name) {
  const remote = join(tmp, `${name}.git`);
  const phone = join(tmp, `${name}-phone`);
  const mac = join(tmp, `${name}-mac`);
  sh(tmp, 'init', '-q', '--bare', '-b', 'main', remote);
  sh(tmp, 'clone', '-q', remote, phone);
  writeFileSync(join(phone, 'README.md'), 'notes\n');
  sh(phone, 'add', '.');
  sh(phone, 'commit', '-q', '-m', 'first');
  sh(phone, 'push', '-q', 'origin', 'HEAD:main');
  sh(tmp, 'clone', '-q', remote, mac);
  const store = makeFolderStore(mac);
  return { remote, phone, mac, store, sync: makeGitSync({ dir: mac, store }) };
}
const phoneWrites = (phone, s) => {
  mkdirSync(join(phone, 'stkrs', 'scraps'), { recursive: true });
  writeFileSync(join(phone, 'stkrs', 'scraps', `${s.id}.md`), writeScrap(s));
  sh(phone, 'add', '.');
  sh(phone, 'commit', '-q', '-m', 'From the phone');
  sh(phone, 'push', '-q', 'origin', 'HEAD:main');
};

describe('swapIn (a file held for a moment on the PC)', () => {
  const held = (times, code = 'EBUSY') => { let n = 0; const calls = []; return { calls, rename: (a, b) => { calls.push([a, b]); n += 1; if (n <= times) throw Object.assign(new Error('held'), { code }); } }; };
  it('puts the file in place at once when nothing holds it', () => {
    const r = held(0);
    swapIn('a', 'b', r.rename);
    expect(r.calls).toEqual([['a', 'b']]);
  });
  it('tries again while Windows holds it, up to five times', () => {
    const r = held(4, 'EPERM');
    swapIn('a', 'b', r.rename);
    expect(r.calls).toHaveLength(5);
    expect(() => swapIn('a', 'b', held(5).rename)).toThrow('held');
  });
  it('fails at once for anything else', () => {
    const r = held(1, 'ENOENT');
    expect(() => swapIn('a', 'b', r.rename)).toThrow('held');
    expect(r.calls).toHaveLength(1);
  });
});

describe('the notes folder', () => {
  it('saves, lists, notices outside edits and removes', () => {
    const dir = join(tmp, 'folder');
    const store = makeFolderStore(dir);
    const a = store.save(scrap('first'));
    const v = store.version();
    expect(store.list().map((s) => s.text)).toEqual(['first']);
    expect(store.get(a.id).text).toBe('first');
    writeFileSync(join(dir, 'stkrs', 'scraps', '20261202-150000-zzzz.md'), 'dropped in by hand');
    writeFileSync(join(dir, 'stkrs', 'scraps', 'notes.txt'), 'not a scrap');
    expect(store.list()).toHaveLength(2);
    expect(store.version()).toBeGreaterThan(v);
    expect(store.remove(a.id)).toBe(true);
    expect(store.remove('bad id')).toBe(false);
    expect(store.list()).toHaveLength(1);
    expect(() => store.save({})).toThrow();
    expect(readdirSync(join(dir, 'stkrs', 'scraps')).some((n) => n.endsWith('.tmp'))).toBe(false);
  });
  it('a new note gets a name he can read, kept when its words change; older id names stay as they are', () => {
    const dir = join(tmp, 'names');
    const store = makeFolderStore(dir);
    const folder = join(dir, 'stkrs', 'scraps');
    const a = store.save(scrap('Rooftop shoot at dusk', 3));
    expect(readdirSync(folder)).toEqual([`Rooftop shoot at dusk ${a.id}.md`]);
    store.save({ ...a, text: 'Changed title entirely' });
    expect(readdirSync(folder)).toEqual([`Rooftop shoot at dusk ${a.id}.md`]);
    expect(store.get(a.id).text).toBe('Changed title entirely');
    const old = scrap('old one', 4);
    writeFileSync(join(folder, `${old.id}.md`), writeScrap(old));
    store.save({ ...store.get(old.id), text: 'old one, edited' });
    expect(readdirSync(folder).sort()).toEqual([`${old.id}.md`, `Rooftop shoot at dusk ${a.id}.md`]);
    expect(store.remove(a.id)).toBe(true);
    expect(readdirSync(folder)).toEqual([`${old.id}.md`]);
    expect(store.remove(old.id)).toBe(true);
    expect(readdirSync(folder)).toEqual([]);
  });
  it('one note in two files becomes one file, and the page rests (2026-12-24)', () => {
    const dir = mkdtempSync(join(tmp, 'twice-'));
    const store = makeFolderStore(dir);
    const old = store.save(scrap('call the lab'));
    const newer = { ...old, text: 'ring the lab', changed: new Date(Date.now() + 60_000).toISOString() };
    const folder = join(dir, 'stkrs', 'scraps');
    writeFileSync(join(folder, `ring the lab ${old.id}.md`), writeScrap(newer));
    store.rescan();
    const files = readdirSync(folder).filter((n) => n.includes(old.id));
    expect(files).toEqual([`ring the lab ${old.id}.md`]);
    expect(store.list().map((s) => s.text).join('|')).toMatch(/ring the lab/);
    expect(store.list().map((s) => s.text).join('|')).toMatch(/call the lab/); // words only the older one has
    expect(store.list()).toHaveLength(2);
    expect(store.rescan()).toBe(false);
  });
  it('the memory store does the same in memory', () => {
    const store = makeMemoryStore([scrap('a'), { id: 'bad' }]);
    expect(store.list()).toHaveLength(1);
    const b = store.save(scrap('b', 1));
    expect(store.get(b.id).text).toBe('b');
    expect(store.remove(b.id)).toBe(true);
    expect(() => store.save({ id: 'x' })).toThrow();
    expect(store.rescan()).toBe(false);
  });
});

describe('sync through git', () => {
  it('the phone\'s scrap arrives on the Mac, and the Mac\'s goes up', async () => {
    const t = setup('basic');
    const fromPhone = scrap('rooftop shoot at dusk', 1);
    phoneWrites(t.phone, fromPhone);
    const first = await t.sync.tick();
    expect(first.pulled).toBe(true);
    expect(t.store.get(fromPhone.id).text).toBe('rooftop shoot at dusk');
    const fromMac = t.store.save(scrap('reel idea', 2));
    const second = await t.sync.tick();
    expect(second.pushed).toBe(true);
    sh(t.phone, 'pull', '-q', 'origin', 'main');
    // A new note from the Mac has a name he can read: its first words, then its id.
    expect(fileNameFor(fromMac)).toBe(`reel idea ${fromMac.id}.md`);
    expect(readScrap(readFileSync(join(t.phone, 'stkrs', 'scraps', fileNameFor(fromMac)), 'utf8')).text).toBe('reel idea');
    expect(await t.sync.tick()).toEqual({ pulled: false, pushed: false });
    expect(t.sync.state().error).toBe('');
    expect(t.sync.state().lastPull).toBeTruthy();
  });
  it('the other apps\' files in the one sync repo come along but are never STKRS\'s', async () => {
    const t = setup('shared');
    mkdirSync(join(t.phone, 'the-eye'), { recursive: true });
    writeFileSync(join(t.phone, 'rounds.json'), '{}\n');
    writeFileSync(join(t.phone, 'the-eye', 'the-eye.json'), '{}\n');
    sh(t.phone, 'add', '.');
    sh(t.phone, 'commit', '-q', '-m', 'Sync from iPhone');
    sh(t.phone, 'push', '-q', 'origin', 'HEAD:main');
    expect((await t.sync.tick()).pulled).toBe(true);
    expect(t.store.list()).toEqual([]);
    writeFileSync(join(t.mac, 'rounds.json'), '{"changed":"here"}\n'); // never sent by STKRS
    expect(await t.sync.tick()).toEqual({ pulled: false, pushed: false });
  });
  it('the same scrap changed on both: newer wins, older words come back as their own scrap', async () => {
    const t = setup('clash');
    const s = scrap('one idea', 3);
    phoneWrites(t.phone, s);
    await t.sync.tick();
    t.store.save({ ...s, text: 'Mac words', changed: '2026-12-02T15:00:00.000Z' });
    phoneWrites(t.phone, { ...s, text: 'phone words', changed: '2026-12-02T16:00:00.000Z' });
    const got = await t.sync.tick();
    expect(got.pulled).toBe(true);
    expect(got.pushed).toBe(true);
    const texts = t.store.list().map((x) => x.text);
    expect(texts).toContain('phone words');
    expect(texts.some((x) => x.startsWith('Mac words'))).toBe(true);
    expect(t.sync.state().error).toBe('');
  });
  it('a broken remote is said plainly and nothing is lost', async () => {
    const t = setup('broken');
    sh(t.mac, 'remote', 'set-url', 'origin', join(tmp, 'nowhere.git'));
    t.store.save(scrap('kept here', 4));
    await t.sync.tick();
    expect(t.sync.state().error).toMatch(/wait here/);
    expect(t.store.list()).toHaveLength(1);
  });
  it('a git lock left behind is cleared, and the notes go (2026-12-24)', async () => {
    const { mac, remote, store, sync } = setup('lock');
    const lock = join(mac, '.git', 'index.lock');
    writeFileSync(lock, '');
    utimesSync(lock, new Date(Date.now() - 600_000), new Date(Date.now() - 600_000));
    store.save(scrap('waited for the lock'));
    await sync.tick();
    expect(existsSync(lock)).toBe(false);
    expect(sync.state().error).toBe('');
    expect(sh(remote, 'ls-tree', '-r', '--name-only', 'main')).toMatch(/stkrs\/scraps\/.+\.md/);
  });
  it('says so when git will not take the notes, and sends them once it does', async () => {
    const { mac, remote, store, sync } = setup('held');
    const lock = join(mac, '.git', 'index.lock');
    writeFileSync(lock, ''); // just made: another git may be working, so it is left alone
    store.save(scrap('held back'));
    await sync.tick();
    expect(existsSync(lock)).toBe(true);
    expect(sync.state().error).toMatch(/could not be packed to send yet/);
    rmSync(lock);
    await sync.tick();
    expect(sync.state().error).toBe('');
    expect(sh(remote, 'ls-tree', '-r', '--name-only', 'main')).toMatch(/stkrs\/scraps\/.+\.md/);
  });
  it('tells the app after each pull or push (so the status file stays current) and logs it', async () => {
    const t = setup('told');
    const said = [];
    let synced = 0;
    const sync = makeGitSync({ dir: t.mac, store: t.store, log: (l) => said.push(l), onSynced: () => { synced += 1; } });
    phoneWrites(t.phone, scrap('from the phone', 9));
    await sync.tick();
    expect(synced).toBe(1);
    t.store.remove(t.store.list()[0].id);
    await sync.tick();
    expect(synced).toBe(2);
    await sync.tick();
    expect(synced).toBe(2);
    expect(said.join('\n')).toMatch(/pulled/);
    expect(said.join('\n')).toMatch(/pushed: From the Mac: 1 thrown away/);
    expect(sh(t.mac, 'log', '-1', '--format=%s').trim()).toBe('From the Mac: 1 thrown away');
  });
  it('the PC names itself in what it sends (2026-12-15: his PC syncs like the Mac)', async () => {
    const t = setup('pc');
    const pc = makeGitSync({ dir: t.mac, store: t.store, place: 'the PC' });
    t.store.save(scrap('typed on the PC', 5));
    await pc.tick();
    expect(sh(t.phone, 'fetch', '-q', 'origin') ?? '').toBe('');
    expect(sh(t.mac, 'log', '-1', '--format=%s %an').trim()).toBe('From the PC: 1 scrap STKRS on the PC');
    expect(sh(t.phone, 'log', '-1', '--format=%s', 'origin/main').trim()).toBe('From the PC: 1 scrap');
  });
  it('a title on the Mac and a shelf on the phone, on one note: both, and no copy (2026-12-24)', async () => {
    const t = setup('both');
    const s = scrap('a clip of the pier', 3);
    phoneWrites(t.phone, s);
    await t.sync.tick();
    t.store.save({ ...s, title: 'The pier', changed: '2026-12-02T15:00:00.000Z' });
    phoneWrites(t.phone, { ...s, shelf: 'Writing', sortedBy: 'you', changed: '2026-12-02T16:00:00.000Z' });
    expect(await t.sync.tick()).toEqual({ pulled: true, pushed: true });
    expect(t.store.list()).toHaveLength(1);
    expect(t.store.list()[0]).toMatchObject({ title: 'The pier', shelf: 'Writing' });
  });
  it('a join cut off part way is finished first, and git\'s marks never go out in a note', async () => {
    const t = setup('halfway');
    const s = scrap('one idea', 3);
    phoneWrites(t.phone, s);
    await t.sync.tick();
    t.store.save({ ...s, text: 'Mac words', changed: '2026-12-02T15:00:00.000Z' });
    sh(t.mac, 'commit', '-qam', 'here');
    phoneWrites(t.phone, { ...s, text: 'phone words', changed: '2026-12-02T16:00:00.000Z' });
    expect(() => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'pull', '-q', '--no-rebase', 'origin', 'main'], { cwd: t.mac, stdio: 'pipe' })).toThrow();
    const store = makeFolderStore(t.mac); // the engine starts again
    await makeGitSync({ dir: t.mac, store }).tick();
    expect(sh(t.remote, 'grep', '-l', '-e', '^words', '--or', '-e', 'words$', 'main').trim().split('\n')).toHaveLength(2); // the note and its other copy
    expect(() => sh(t.remote, 'grep', '-e', '<<<<', 'main')).toThrow();
    expect(sh(t.mac, 'status', '--porcelain').trim()).toBe('');
  });
  it('the last note deleted on the phone empties the wall, and the next one is still kept', async () => {
    const t = setup('last');
    const s = scrap('the only one', 3);
    phoneWrites(t.phone, s);
    await t.sync.tick();
    sh(t.phone, 'rm', '-q', '-r', 'stkrs');
    sh(t.phone, 'commit', '-q', '-m', 'gone');
    sh(t.phone, 'push', '-q', 'origin', 'HEAD:main');
    await t.sync.tick();
    expect(t.sync.state().error).toBe('');
    expect(t.store.list()).toEqual([]);
    t.store.save(scrap('a new one', 4));
    expect((await t.sync.tick()).pushed).toBe(true);
  });
  it('loops, pokes and stops', async () => {
    const t = setup('loop');
    t.sync.loop();
    t.sync.poke();
    t.sync.stop();
    expect(t.sync.state().error).toBe('');
  });
});

describe('the engine\'s answers (demo parts)', () => {
  const demo = makeDemo();
  const app = makeApp({ ...demo, demo: true, now: () => new Date('2026-12-02T15:00:00Z') });
  const r = app.routes;
  it('hello, scraps, version, status', async () => {
    expect(await r['GET /api/hello']()).toMatchObject({ ok: true, app: 'stkrs', mode: 'demo', machine: 'mac', syncs: false, mother: true });
    expect((await makeApp({ ...makeDemo(), demo: true, machine: 'pc' }).routes['GET /api/hello']()).machine).toBe('pc');
    expect((await r['GET /api/scraps']()).scraps.length).toBe(demoScraps().length);
    expect((await r['GET /api/version']()).sync).toBe(null);
    expect(await r['GET /api/status']()).toMatchObject({ ok: true, app: 'stkrs' });
  });
  it('saves and tells Mother what it became', async () => {
    const s = scrap('chef portraits', 5);
    expect((await r['POST /api/save']({ scrap: s })).ok).toBe(true);
    await r['POST /api/save']({ scrap: { ...s, became: ['shoot'] } });
    expect(demo.told.at(-1).text).toMatch(/became a shoot/);
    // A save from a note left open while a newer version synced in: his save stands, the newer one is the other copy.
    const open = { ...newScrap('open', { date: new Date('2026-12-02T10:00:00Z') }) };
    await r['POST /api/save']({ scrap: open });
    await r['POST /api/save']({ scrap: { ...open, text: 'from the phone', changed: '2026-12-02T11:00:00.000Z' } });
    const late = await r['POST /api/save']({ scrap: { ...open, text: 'typed here', changed: '2026-12-02T12:00:00.000Z' }, from: open.changed });
    expect(late).toMatchObject({ ok: true, scrap: { id: open.id, text: 'typed here' } });
    expect(late.version).toBe(undefined); // the page looks again, so the other copy shows
    const all = (await r['GET /api/scraps']()).scraps.map((one) => one.text);
    expect(all).toContain('typed here');
    expect(all.filter((one) => one.startsWith('from the phone'))).toHaveLength(1);
    expect((await r['POST /api/save']({ scrap: { id: 'bad' } })).code).toBe(400);
    expect((await r['POST /api/remove']({ id: s.id })).ok).toBe(true);
  });
  it('opens with the stand-in and checks keys', async () => {
    expect(await r['POST /api/open']({ what: 'new-key' })).toEqual({ ok: true });
    expect(demo.opened).toContain('new-key');
    expect(await r['POST /api/pair']({ key: 'nope' })).toMatchObject({ ok: false });
    const key = `github_pat_${'a'.repeat(60)}`;
    expect((await r['POST /api/pair']({ key })).link).toMatch(/#pair=/);
    expect(await r['POST /api/pair']({ key: `github_pat_bad${'a'.repeat(60)}` })).toMatchObject({ ok: false, error: 'GitHub turned that key down.' });
    expect(await r['POST /api/look']()).toMatchObject({ ok: true });
  });
});

describe('the real key check, with a stand-in GitHub', () => {
  const answer = (status, body = {}) => async () => ({ status, ok: status < 300, json: async () => body });
  it('says what is wrong in plain words', async () => {
    expect(await checkKeyOnGitHub('k', 'a/b', answer(401))).toMatchObject({ ok: false, why: expect.stringMatching(/turned/) });
    expect(await checkKeyOnGitHub('k', 'a/b', answer(404))).toMatchObject({ ok: false, why: expect.stringMatching(/Only select/) });
    expect(await checkKeyOnGitHub('k', 'a/b', answer(200, { private: false }))).toMatchObject({ ok: false, why: expect.stringMatching(/not private/) });
    expect(await checkKeyOnGitHub('k', 'a/b', answer(200, { private: true, permissions: { push: false } }))).toMatchObject({ ok: false, why: expect.stringMatching(/read but not write/) });
    expect(await checkKeyOnGitHub('k', 'a/b', answer(200, { private: true, permissions: { push: true } }))).toEqual({ ok: true });
    expect(await checkKeyOnGitHub('k', 'a/b', async () => { throw new Error('offline'); })).toMatchObject({ ok: false, why: expect.stringMatching(/online/) });
  });
});

describe('Mother\'s connected folder and the status file', () => {
  it('writes only when Mother is on this Mac', () => {
    const none = makeMother({ connected: join(tmp, 'no-mother'), own: join(tmp, 'own1') });
    expect(none.introduce()).toBe(false);
    expect(none.tell([{ a: 1 }])).toBe(0);
    none.writeStatus({ app: 'stkrs' });
    expect(JSON.parse(readFileSync(join(tmp, 'own1', 'status.json'), 'utf8')).app).toBe('stkrs');
    const dir = join(tmp, 'mother-connected');
    execFileSync('mkdir', ['-p', dir]);
    const m = makeMother({ connected: dir, own: join(tmp, 'own2') });
    expect(m.introduce()).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, 'stkrs', 'app.json'), 'utf8')).id).toBe('stkrs');
    expect(m.tell([])).toBe(0);
    expect(m.tell([{ v: 1 }, { v: 1 }])).toBe(2);
    expect(readFileSync(join(dir, 'stkrs', 'notes.jsonl'), 'utf8').trim().split('\n')).toHaveLength(2);
    expect(existsSync(join(tmp, 'own2'))).toBe(false);
  });
});

describe('photos and files on a note', () => {
  const NAME = '20261206-191000-abcd-1-beach.jpg';
  it('the notes folder keeps a file in stkrs/files and reads it back; nothing else gets in', () => {
    const dir = join(tmp, 'files-folder');
    const store = makeFolderStore(dir);
    expect(store.readFileBytes(NAME)).toBe(null);
    expect(store.putFile(NAME, Buffer.from('jpeg bytes'))).toBe(NAME);
    expect(readFileSync(join(dir, 'stkrs', 'files', NAME), 'utf8')).toBe('jpeg bytes');
    expect(store.readFileBytes(NAME).toString()).toBe('jpeg bytes');
    expect(readdirSync(join(dir, 'stkrs', 'files'))).toEqual([NAME]); // no .tmp left behind
    expect(() => store.putFile('../../escape.txt', Buffer.from('x'))).toThrow();
    expect(store.readFileBytes('../scraps/x.md')).toBe(null);
  });
  it('the demo keeps files in memory, and turns down a bad name', () => {
    const store = makeMemoryStore();
    expect(store.readFileBytes(NAME)).toBe(null);
    store.putFile(NAME, Buffer.from('x'));
    expect(store.readFileBytes(NAME).toString()).toBe('x');
    expect(() => store.putFile('nope', Buffer.from('x'))).toThrow();
  });
  it('the engine takes a file as base64 and gives its bytes back', async () => {
    const app = makeApp({ ...makeDemo(), demo: true });
    const r = app.routes;
    const data = Buffer.from('a small photo').toString('base64');
    expect(await r['POST /api/file']({ name: NAME, data })).toEqual({ ok: true, name: NAME });
    expect(await r['GET /api/file']({ name: NAME })).toEqual({ raw: Buffer.from('a small photo'), type: 'image/jpeg' });
    expect((await r['GET /api/file']({ name: '20261206-191000-abcd-9-none.pdf' })).code).toBe(404);
    expect((await r['GET /api/file']({ name: '../x' })).code).toBe(404);
    expect((await r['POST /api/file']({ name: 'x.jpg', data })).code).toBe(400);
    expect((await r['POST /api/file']({ name: NAME, data: '' })).code).toBe(400);
    expect((await r['POST /api/file']({ name: NAME })).code).toBe(400);
    const big = Buffer.alloc(20 * 1024 * 1024 + 1).toString('base64');
    expect((await r['POST /api/file']({ name: NAME, data: big })).code).toBe(400);
  });
  it('sync sends a note\'s file up with it, and brings the phone\'s files down', async () => {
    const t = setup('files');
    const s = { ...scrap('beach day', 3), files: [NAME] };
    t.store.save(s);
    t.store.putFile(NAME, Buffer.from('jpeg'));
    expect((await t.sync.tick()).pushed).toBe(true);
    sh(t.phone, 'pull', '-q', 'origin', 'main');
    expect(readFileSync(join(t.phone, 'stkrs', 'files', NAME), 'utf8')).toBe('jpeg');
    expect(sh(t.phone, 'log', '-1', '--format=%s').trim()).toBe('From the Mac: 1 scrap, 1 file');
    const other = '20261206-191500-wxyz-1-call-sheet.pdf';
    writeFileSync(join(t.phone, 'stkrs', 'files', other), 'pdf');
    sh(t.phone, 'add', '.');
    sh(t.phone, 'commit', '-q', '-m', 'From the phone');
    sh(t.phone, 'push', '-q', 'origin', 'HEAD:main');
    expect((await t.sync.tick()).pulled).toBe(true);
    expect(t.store.readFileBytes(other).toString()).toBe('pdf');
    // A file alone (no note changed) still goes up.
    t.store.putFile('20261206-192000-abcd-2-more.jpg', Buffer.from('more'));
    expect((await t.sync.tick()).pushed).toBe(true);
    expect(sh(t.mac, 'log', '-1', '--format=%s').trim()).toBe('From the Mac: 1 file');
  });
});
