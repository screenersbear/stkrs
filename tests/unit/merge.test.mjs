// Two devices' changes to one note, joined piece by piece (2026-12-24).
import { describe, expect, it } from 'vitest';
import { joinSave, mergeCopies } from '../../ui/logic/merge.mjs';
import { joinLists, joinTexts } from '../../ui/logic/merge-words.mjs';
import { addUpdate, entriesOf } from '../../ui/logic/page-log.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const at = (h) => `2026-12-24T${String(h).padStart(2, '0')}:00:00.000Z`;
const base = tidy({ id: '20261224-080000-aaaa', made: at(8), changed: at(8), text: 'one\ntwo\nthree', shelf: 'Ideas' });
const make = () => '20261224-120000-bbbb';
const both = (older, newer, was = base) => mergeCopies({ ...was, ...older, changed: at(9) }, { ...was, ...newer, changed: at(10) }, make, was);

describe('joinTexts', () => {
  it('one side unchanged, or both the same: the other', () => {
    expect(joinTexts('a', 'a', 'x')).toBe('a');
    expect(joinTexts('mine', 'was', 'was')).toBe('mine');
    expect(joinTexts('was', 'theirs', 'was')).toBe('theirs');
  });
  it('different lines changed: both stand', () => {
    expect(joinTexts('ONE\ntwo\nthree', 'one\ntwo\nTHREE', 'one\ntwo\nthree')).toBe('ONE\ntwo\nTHREE');
    expect(joinTexts('one\nthree', 'one\ntwo\nthree\nfour', 'one\ntwo\nthree')).toBe('one\nthree\nfour');
    expect(joinTexts('zero\none', 'one\ntwo', 'one')).toBe('zero\none\ntwo');
  });
  it('both added at one place: his first, then the other; the same line once', () => {
    expect(joinTexts('a\nmine', 'a\ntheirs', 'a')).toBe('a\nmine\ntheirs');
    expect(joinTexts('a\nsame', 'a\nsame\nmore', 'a\n')).toBe(null);
    expect(joinTexts('z\na\nsame', 'a\nsame', 'a')).toBe('z\na\nsame');
  });
  it('the same line changed two ways: null', () => {
    expect(joinTexts('mine', 'theirs', 'was')).toBe(null);
    expect(joinTexts('a', 'b\nc', 'x')).toBe(null);
    expect(joinTexts('a\nd', 'a\nB\nc\nd', 'a\nb\nc\nd')).toBe(null);
  });
  it('the same change on both sides beside one of his own', () => {
    expect(joinTexts('A\nb\nC', 'A\nb\nc', 'a\nb\nc')).toBe('A\nb\nC');
  });
  it('ticks count for themselves, on neighbors and beside other words', () => {
    const list = '- [ ] milk\n- [ ] eggs\n- [ ] tape';
    expect(joinTexts('- [x] milk\n- [x] eggs\n- [ ] tape', '- [ ] milk\n- [x] eggs\n- [x] tape', list)).toBe('- [x] milk\n- [x] eggs\n- [x] tape');
    expect(joinTexts('- [x] milk', '- [ ] oat milk', '- [ ] milk')).toBe('- [x] oat milk');
    expect(joinTexts('- [ ] oat milk', '- [x] milk', '- [ ] milk')).toBe('- [x] oat milk');
    expect(joinTexts('- [ ] oat milk', '- [ ] milk', '- [x] milk')).toBe('- [ ] oat milk');
    expect(joinTexts('- [ ] milk', '- [ ] oat milk', '- [x] milk')).toBe('- [ ] oat milk');
    expect(joinTexts('- [x] oat milk', '- [ ] milk', '- [x] milk')).toBe('- [ ] oat milk');
    expect(joinTexts('- [ ] milk', '- [x] oat milk', '- [x] milk')).toBe('- [ ] oat milk');
  });
  it('not knowing what they started from: other ticks, or one holding all of the other', () => {
    expect(joinTexts('- [x] a\n- [ ] b', '- [ ] a\n- [x] b')).toBe('- [x] a\n- [x] b');
    expect(joinTexts('call the lab\nand Ana', 'call the lab')).toBe('call the lab\nand Ana');
    expect(joinTexts('one', 'two')).toBe(null);
    expect(joinTexts('one\ntwo', 'two\none')).toBe(null);
  });
  it('a page\'s updates join by their dates, whatever happens to be known', () => {
    const page = addUpdate('Writing', { words: 'first' }, new Date(at(8)), 0);
    const phone = addUpdate(page, { words: 'from the phone' }, new Date(at(9)), 0);
    const mac = addUpdate(page, { words: 'from the Mac' }, new Date(at(10)), 0);
    for (const was of [page, null]) expect(entriesOf(joinTexts(mac, phone, was)).map((e) => e.text)).toEqual(['from the Mac', 'from the phone', 'first']);
    const gone = 'Writing';
    expect(entriesOf(joinTexts(phone, gone, page)).map((e) => e.text)).toEqual(['from the phone']); // first, thrown away over there
    expect(joinTexts(gone, phone.replace('Writing', 'Writing more'), page)).toContain('Writing more');
    expect(joinTexts(phone.replace('Writing', 'A'), mac.replace('Writing', 'B'), page)).toBe(null);
  });
  it('a very long page changed all through is one change, never a wait', () => {
    const long = (word) => Array.from({ length: 2100 }, (_, i) => `${word} ${i}`).join('\n');
    expect(joinTexts(long('mine'), `${long('was')}\nmore`, long('was'))).toBe(`${long('mine')}\nmore`);
  });
});

