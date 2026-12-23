// PHONE: A PROJECT UPDATE FROM THE GREEN BOX (handoff 27). The caption says where it lands, the words join a title typed
// first, the Stages list marks project updates with a small solid diamond, and the phone's Stages screen has New stage
// beside its heading. Made-up projects only.
import { describe, it, expect } from 'vitest';
import { updateCaption } from '../../ui/logic/stage-html.mjs';
import { updateCaption as fromHead } from '../../ui/logic/project-html.mjs';
import { updateWords } from '../../ui/logic/jot.mjs';
import { diamondSvg } from '../../ui/logic/dots.mjs';
import { stageColumnHtml } from '../../ui/logic/stage-column-html.mjs';
import { addUpdate } from '../../ui/logic/page-log.mjs';
import { tidy } from '../../ui/logic/scrap-format.mjs';

const project = (over = {}) => tidy({ id: '20261201-100000-proj', kind: 'project', title: 'Made-up noise', made: '2026-12-01T10:00:00.000Z', ...over });

describe('updateCaption', () => {
  const two = project({ stages: 'Idea 2026-12-01T10:00:00.000Z; Creating the MCHN 2026-12-09T10:00:00.000Z' });
  it('names the stage he is on', () => {
    expect(updateCaption(two, 1)).toBe('Project update · lands in Creating the MCHN');
    expect(updateCaption(two)).toBe('Project update · lands in Idea');
  });
  it('a project with no stages: Started', () => expect(updateCaption(project())).toBe('Project update · lands in Started'));
  it('the project head passes it on', () => {
    expect(fromHead).toBe(updateCaption);
  });
  it('nothing given still reads', () => {
    expect(updateCaption(null)).toBe('Project update · lands in Started');
    expect(updateCaption(undefined)).toBe('Project update · lands in Started');
  });
});

describe('updateWords', () => {
  it('the body alone', () => {
    expect(updateWords('', 'booked the studio for the 19th')).toBe('booked the studio for the 19th');
  });
  it('a title typed before Update was on starts the words', () => {
    expect(updateWords(' Studio ', 'booked for the 19th\n')).toBe('Studio\nbooked for the 19th');
    expect(updateWords('Studio booked', '')).toBe('Studio booked');
  });
  it('nothing, or bad input, is no words', () => {
    expect(updateWords('', '')).toBe('');
    expect(updateWords(undefined, null)).toBe('');
    expect(updateWords('  ', ' \n ')).toBe('');
  });
});

describe('diamondSvg', () => {
  it('a small solid diamond, 12 unless told', () => {
    expect(diamondSvg()).toContain('width="12" height="12"');
    expect(diamondSvg(14)).toContain('width="14" height="14"');
    expect(diamondSvg()).toContain('fill="currentColor"');
    expect(diamondSvg()).toContain('aria-hidden="true"');
  });
});

describe('the Stages list and screen', () => {
  const withUpdate = project({ text: addUpdate('', { words: 'Made-up: booked the studio' }, new Date(Date.UTC(2026, 11, 21, 18, 0)), 0) });
  it('a project update carries the diamond, a page update its ring', () => {
    const html = stageColumnHtml(withUpdate, [withUpdate]);
    expect(html).toContain(`<li class="sc-row sc-own">${diamondSvg(12)}<textarea`);
    expect(html).toContain('Made-up: booked the studio');
  });
  it('New stage ends the switch, over the bar', () => {
    const html = stageColumnHtml(withUpdate, [withUpdate]);
    expect(html).toContain('aria-label="Stages"><h3 class="sh">Stages</h3><ol class="sc-switch">');
    expect(html.indexOf('data-stage-add')).toBeGreaterThan(html.indexOf('</ol>'));
    expect(html.indexOf('data-stage-add')).toBeLessThan(html.indexOf('plog-words'));
  });
});
