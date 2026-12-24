// The phone's sync while he keeps writing (2026-12-24: what was saved during a send never left the phone). GitHub and
// the phone's storage are stand-ins kept in memory; each test does something in the middle of a call to GitHub.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const kept = vi.hoisted(() => ({ scraps: new Map(), meta: new Map() }));
vi.mock('../../ui/data/idb.js', () => {
  const copy = (v) => (v === undefined ? undefined : structuredClone(v));
  const pause = () => new Promise((done) => setTimeout(done, 0));
  const change = (map) => async (key, fn) => { await pause(); const next = fn(copy(map.get(key))); if (next !== undefined) map.set(key, copy(next)); };
  return {
    allScraps: async () => [...kept.scraps.values()].map(copy),
    getScrap: async (id) => { await pause(); return copy(kept.scraps.get(id)); },
    putScrap: async (s) => { await pause(); kept.scraps.set(s.id, copy(s)); },
    dropScrap: async (id) => { await pause(); kept.scraps.delete(id); },
    getMeta: async (key, fallback) => { await pause(); return copy(kept.meta.get(key)) ?? fallback; },
    setMeta: async (key, value) => { await pause(); kept.meta.set(key, copy(value)); },
    changeScrap: change(kept.scraps),
    changeMeta: (key, fallback, fn) => change(kept.meta)(key, (value) => fn(value ?? fallback)),
  };
});
const { makePhoneStore, pairFromAddress } = await import('../../ui/data/phone-store.js');
const { pairLink } = await import('../../ui/logic/pair.mjs');
const { readConfig, saveConfig } = await import('../../ui/data/pairing.js');
const { writeScrap, readScrap } = await import('../../ui/logic/scrap-format.mjs');
const { newScrap, edited } = await import('../../ui/logic/ids.mjs');

const repo = { files: new Map(), old: [], etag: 0, during: null, lost: null }; // during(method, path): what happens while GitHub is answering; lost(method): the write lands and its answer never comes
const shaOf = (body) => { let h = 7; for (const c of body) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `sha${h}`; };
const b64 = (text) => Buffer.from(text).toString('base64');
const answer = (status, body = {}, headers = {}) => new Response(status === 304 ? null : JSON.stringify(body), { status, headers });
async function github(url, { method = 'GET', headers = {}, body } = {}) {
  const path = decodeURIComponent(new URL(url).pathname.replace('/repos/screenersbear/rounds-data', ''));
  const forced = await repo.during?.(method, path);
  if (forced) return answer(forced);
  if (path.startsWith('/git/trees')) {
    if (headers['If-None-Match'] === `e${repo.etag}`) return answer(304);
    return answer(200, { truncated: !!repo.short, tree: [...repo.files].filter(([p]) => p !== repo.short).map(([p, c]) => ({ path: p, sha: shaOf(c), type: 'blob' })) }, { etag: `e${repo.etag}` });
  }
  if (path.startsWith('/git/blobs/')) return answer(200, { content: [...repo.files.values(), ...repo.old].find((c) => shaOf(c) === path.slice(11)) });
  const file = path.replace('/contents/', '');
  const now = repo.files.get(file);
  const sent = body ? JSON.parse(body) : {};
  if (method === 'GET') return now ? answer(200, { sha: shaOf(now), content: now }) : answer(404);
  if (now && !sent.sha) return answer(422);
  if (now && sent.sha !== shaOf(now)) return answer(409);
  if (now) repo.old.push(now); // GitHub still has it by its sha
  if (method === 'PUT') repo.files.set(file, sent.content); else repo.files.delete(file);
  repo.etag += 1;
  if (repo.lost?.(method)) { repo.lost = null; throw new TypeError('Failed to fetch'); }
  return answer(200, { content: { sha: shaOf(sent.content ?? '') } });
}
const inRepo = () => [...repo.files].filter(([p]) => p.endsWith('.md')).map(([p, c]) => readScrap(Buffer.from(c, 'base64').toString(), p.match(/\d{8}-\d{6}-\w{4}/)[0]).text);
const onPhone = () => [...kept.scraps.values()].map((s) => s.text);
let minute = 0;
const at = () => new Date(Date.UTC(2026, 11, 24, 10, minute++));
const note = (text) => newScrap(text, { date: at() });
const once = (test, run) => { repo.during = async (method, path) => { if (!test(method, path)) return undefined; repo.during = null; return run(); }; };

