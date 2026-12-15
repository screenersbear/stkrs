// @vitest-environment node
// THE PC AND THE MAC (Starky, 2026-12-15: "I want this app on my PC as well and make sure that all of them sync up the
// PC, the Mac, and the phone"). The few answers that differ between the two computers, and the PC's keeper rules.
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { machineOf, opened, openerOf, pathFor, placeOf, supportOf } from '../../engine/logic/platform.mjs';
import { followed, KEEPER_PORT, keeperFiles, LOG_MOST, needsUpdate, readyUrl, restartAfterMs, staleLock, UPDATE_EVERY_MS } from '../../engine/logic/keeper.mjs';
import { makeOpener, openHere } from '../../engine/io/opener.mjs';
import { NEW_KEY_URL } from '../../ui/logic/pair.mjs';

describe('which computer', () => {
  it('Windows is the PC, everything else the Mac', () => {
    expect(machineOf('win32')).toBe('pc');
    expect(machineOf('darwin')).toBe('mac');
    expect(machineOf('linux')).toBe('mac');
    expect(machineOf(undefined)).toBe('mac');
    expect(placeOf('win32')).toBe('the PC');
    expect(placeOf('darwin')).toBe('the Mac');
    expect(placeOf('')).toBe('the Mac');
  });
});

describe('pathFor', () => {
  it('puts the usual Mac places first, then his own, without repeats', () => {
    expect(pathFor('darwin', '/usr/bin:/x/y::/opt/homebrew/bin', '/Users/s')).toBe(
      '/opt/homebrew/bin:/usr/local/bin:/Users/s/.local/node/bin:/usr/bin:/bin:/usr/sbin:/sbin:/x/y');
  });
  it('copes with no PATH and no home', () => {
    expect(pathFor('darwin', undefined, undefined)).toBe('/opt/homebrew/bin:/usr/local/bin:/.local/node/bin:/usr/bin:/bin:/usr/sbin:/sbin');
  });
  it('leaves Windows its own Path', () => {
    expect(pathFor('win32', 'C:\\Windows', 'C:\\Users\\s')).toBeNull();
  });
});

describe('supportOf', () => {
  it('is Application Support on the Mac', () => {
    expect(supportOf('darwin', '/Users/s', 'ignored')).toBe(join('/Users/s', 'Library', 'Application Support'));
    expect(supportOf('darwin', undefined)).toBe(join('', 'Library', 'Application Support'));
  });
  it('is AppData\\Local on the PC, from LOCALAPPDATA when set', () => {
    expect(supportOf('win32', '/home/s', '/data/local')).toBe('/data/local');
    expect(supportOf('win32', '/home/s', '')).toBe(join('/home/s', 'AppData', 'Local'));
    expect(supportOf('win32', undefined, undefined)).toBe(join('', 'AppData', 'Local'));
  });
});

describe('opening something', () => {
  it('uses open on the Mac and File Explorer on the PC', () => {
    expect(openerOf('darwin', '/n')).toEqual({ cmd: 'open', args: ['/n'], anyCode: false });
    expect(openerOf('win32', 'C:\\n')).toEqual({ cmd: 'explorer.exe', args: ['C:\\n'], anyCode: true });
    expect(openerOf('win32', undefined).args).toEqual(['']);
    expect(openerOf('darwin', null).args).toEqual(['']);
  });
  it('counts any finish on the PC, only 0 on the Mac, and never a start that failed', () => {
    const pc = openerOf('win32', 'x');
    const mac = openerOf('darwin', 'x');
    expect(opened(pc, 1)).toBe(true);
    expect(opened(pc, 0)).toBe(true);
    expect(opened(mac, 0)).toBe(true);
    expect(opened(mac, 1)).toBe(false);
    expect(opened(pc, null)).toBe(false);
    expect(opened(mac, undefined)).toBe(false);
    expect(opened(pc, undefined)).toBe(false);
    expect(opened(undefined, 0)).toBe(true);
    expect(opened(undefined, 2)).toBe(false);
    expect(opened({ anyCode: 'yes' }, 2)).toBe(false);
  });
  it('openHere runs the right program and reads its finish', async () => {
    const asked = [];
    const runner = (code) => async (cmd, args) => { asked.push([cmd, ...args]); return { code }; };
    expect(await openHere('C:\\Notes', 'win32', runner(1))).toBe(true);
    expect(await openHere('/n', 'darwin', runner(1))).toBe(false);
    expect(await openHere('/n', 'darwin', runner(0))).toBe(true);
    expect(await openHere('/n', 'win32', runner(null))).toBe(false);
    expect(asked[0]).toEqual(['explorer.exe', 'C:\\Notes']);
    expect(asked[1]).toEqual(['open', '/n']);
  });
  it('makeOpener opens only the new-key page and the notes folder', async () => {
    const seen = [];
    const open = makeOpener('/notes', async (t) => { seen.push(t); return true; });
    expect(await open('new-key')).toBe(true);
    expect(await open('folder')).toBe(true);
    expect(await open('https://elsewhere')).toBe(false);
    expect(seen).toEqual([NEW_KEY_URL, '/notes']);
  });
});

