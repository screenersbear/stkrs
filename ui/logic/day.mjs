// A DAY IN WORDS: "6 Dec", or "6 Dec 2025" when it isn't this year (2026-12-24: July of two years looked the same).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "October 2026": a month's heading.
export function monthWords(at) {
  const day = new Date(at);
  return `${MONTHS[day.getMonth()]} ${day.getFullYear()}`;
}

// at: a date's text or its milliseconds. month: 'short' or 'long'. '' for a day that can't be read.
export function dayWords(at, { month = 'short', now = Date.now() } = {}) {
  const day = new Date(at ?? NaN);
  if (Number.isNaN(day.getTime())) return '';
  const name = MONTHS[day.getMonth()];
  const year = day.getFullYear() === new Date(now).getFullYear() ? '' : ` ${day.getFullYear()}`;
  return `${day.getDate()} ${month === 'long' ? name : name.slice(0, 3)}${year}`;
}