let store;
beforeEach(() => {
  kept.scraps.clear(); kept.meta.clear();
  Object.assign(repo, { files: new Map(), old: [], etag: 0, during: null, lost: null, short: '' });
  vi.stubGlobal('fetch', github);
  vi.stubGlobal('localStorage', (() => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; })());
  saveConfig({ key: `github_pat_${'a'.repeat(60)}`, repo: 'screenersbear/rounds-data' });
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); // its own timer rests: each look here is asked for
  store = makePhoneStore();
});
const settle = async () => { for (let i = 0; i < 3; i += 1) { await store.lookNow(); await new Promise((done) => setTimeout(done, 40)); } }; // its own sends get to finish too
// The store looks by itself for as long as the app is open. Each test's own store is stopped once it is idle, so it never
// joins in the next test's notes.
const timers = new Set();
const realTimeout = globalThis.setTimeout;
beforeEach(() => vi.stubGlobal('setTimeout', (...a) => { const t = realTimeout(...a); timers.add(t); return t; }));
afterEach(async () => { repo.during = null; await new Promise((done) => realTimeout(done, 60)); timers.forEach(clearTimeout); timers.clear(); });

describe('saved on the phone while a send is running', () => {
  const isPut = (method) => method === 'PUT';
  it('a new note goes up with the next look', async () => {
    await store.save(note('first'));
    once(isPut, async () => { await store.save(note('second')); });
    await settle();
    expect(inRepo().sort()).toEqual(['first', 'second']);
    expect(store.status()).toMatch(/^Synced/);
  });
  it('more words in the note being sent go up too', async () => {
    const one = await store.save(note('one'));
    once(isPut, async () => { await store.save(edited(one, 'one and more', at())); });
    await settle();
    expect(inRepo()).toEqual(['one and more']);
    expect(onPhone()).toEqual(['one and more']);
  });
  it('a note thrown away stays thrown away, everywhere', async () => {
    const [a, b] = [await store.save(note('a')), await store.save(note('b'))];
    await settle();
    await store.save(edited(a, 'a2', at()));
    once(isPut, async () => { await store.remove(b.id); });
    await settle();
    expect(inRepo()).toEqual(['a2']);
    expect(onPhone()).toEqual(['a2']);
  });
  it('a brand new note thrown away while it is being sent does not come back', async () => {
    const a = await store.save(note('a'));
    once(isPut, async () => { await store.remove(a.id); });
    await settle();
    expect(inRepo()).toEqual([]);
    expect(onPhone()).toEqual([]);
  });
  it('a photo picked meanwhile goes up', async () => {
    await store.putFile('20261224-100000-abcd-1-a.jpg', new Blob(['aa']));
    once(isPut, async () => { await store.putFile('20261224-100000-abcd-2-b.jpg', new Blob(['bb'])); });
    await settle();
    expect([...repo.files.keys()].length).toBe(2);
  });
});

describe('a photo GitHub was too busy to take', () => {
  const name = '20261224-100000-abcd-1-a.jpg';
  it('waits, and goes up on the next look', async () => {
    await store.putFile(name, new Blob(['aa']));
    once((m) => m === 'PUT', () => 409);
    await store.lookNow();
    expect(store.status()).toBe('Sending 1…');
    await store.lookNow();
    expect([...repo.files.values()]).toEqual([b64('aa')]);
    expect(store.status()).toMatch(/^Synced/);
  });
  it('counts as sent when it is already there', async () => {
    await store.putFile(name, new Blob(['aa']));
    once((m) => m === 'PUT', () => 422);
    await store.lookNow();
    expect(store.status()).toMatch(/^Synced/);
  });
  it('stays on the list when GitHub has an error', async () => {
    await store.putFile(name, new Blob(['aa']));
    once((m) => m === 'PUT', () => 500);
    await store.lookNow();
    expect(kept.meta.get('filesToSend')).toEqual([name]);
  });
});