describe('joinLists', () => {
  it('what either added, without what either took away', () => {
    expect(joinLists(['a', 'c'], ['a', 'b', 'd'], ['a', 'b'])).toEqual(['a', 'c', 'd']);
    expect(joinLists(['a'], ['b'], undefined)).toEqual(['a', 'b']);
  });
});

describe('mergeCopies, knowing what both started from', () => {
  it('a title on one side and a shelf on the other: both', () => {
    const { keep, extra } = both({ title: 'Harbor' }, { shelf: 'Video', sortedBy: 'you' });
    expect(keep).toMatchObject({ title: 'Harbor', shelf: 'Video', sortedBy: 'you', changed: '2026-12-24T10:00:00.001Z' });
    expect(extra).toBe(null);
  });
  it('the shelf and who put it there go together; the same field on both: the newer', () => {
    expect(both({ shelf: 'Video', sortedBy: 'you' }, { title: 'Harbor' }).keep).toMatchObject({ shelf: 'Video', sortedBy: 'you', title: 'Harbor' });
    expect(both({ title: 'Old' }, { title: 'New' }).keep.title).toBe('New');
  });
  it('photos and captions from both, and a photo taken off stays off', () => {
    const [p, q, r] = ['20261224-080000-aaaa-1-p.jpg', '20261224-080000-aaaa-2-q.jpg', '20261224-080000-aaaa-3-r.jpg'];
    const was = tidy({ ...base, files: [p], captions: { [p]: 'pier' } });
    const { keep } = both({ files: [p, q], captions: { [p]: 'the pier', [q]: 'dusk' } }, { files: [p, r], captions: { [p]: 'pier' } }, was);
    expect(keep.files).toEqual([p, r, q]);
    expect(keep.captions).toEqual({ [p]: 'the pier', [q]: 'dusk' });
    expect(both({ files: [] }, { files: [p, r] }, was).keep.files).toEqual([r]);
    expect(both({ captions: { [p]: 'theirs' } }, { captions: { [p]: 'his' } }, was).keep.captions).toEqual({ [p]: 'his' });
  });
  it('a stage renamed on one side and one added on the other: both', () => {
    const [one, two, three] = [{ name: 'Plan', start: at(1) }, { name: 'Look', start: at(2) }, { name: 'Build', start: at(3) }];
    const project = { ...base, kind: 'project', stages: [one, two] };
    const { keep } = both({ stages: [{ ...one, name: 'What and why' }, two] }, { stages: [one, two, three] }, project);
    expect(keep.stages.map((s) => s.name)).toEqual(['What and why', 'Look', 'Build']);
    expect(both({ stages: [one, two] }, { stages: [one, three] }, { ...project, stages: [one] }).keep.stages).toEqual([one, two, three]); // in the order they began
    expect(both({ stages: [one] }, { stages: [one, { ...two, name: 'The look' }] }, project).keep.stages.map((s) => s.name)).toEqual(['Plan']);
    expect(both({ stages: [{ ...one, name: 'A' }, two] }, { stages: [{ ...one, name: 'B' }, two] }, project).keep.stages[0].name).toBe('B');
  });
  it('nothing the older one changed: the newer as it is', () => {
    const newer = { ...base, title: 'Harbor', changed: at(10) };
    expect(mergeCopies(base, newer, make, base).keep).toBe(newer);
  });
  it('words that can\'t be joined: the older ones on a note of their own, the rest still joined', () => {
    const { keep, extra } = both({ text: 'ONE\ntwo', title: 'T'.repeat(120) }, { text: 'uno\ntwo' });
    expect(keep).toMatchObject({ text: 'uno\ntwo', title: 'T'.repeat(120) });
    expect(extra).toMatchObject({ id: make(), text: 'ONE\ntwo', pinned: false });
    expect(extra.title).toMatch(/^T{107} \(other copy\)$/);
    expect(mergeCopies({ ...base, text: '- [ ] ', changed: at(9) }, { ...base, text: 'x', changed: at(10) }, make).extra.title).toBe('A note (other copy)');
  });
  it('thrown away on one side, written in on the other: it stays', () => {
    expect(both({ binned: at(9) }, { text: 'one\ntwo\nthree\nfour' }).keep.binned).toBe('');
    expect(both({ text: 'one\ntwo\nthree\nfour' }, { binned: at(10) }).keep).toMatchObject({ binned: '', text: 'one\ntwo\nthree\nfour' });
    expect(both({ title: 'Harbor' }, { binned: at(10) }).keep.binned).toBe(at(10));
    expect(both({ binned: at(9) }, { binned: at(10), text: 'x' }).keep.binned).toBe(at(10));
    expect(both({ binned: at(9) }, { title: 'x' }).keep.binned).toBe(at(9));
  });
});

describe('joinSave, knowing the copy he started from', () => {
  const mine = { ...base, title: 'Mine', changed: at(11) };
  const came = { ...base, text: 'one\ntwo\nthree\nfour', changed: at(10) };
  it('joins what came in meanwhile', () => {
    expect(joinSave(mine, came, base.changed, make, base)).toEqual({ keep: { ...mine, text: came.text, changed: '2026-12-24T11:00:00.001Z' }, extra: null });
  });
  it('a copy that is not the one named is not used', () => {
    expect(joinSave({ ...mine, text: 'other' }, came, base.changed, make, { ...base, changed: at(7) }).extra).toMatchObject({ text: came.text });
  });
});
