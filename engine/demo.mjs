// THE DEMO: made-up scraps of the kind a photographer keeps in Keep, kept in memory, with stand-ins for everything that
// would touch the Mac. The browser tests and screenshots use it (node bin/stkrs-engine.mjs --demo). Nothing is
// written, opened or sent.
import { makeMemoryStore } from './folder-store.mjs';
import { newScrap } from '../ui/logic/ids.mjs';
import { looksLikeKey } from '../ui/logic/pair.mjs';

// [words, days ago, extra fields]
const SAMPLES = [
  ['Call with Nadia re: spring campaign\n- usage is 1 year, web + social\n- wants 3 looks, deposit by Friday\n- send quote tonight', 0.1, {}],
  ['Shoot idea: actor waiting at a bus stop at 5am, wardrobe all wrong for the weather, one hard flash from the left', 0.3, { pinned: true }],
  ['- [ ] gaffer tape\n- [ ] AA batteries\n- [x] grey seamless\n- [ ] coffee for the crew', 0.5, {}],
  ['Newsletter: "documenting fictions" - the photo records something real, the story around it is invented. Start with the bus stop shot', 1.2, {}],
  ['STKRS should let me drag a scrap onto the Mac from my phone (it does now)', 2, { became: ['app change'], movedOn: true }],
  ['Reel: 30s of behind the scenes from the Nadia shoot, cut to the drum loop', 3, { became: ['video'], sticker: 'cloud', edge: 'both' }],
  ['Portrait series of chefs before service, hands at the face, flour on the apron', 4, { became: ['shoot', 'post'] }],
  ['Manifesto lines\n\nPhotographs should feel like moments from stories already unfolding.\nDirect with situations, not poses.\nEvery frame a still from a film that may not exist yet.', 6, { kind: 'page', became: ['newsletter'] }],
  ['Renew studio insurance before the 15th', 8, { color: 'pink', sticker: 'oval' }],
  ['What if the hub had a lounge where old ideas sit until they are ready', 10, { color: 'orange', edge: 'dark' }],
  ['Casting: need two actors who can hold a silence, mid 30s', 12, { became: ['client job'], movedOn: true }],
  ['Book list: photo books to look through again', 20, {}],
  ['Lens hire: ask about the 35mm for the winter shoot', 40, {}],
  ['Studio move\n- [x] boxes\n- [x] tape\n- [x] van\n- [x] keys\n- [x] lights\n- [x] stands\n- [x] backdrops\n- [x] cables\n- [x] desk\n- [ ] the plant', 1.5, {}],
];

// base: the moment the demo counts back from. The demo engine starts from now, so the wall's last 2 weeks and Earlier
// (handoff 9A) always hold the same notes.
export function demoScraps(base = Date.UTC(2026, 11, 2, 15, 0, 0)) {
  let n = 0;
  const random = () => ((n += 0.137) % 1);
  return SAMPLES.map(([text, daysAgo, extra]) => {
    const date = new Date(base - daysAgo * 86_400_000);
    const scrap = newScrap(text, { date, random, from: daysAgo < 1 ? 'phone' : 'mac' });
    return { ...scrap, ...extra, movedOn: extra.movedOn ? new Date(base - (daysAgo - 0.5) * 86_400_000).toISOString() : '' };
  });
}

export function makeDemo() {
  const opened = [];
  const told = [];
  return {
    store: makeMemoryStore(demoScraps(Date.now())),
    sync: null,
    opener: async (what) => { opened.push(what); return true; },
    shareOut: async (name) => { opened.push(`share:${name}`); return true; }, // nothing is written or opened
    mother: { connected: () => true, introduce: () => true, tell: (notes) => { told.push(...notes); return notes.length; }, writeStatus: () => {} },
    checkKey: async (key) => (key.includes('bad') ? { ok: false, why: 'GitHub turned that key down.' } : { ok: looksLikeKey(key) }),
    opened, told,
  };
}
