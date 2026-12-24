import './_clock.mjs';
import { describe, expect, it } from 'vitest';
import { dayWords, monthWords } from '../../ui/logic/day.mjs';

const now = Date.parse('2026-12-24T12:00:00Z');
describe('dayWords', () => {
  it('this year: the day and month', () => {
    expect(dayWords('2026-12-06T12:00:00Z', { now })).toBe('6 Dec');
    expect(dayWords(Date.parse('2026-09-06T12:00:00Z'), { month: 'long', now })).toBe('6 September');
  });
  it('another year says which', () => {
    expect(dayWords('2025-07-04T12:00:00Z', { now })).toBe('4 Jul 2025');
    expect(dayWords('2027-01-04T12:00:00Z', { month: 'long', now })).toBe('4 January 2027');
  });
  it('without a clock: today is this year', () => {
    expect(dayWords(new Date().toISOString())).toMatch(/^\d+ [A-Z][a-z]{2}$/);
  });
  it('no day: nothing', () => {
    expect(dayWords('soon')).toBe('');
    expect(dayWords(undefined)).toBe('');
    expect(dayWords(null)).toBe('');
  });
});

describe('monthWords', () => {
  it('the month and its year', () => expect([monthWords('2026-10-15T12:00:00'), monthWords('2025-01-15T12:00:00')]).toEqual(['October 2026', 'January 2025']));
});