describe('the Mac’s version coming in while he writes on the phone', () => {
  it('keeps both: his words stand and the Mac’s are the other copy', async () => {
    const a = await store.save(note('a'));
    await settle();
    const [path] = repo.files.keys();
    repo.files.set(path, b64(writeScrap(edited(a, 'from the Mac', at())))); repo.etag += 1;
    once((m, p) => p.startsWith('/git/blobs/'), async () => { await store.save(edited(a, 'from the phone', at())); });
    await settle();
    for (const all of [onPhone(), inRepo()]) {
      expect(all).toHaveLength(2);
      expect(all).toContain('from the phone');
      expect(all.some((t) => t.startsWith('from the Mac'))).toBe(true);
    }
  });
  it('is simply taken in when nothing was written here', async () => {
    const a = await store.save(note('a'));
    await settle();
    const [path] = repo.files.keys();
    repo.files.set(path, b64(writeScrap(edited(a, 'from the Mac', at())))); repo.etag += 1;
    await settle();
    expect(onPhone()).toEqual(['from the Mac']);
  });
  it('a note deleted on the Mac but written in here meanwhile goes back up', async () => {
    const a = await store.save(note('a'));
    await settle();
    repo.files.clear(); repo.etag += 1;
    once((m, p) => p.startsWith('/git/trees'), async () => { await store.save(edited(a, 'still writing', at())); });
    await settle();
    expect(onPhone()).toEqual(['still writing']);
    expect(inRepo()).toEqual(['still writing']);
  });
});

describe('a save from a note left open', () => {
  it('keeps the version that synced in since as the other copy', async () => {
    const a = await store.save(note('a'));
    await store.save(edited(a, 'a, from the Mac', at()));
    await store.save(edited(a, 'a, typed here', at()), a.changed);
    expect(onPhone().some((t) => t === 'a, typed here')).toBe(true);
    expect(onPhone().some((t) => t.startsWith('a, from the Mac'))).toBe(true);
  });
  it('makes no copy when nothing came in', async () => {
    const a = await store.save(note('a'));
    await store.save(edited(a, 'b', at()), a.changed);
    expect(onPhone()).toEqual(['b']);
  });
});

describe('a send whose answer was lost, or that GitHub was too busy for', () => {
  const losing = (method) => { repo.lost = (m) => m === method; };
  const mdFiles = () => [...repo.files.keys()].filter((p) => p.endsWith('.md'));
  it('goes to the same file when its first words change before the next send', async () => {
    const one = note('call the lab');
    await store.save(one);
    losing('PUT');
    await store.lookNow();
    await store.save(edited(one, 'ring the lab', at()));
    await settle();
    expect(mdFiles()).toHaveLength(1);
    expect(inRepo()).toEqual(['ring the lab']);
    expect(onPhone()).toEqual(['ring the lab']);
  });
  it('sends an unchanged note again without a copy of it', async () => {
    await store.save(note('just once'));
    losing('PUT');
    await settle();
    expect(inRepo()).toEqual(['just once']);
    expect(onPhone()).toEqual(['just once']);
    expect(kept.meta.get('sent')).toEqual({});
  });
  it('makes no copy when GitHub only said it was busy', async () => {
    const one = note('before');
    await store.save(one);
    await settle();
    await store.save(edited(one, 'quite different', at()));
    once((method) => method === 'PUT', () => 409);
    await settle();
    expect(inRepo()).toEqual(['quite different']);
    expect(onPhone()).toEqual(['quite different']);
  });
  it('still keeps both when the Mac changed it meanwhile', async () => {
    const one = note('before');
    await store.save(one);
    await settle();
    repo.files.set(mdFiles()[0], b64(writeScrap(edited(one, 'from the Mac', at()))));
    await store.save(edited(one, 'from the phone', at()));
    await settle();
    expect(inRepo().join('|')).toMatch(/from the Mac/);
    expect(inRepo().join('|')).toMatch(/from the phone/);
  });
});

describe('a note thrown away on the phone', () => {
  const sent = async (text) => { const one = note(text); await store.save(one); await settle(); return one; };
  const isDelete = (method) => method === 'DELETE';
  it('goes from the repo', async () => {
    const one = await sent('gone');
    await store.remove(one.id);
    await settle();
    expect(inRepo()).toEqual([]);
    expect(onPhone()).toEqual([]);
  });
  it('goes with the next look when GitHub was busy', async () => {
    const one = await sent('gone');
    await store.remove(one.id);
    once(isDelete, () => { once(isDelete, () => 409); return 409; });
    await store.lookNow();
    await settle();
    expect(inRepo()).toEqual([]);
    expect(kept.meta.get('deleted')).toEqual({});
  });
  it('comes back when the Mac changed it first, and nothing waits forever', async () => {
    const one = await sent('mine');
    repo.files.set([...repo.files.keys()].find((p) => p.endsWith('.md')), b64(writeScrap(edited(one, 'the Mac wrote more', at()))));
    repo.etag += 1;
    await store.remove(one.id);
    await settle();
    expect(inRepo()).toEqual(['the Mac wrote more']);
    expect(onPhone()).toEqual(['the Mac wrote more']);
    expect(kept.meta.get('deleted')).toEqual({});
  });
  it('goes too when the answer to its first send was lost', async () => {
    const one = note('sent and lost');
    await store.save(one);
    repo.lost = (m) => m === 'PUT';
    await store.lookNow();
    await store.remove(one.id);
    await settle();
    expect(inRepo()).toEqual([]);
    expect(onPhone()).toEqual([]);
  });
});

