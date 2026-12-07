// Which port the engine listens on. The Mac app always asks for the same one (Starky, 2026-12-07: the How it works
// sheet came back every time he opened STKRS), because the page's own memory (How it works seen, Text size) belongs
// to its address: a new port at each start meant a page that had forgotten everything. A port typed by hand
// (--port) wins; anything else takes whatever port is free (0).
export const APP_PORT = 4386;

export function portFor({ flagged, app = false } = {}) {
  const given = flagged === null || flagged === undefined || flagged === '' ? NaN : Number(flagged);
  if (Number.isInteger(given) && given >= 0 && given < 65536) return given;
  return app ? APP_PORT : 0;
}
