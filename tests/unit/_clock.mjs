// These tests say days without a year ("6 Dec"), which STKRS writes only for days in this year (ui/logic/day.mjs). So for
// them the clock starts on 24 December 2026, whatever the day they run on, and goes on from there.
const Real = globalThis.Date;
const ahead = Real.parse('2026-12-24T12:00:00Z') - Real.now();
globalThis.Date = class extends Real {
  constructor(...parts) { if (parts.length) super(...parts); else super(Real.now() + ahead); }
  static now() { return Real.now() + ahead; }
};