describe('trouble with one thing, or with GitHub (2026-12-24)', () => {
  const asPut = (body) => (m, p) => (m === 'PUT' && p.includes(body) ? 500 : undefined);
  it('one note GitHub will not take rests, and the others go', async () => {
    await store.save(note('stuck'));
    repo.during = asPut('stuck');
    await store.save(note('fine'));
    await settle();
    expect(inRepo()).toEqual(['fine']);
    expect(store.status()).toMatch(/error \(500\)/);
    expect(store.trouble()).toBe(''); // not for a minute yet
  });
  it('GitHub down altogether ends the round after three', async () => {
    for (const n of [1, 2, 3, 4]) await store.save(note(`n${n}`));
    let puts = 0;
    repo.during = (m) => { if (m === 'PUT') puts += 1; return m === 'PUT' ? 500 : undefined; };
    await store.lookNow();
    expect(puts).toBe(3);
  });
  it('a pause GitHub asked for is kept', async () => {
    await store.save(note('soon'));
    let calls = 0;
    repo.during = () => { calls += 1; return 429; };
    await settle();
    expect(calls).toBe(1);
    expect(store.status()).toMatch(/pause/);
  });
  it('a key turned down is said on the wall at once', async () => {
    const said = vi.fn();
    store.watch(said);
    repo.during = () => 401;
    await settle();
    expect(store.trouble()).toMatch(/Pair again/);
    expect(said).toHaveBeenCalled();
  });
  it('a list GitHub cut short takes no note away', async () => {
    await store.save(note('kept'));
    await settle();
    const [path] = [...repo.files.keys()];
    repo.short = path;
    repo.etag += 1;
    await settle();
    expect(onPhone()).toEqual(['kept']);
    expect(kept.meta.get('paths')).toEqual(Object.fromEntries([...kept.scraps.keys()].map((id) => [id, path]))); // and its next send goes to the same file
  });
});

describe('both devices changed one note since they last met (2026-12-24)', () => {
  it('a title here and more words there: one note with both', async () => {
    const one = await store.save(note('pier'));
    await settle();
    const [[path, was]] = [...repo.files];
    repo.old.push(was);
    repo.files.set(path, b64(writeScrap({ ...one, text: 'pier\nat dusk', changed: at().toISOString() })));
    repo.etag += 1;
    await store.save({ ...one, title: 'The pier', changed: at().toISOString() });
    await settle();
    expect([...kept.scraps.values()]).toHaveLength(1);
    expect([...kept.scraps.values()][0]).toMatchObject({ title: 'The pier', text: 'pier\nat dusk' });
    expect(inRepo()).toEqual(['pier\nat dusk']);
  });
});

describe('a pairing link on a paired phone', () => {
  const key = (c) => `github_pat_${c.repeat(60)}`;
  const at = (k, repoName = 'screenersbear/rounds-data') => ({ hash: new URL(pairLink({ key: k, repo: repoName, site: 'https://x.test/' })).hash, pathname: '/', search: '' });
  const hist = { replaceState: vi.fn() };
  beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })));
  it('asks before another key, and takes it once he says so', () => {
    expect(pairFromAddress(at(key('b')), hist)).toBe('ask');
    expect(readConfig().key).toBe(key('a'));
    expect(pairFromAddress(at(key('b')), hist, true)).toBe('paired');
    expect(readConfig().key).toBe(key('b'));
    expect(hist.replaceState).toHaveBeenCalled();
  });
  it('says nothing for the same key or no link, and turns another repo down', () => {
    expect(pairFromAddress(at(key('a')), hist)).toBe('');
    expect(pairFromAddress({ hash: '' }, hist)).toBe('');
    expect(pairFromAddress(at(key('c'), 'someone/else'), hist)).toBe('other');
    expect(readConfig().key).toBe(key('a'));
  });
});
