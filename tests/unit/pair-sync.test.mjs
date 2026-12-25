import { describe, expect, it } from 'vitest';
import { DATA_REPO, NEW_KEY_URL, SITE, looksLikeKey, masked, pairLink, readPair, renamedRepo, validRepo } from '../../ui/logic/pair.mjs';
import { mayGo, nextLookMs, planPull, rest, syncLine, troubleLine } from '../../ui/logic/sync-plan.mjs';

describe('pair', () => {
  const key = `github_pat_${'A1_b'.repeat(15)}`;
  it('knows a key and a repo', () => {
    expect(looksLikeKey(key)).toBe(true);
    expect(looksLikeKey(` ${key} `)).toBe(true);
    expect(looksLikeKey(`ghp_${'a'.repeat(36)}`)).toBe(true);
    expect(looksLikeKey('github_pat_short')).toBe(false);
    expect(looksLikeKey(`${key} extra`)).toBe(false);
    expect(looksLikeKey(42)).toBe(false);
    expect(validRepo(DATA_REPO)).toBe(true);
    expect(validRepo('nope')).toBe(false);
    expect(validRepo(null)).toBe(false);
  });
  it('makes a link and reads it back', () => {
    const link = pairLink({ key });
    expect(link.startsWith(`${SITE}#pair=`)).toBe(true);
    expect(link.split('#pair=')[1]).not.toMatch(/[+/=]/);
    expect(readPair(link.slice(link.indexOf('#')))).toEqual({ key, repo: DATA_REPO });
    expect(readPair(`#x=1&${link.slice(link.indexOf('#') + 1)}`)).toEqual({ key, repo: DATA_REPO });
    expect(pairLink({ key, repo: 'a/b', site: 'https://s/' })).toMatch(/^https:\/\/s\/#pair=/);
  });
  it('refuses bad links and keys', () => {
    expect(pairLink({ key: 'nope' })).toBe(null);
    expect(pairLink({ key, repo: 'bad' })).toBe(null);
    expect(readPair('')).toBe(null);
    expect(readPair(null)).toBe(null);
    expect(readPair('#pair=%%%')).toBe(null);
    expect(readPair('#pair=bm90IGpzb24')).toBe(null);
    expect(readPair(`#pair=${btoa(JSON.stringify({ k: 'bad', r: DATA_REPO }))}`)).toBe(null);
  });
  it('reads the old notes repo name as the new one', () => {
    expect(DATA_REPO).toBe('screenersbear/rounds-data');
    expect(SITE).toBe('https://screenersbear.github.io/stkrs/');
    expect(renamedRepo('screenersbear/bandwagon-scraps')).toBe(DATA_REPO);
    expect(renamedRepo(DATA_REPO)).toBe(DATA_REPO);
    expect(renamedRepo('someone/else')).toBe('someone/else');
    expect(renamedRepo('toString')).toBe('toString');
    expect(renamedRepo(undefined)).toBe(undefined);
    const old = `#pair=${btoa(JSON.stringify({ k: key, r: 'screenersbear/bandwagon-scraps' }))}`;
    expect(readPair(old)).toEqual({ key, repo: DATA_REPO });
  });
  it('masks a key', () => {
    expect(masked(key)).toBe(`${key.slice(0, 13)}…${key.slice(-4)}`);
    expect(masked('x')).toBe('');
  });
  it('the new key page is filled in for one repo, write access, the right owner', () => {
    expect(NEW_KEY_URL).toContain('target_name=screenersbear');
    expect(NEW_KEY_URL).toContain('contents=write');
  });
});

describe('sync plan', () => {
  const id1 = '20261202-140000-aaaa';
  const id2 = '20261202-140001-aaaa';
  const id3 = '20261202-140002-aaaa';
  it('fetches new and changed, drops gone, keeps dirty', () => {
    const tree = [{ path: `stkrs/scraps/${id1}.md`, sha: 'b', type: 'blob' }, { path: `stkrs/scraps/${id2}.md`, sha: 'c', type: 'blob' }, { path: 'README.md', sha: 'r', type: 'blob' },
      { path: 'scraps', sha: 't', type: 'tree' }, null];
    const got = planPull(tree, { [id1]: 'a', [id2]: 'c', [id3]: 'z', gone: 'y' }, new Set(['gone']));
    expect(got.fetch).toEqual([{ id: id1, sha: 'b' }]);
    expect(got.gone).toEqual([id3]);
    expect(got.shas).toEqual({ [id1]: 'b', [id2]: 'c' });
  });
  it('remembers where each scrap\'s file is, readable names and old ones alike', () => {
    const tree = [{ type: 'blob', path: 'stkrs/scraps/Kit list 20261205-100002-abcd.md', sha: 'a' }, { type: 'blob', path: 'stkrs/scraps/20261202-140812-x7k2.md', sha: 'b' },
      { type: 'blob', path: 'stkrs/scraps/notes.md', sha: 'c' }];
    expect(planPull(tree).paths).toEqual({ '20261205-100002-abcd': 'stkrs/scraps/Kit list 20261205-100002-abcd.md', '20261202-140812-x7k2': 'stkrs/scraps/20261202-140812-x7k2.md' });
  });
  it('defaults', () => {
    expect(planPull(undefined)).toEqual({ fetch: [], gone: [], shas: {}, paths: {} });
  });
  it('looks soon after a change and slower when quiet', () => {
    expect(nextLookMs(0)).toBe(4000);
    expect(nextLookMs(1)).toBe(8000);
    expect(nextLookMs(2)).toBe(15_000);
    expect(nextLookMs(9)).toBe(15_000);
    expect(nextLookMs(-2)).toBe(4000);
    expect(nextLookMs('x')).toBe(4000);
  });
  it('a list cut short takes nothing away', () => {
    expect(planPull([], { [id1]: 'a' }, new Set(), { partial: true })).toMatchObject({ gone: [], fetch: [] });
    expect(planPull([], { [id1]: 'a' }, new Set(), {}).gone).toEqual([id1]);
  });
  it('what fails rests, twice as long each time, ten minutes at most', () => {
    const resting = new Map();
    expect(mayGo(resting, 'a', 0)).toBe(true);
    for (const until of [30_000, 60_000, 120_000, 240_000, 480_000, 600_000, 600_000]) { rest(resting, 'a', 0, 'why'); expect(resting.get('a').until).toBe(until); }
    expect(resting.get('a')).toMatchObject({ times: 7, why: 'why' });
    expect(mayGo(resting, 'a', 599_999)).toBe(false);
    expect(mayGo(resting, 'a', 600_000)).toBe(true);
    expect(mayGo(resting, 'b', 0)).toBe(true);
    rest(resting, 'b', 0);
    expect(resting.get('b').why).toBe(null);
  });
  it('the wall says so only when sync needs him, or nothing went for a minute', () => {
    expect(troubleLine()).toBe('');
    expect(troubleLine({ kind: 'key', error: 'Pair again.' })).toBe('Pair again.');
    expect(troubleLine({ kind: 'repo', error: 'No repo.', online: false })).toBe('No repo.');
    const late = { since: 1000, waiting: 1, now: 61_000 };
    expect(troubleLine(late)).toBe('1 change has not left this device yet. STKRS keeps trying.');
    expect(troubleLine({ ...late, waiting: 3, error: 'GitHub is slow.' })).toBe('3 changes have not left this device yet. GitHub is slow.');
    for (const fine of [{ now: 60_999 }, { online: false }, { since: 0 }, { waiting: 0 }]) expect(troubleLine({ ...late, ...fine })).toBe('');
    expect(troubleLine({ since: Date.now(), waiting: 1 })).toBe('');
  });
  it('says where sync is', () => {
    const now = 1_000_000;
    expect(syncLine({ error: 'Broken.' })).toBe('Broken.');
    expect(syncLine({ online: false, waiting: 2 })).toMatch(/^Offline. 2 will send/);
    expect(syncLine({ online: false })).toMatch(/wait here/);
    expect(syncLine({ waiting: 1 })).toBe('Sending 1…');
    expect(syncLine({})).toBe('Not synced yet.');
    expect(syncLine({ lastAt: now - 3000, now })).toBe('Synced just now.');
    expect(syncLine({ lastAt: now - 30_000, now })).toBe('Synced 30 seconds ago.');
    expect(syncLine({ lastAt: now - 300_000, now })).toBe('Synced 5 min ago.');
    expect(syncLine({ lastAt: now + 5000, now })).toBe('Synced just now.');
    expect(syncLine({ lastAt: Date.now() })).toBe('Synced just now.');
  });
});

describe('pairing, exactly', () => {
  const key = `github_pat_${'A'.repeat(50)}`;
  it('keys: both kinds, trimmed, nothing extra', () => {
    expect(looksLikeKey(`  ${key}  `)).toBe(true);
    expect(looksLikeKey(`x${key}`)).toBe(false);
    expect(looksLikeKey(`${key}!`)).toBe(false);
    expect(looksLikeKey(`github_pat_${'A'.repeat(49)}`)).toBe(false);
    expect(looksLikeKey(`ghp_${'a'.repeat(30)}`)).toBe(true);
    expect(looksLikeKey(`ghp_${'a'.repeat(29)}`)).toBe(false);
    expect(looksLikeKey(42)).toBe(false);
  });
  it('repos: owner/name only', () => {
    expect(validRepo('a/b')).toBe(true);
    expect(validRepo('x a/b')).toBe(false);
    expect(validRepo('a/b c')).toBe(false);
    expect(validRepo('a')).toBe(false);
    expect(validRepo(null)).toBe(false);
  });
  it('the link round-trips, trimmed, with no padding', () => {
    const link = pairLink({ key: ` ${key} `, repo: 'o/r', site: 'S' });
    expect(link.startsWith('S#pair=')).toBe(true);
    expect(link.slice(7)).toMatch(/^[A-Za-z0-9_-]+$/);
    for (const repo of ['o/r', 'oo/r', 'ooo/r', 'a~>?/b'.replace(/[~>?]/g, '_')]) expect(pairLink({ key, repo, site: '' }).slice(6)).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(readPair(link.slice(1))).toEqual({ key, repo: 'o/r' });
    expect(readPair(`#x=1&${link.slice(link.indexOf('pair='))}`)).toEqual({ key, repo: 'o/r' });
    expect(readPair(`#xpair=${link.split('pair=')[1]}`)).toBe(null);
    expect(pairLink({ key, repo: 'bad' })).toBe(null);
    expect(pairLink({ key: 'bad' })).toBe(null);
    expect(pairLink({ key }).startsWith(`${SITE}#pair=`)).toBe(true);
    expect(readPair(pairLink({ key }).slice(SITE.length))).toEqual({ key, repo: DATA_REPO });
    expect(readPair(`#pair=${btoa(JSON.stringify({ k: ` ${key}`, r: 'o/r' })).replace(/=+$/, '')}`)).toEqual({ key, repo: 'o/r' });
    expect(readPair(`#pair=${btoa(JSON.stringify({ k: key, r: 'bad' })).replace(/=+$/, '')}`)).toBe(null);
    expect(readPair('#pair=!!!')).toBe(null);
  });
  it('the site and the repo are his', () => {
    const got = readPair(`#pair=${pairLink({ key, repo: 'o/r' }).split('pair=')[1]}`);
    expect(got.repo).toBe('o/r');
    expect(DATA_REPO).toBe('screenersbear/rounds-data');
    expect(SITE).toBe('https://screenersbear.github.io/stkrs/');
  });
});
