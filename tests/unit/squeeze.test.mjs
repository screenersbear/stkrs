// GZIP FROM THE ENGINE: the Mac window's page, scripts and styles are sent squeezed, so the wall shows sooner.
import { describe, it, expect } from 'vitest';
import { shouldSqueeze } from '../../engine/logic/squeeze.mjs';

describe('shouldSqueeze', () => {
  it('squeezes words for a browser that takes gzip', () => {
    expect(shouldSqueeze('gzip, deflate, br', 'text/css; charset=utf-8')).toBe(true);
    expect(shouldSqueeze('br, GZIP', 'text/javascript; charset=utf-8')).toBe(true);
    expect(shouldSqueeze('gzip;q=0.8', 'image/svg+xml')).toBe(true);
    expect(shouldSqueeze('gzip', 'application/json')).toBe(true);
  });
  it('leaves photos and other files as they are', () => {
    expect(shouldSqueeze('gzip', 'image/png')).toBe(false);
    expect(shouldSqueeze('gzip', 'application/octet-stream')).toBe(false);
    expect(shouldSqueeze('gzip', '')).toBe(false);
    expect(shouldSqueeze('gzip', undefined)).toBe(false);
  });
  it('sends plain to a browser that does not take gzip, or turns it off', () => {
    expect(shouldSqueeze('', 'text/html')).toBe(false);
    expect(shouldSqueeze(undefined, 'text/html')).toBe(false);
    expect(shouldSqueeze('deflate, br', 'text/html')).toBe(false);
    expect(shouldSqueeze('gzip;q=0', 'text/html')).toBe(false);
    expect(shouldSqueeze('gzip; q=0.000', 'text/html')).toBe(false);
    expect(shouldSqueeze('x-gzip', 'text/html')).toBe(false);
  });
});
