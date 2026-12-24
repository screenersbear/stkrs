import { describe, expect, it } from 'vitest';
import { boxBusy, shouldReload, versionOf } from '../../ui/logic/phone-update.mjs';

describe('versionOf', () => {
  it('reads the build name', () => expect(versionOf('1715f1b2c3\n')).toBe('1715f1b2c3'));
  it('takes short words with dots and dashes', () => expect(versionOf(' v-1.2_x ')).toBe('v-1.2_x'));
  it('gives nothing for an error page', () => expect(versionOf('<!DOCTYPE html><p>404</p>')).toBe(''));
  it('gives nothing for empty or too long text', () => {
    expect(versionOf('')).toBe('');
    expect(versionOf('a'.repeat(81))).toBe('');
  });
  it('gives nothing for bad input', () => {
    expect(versionOf(undefined)).toBe('');
    expect(versionOf(42)).toBe('');
  });
});

describe('shouldReload', () => {
  it('reloads when a new build is live', () => expect(shouldReload({ seen: 'a1', now: 'b2', busy: false })).toBe(true));
  it('stays when the build is the same', () => expect(shouldReload({ seen: 'a1', now: 'a1', busy: false })).toBe(false));
  it('waits while a note is open', () => expect(shouldReload({ seen: 'a1', now: 'b2', busy: true })).toBe(false));
  it('stays when either build is unknown', () => {
    expect(shouldReload({ seen: '', now: 'b2' })).toBe(false);
    expect(shouldReload({ seen: 'a1', now: '' })).toBe(false);
  });
  it('stays for bad input', () => {
    expect(shouldReload()).toBe(false);
    expect(shouldReload({})).toBe(false);
  });
});

describe('boxBusy', () => {
  it('is busy with words in the open box, in the title or the body', () => {
    expect(boxBusy({ open: true, words: ['Idea', ''] })).toBe(true);
    expect(boxBusy({ open: true, words: ['', 'a long thought'] })).toBe(true);
  });
  it('is busy with photos picked, the box shut too', () => expect(boxBusy({ open: false, words: [], files: 1 })).toBe(true));
  it('is not busy when shut, empty or only spaces', () => {
    expect(boxBusy({ open: false, words: ['a draft'] })).toBe(false);
    expect(boxBusy({ open: true, words: ['', '  \n'] })).toBe(false);
    expect(boxBusy({ open: true, words: [] })).toBe(false);
  });
  it('is not busy for bad input', () => {
    expect(boxBusy()).toBe(false);
    expect(boxBusy({ open: true, words: [null, undefined] })).toBe(false);
  });
});