describe('the PC keeper', () => {
  it('keeps its files in one folder', () => {
    expect(keeperFiles('/s')).toEqual({ app: join('/s', 'app'), key: join('/s', 'key.txt'), ready: join('/s', 'ready.txt'), log: join('/s', 'engine.log'), oldLog: join('/s', 'engine.old.log'), follow: join('/s', 'follow.txt'), skip: join('/s', 'skip.txt') });
    expect(keeperFiles(undefined).key).toBe(join('', 'key.txt'));
    expect([KEEPER_PORT, UPDATE_EVERY_MS, LOG_MOST]).toEqual([4387, 1_800_000, 2_000_000]);
  });
  it('reads the engine READY line for this PC only', () => {
    expect(readyUrl('READY http://127.0.0.1:4386/?k=abc123')).toBe('http://127.0.0.1:4386/?k=abc123');
    expect(readyUrl('READY http://127.0.0.1:4386/  \r')).toBe('http://127.0.0.1:4386/');
    expect(readyUrl('READY http://evil.example:4386/')).toBeNull();
    expect(readyUrl('READY http://127.0.0.1:4386/?k=XYZ')).toBeNull();
    expect(readyUrl('xREADY http://127.0.0.1:4386/')).toBeNull();
    expect(readyUrl('READY http://127.0.0.1:4386/ more')).toBeNull();
    expect(readyUrl('READY http://127.0.0.1:123456/')).toBeNull();
    expect(readyUrl(undefined)).toBeNull();
  });
  it('updates only between two real commits that differ', () => {
    const a = 'a'.repeat(40);
    const b = 'b'.repeat(40);
    expect(needsUpdate(a, b)).toBe(true);
    expect(needsUpdate(`${a}\n`, ` ${b}`)).toBe(true);
    expect(needsUpdate(a, `${a}\n`)).toBe(false);
    expect(needsUpdate('', b)).toBe(false);
    expect(needsUpdate(a, 'fatal: no network')).toBe(false);
    expect(needsUpdate(a, `x${b}`)).toBe(false);
    expect(needsUpdate(`${a}x`, b)).toBe(false);
    expect(needsUpdate(undefined, null)).toBe(false);
  });
  it('never takes the one version that once didn\'t start here', () => {
    const a = 'a'.repeat(40);
    const b = 'b'.repeat(40);
    expect(needsUpdate(a, b, `${b}\n`)).toBe(false);
    expect(needsUpdate(a, b, 'c'.repeat(40))).toBe(true);
    expect(needsUpdate(a, b, null)).toBe(true);
    expect(needsUpdate(a, b, '')).toBe(true);
  });
  it('waits longer after each quick stop, never past 5 minutes', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 50].map(restartAfterMs)).toEqual([5000, 10000, 20000, 40000, 80000, 160000, 300000, 300000, 300000]);
    expect(restartAfterMs(-3)).toBe(5000);
    expect(restartAfterMs('nope')).toBe(5000);
    expect(restartAfterMs(2.9)).toBe(20000);
  });
  it('follows a plain branch name, else main', () => {
    expect(followed('main\n')).toBe('main');
    expect(followed('claude/pc-sync')).toBe('claude/pc-sync');
    expect(followed('a'.repeat(100))).toBe('a'.repeat(100));
    expect(followed('a'.repeat(101))).toBe('main');
    expect(followed('-x')).toBe('main');
    expect(followed('a..b')).toBe('main');
    expect(followed('a b')).toBe('main');
    expect(followed('x;rm')).toBe('main');
    expect(followed('ok\nmore')).toBe('main');
    expect(followed(undefined)).toBe('main');
  });
  it('clears a git lock only once it is over two minutes old', () => {
    expect(staleLock(120_001)).toBe(true);
    expect(staleLock(120_000)).toBe(false);
    expect(staleLock(5)).toBe(false);
    expect(staleLock('x')).toBe(false);
  });
});
