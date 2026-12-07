// A CAPTION ON A PHOTO (Starky, 2026-12-07: "allow the user to put a caption on it, something relating directly to
// it"). Made-up notes only.
import { describe, it, expect } from 'vitest';
import { MOST_CAPTION, numberOf, tidyCaptions, captionsFromHead, captionLines, captionOf, withCaption, photosToCaption,
  captionWords, captionFieldHtml } from '../../ui/logic/captions.mjs';
import { readScrap, writeScrap, tidy } from '../../ui/logic/scrap-format.mjs';
import { cardFilesHtml, noteFilesHtml } from '../../ui/logic/attachments.mjs';
import { matches } from '../../ui/logic/search.mjs';
import { scrapHtml } from '../../ui/logic/scrap-html.mjs';
import { cardHtml } from '../../ui/logic/card-html.mjs';
import { askHtml } from '../../ui/logic/ask-html.mjs';

const ID = '20261207-101500-abcd';
const PIER = `${ID}-1-pier.jpg`;
const ROLL = `${ID}-2-roll.jpg`;
const PDF = `${ID}-3-call-sheet.pdf`;
const NOW = '2026-12-07T10:20:00.000Z';
const note = (over = {}) => tidy({ id: ID, text: 'Made-up beach shoot', files: [PIER, ROLL, PDF], ...over });

describe('numberOf', () => {
  it("reads a stored file's number on its note", () => {
    expect(numberOf(PIER)).toBe(1);
    expect(numberOf(`${ID}-12-x.jpg`)).toBe(12);
  });
  it('is 0 for a name without one, an empty name or nothing', () => {
    expect(numberOf('pier.jpg')).toBe(0);
    expect(numberOf('')).toBe(0);
    expect(numberOf(undefined)).toBe(0);
  });
});

describe('tidyCaptions', () => {
  it('keeps one line per file on the note, cut to the longest caption', () => {
    const got = tidyCaptions({ [PIER]: 'At the pier\nat dusk', [ROLL]: 'x'.repeat(300) }, [PIER, ROLL]);
    expect(got[PIER]).toBe('At the pier at dusk');
    expect(got[ROLL]).toHaveLength(MOST_CAPTION);
  });
  it('drops captions for files not on the note, and empty ones', () => {
    expect(tidyCaptions({ [PIER]: '  ', [ROLL]: 'kept', 'other.jpg': 'gone' }, [PIER, ROLL])).toEqual({ [ROLL]: 'kept' });
  });
  it('gives an empty set for nothing, a string or no files', () => {
    expect(tidyCaptions(undefined, [PIER])).toEqual({});
    expect(tidyCaptions('words', [PIER])).toEqual({});
    expect(tidyCaptions({ [PIER]: 'x' })).toEqual({});
  });
  it('a header marker at the start cannot end the header', () => {
    expect(tidyCaptions({ [PIER]: '--- sneaky' }, [PIER])[PIER]).toBe('sneaky');
  });
});

describe('captionsFromHead', () => {
  it('joins caption_N to the file with that number', () => {
    expect(captionsFromHead({ caption_2: 'The second roll', id: ID }, [PIER, ROLL])).toEqual({ [ROLL]: 'The second roll' });
  });
  it('leaves out a caption with no file of that number, and odd keys', () => {
    expect(captionsFromHead({ caption_9: 'lost', caption_x: 'odd', captions_1: 'odd' }, [PIER])).toEqual({});
  });
  it('gives an empty set for no header or no files', () => {
    expect(captionsFromHead(undefined, [PIER])).toEqual({});
    expect(captionsFromHead({ caption_1: 'x' })).toEqual({});
  });
});

describe('captionLines', () => {
  it('one header line per captioned file, in the order of the files', () => {
    const s = note({ captions: { [ROLL]: 'Second', [PIER]: 'First' } });
    expect(captionLines(s)).toEqual([['caption_1', 'First'], ['caption_2', 'Second']]);
  });
  it('none for a note with no captions, or nothing', () => {
    expect(captionLines(note())).toEqual([]);
    expect(captionLines(undefined)).toEqual([]);
  });
  it('none for a file without a number, or an empty caption', () => {
    expect(captionLines({ files: ['pier.jpg', PIER], captions: { 'pier.jpg': 'x', [PIER]: ' ' } })).toEqual([]);
  });
});

describe('a caption in the note file', () => {
  it('is written under files as caption_N and read back the same', () => {
    const s = note({ captions: { [ROLL]: 'After the rain: wet sand' } });
    const text = writeScrap(s);
    expect(text).toContain(`files: ${PIER}, ${ROLL}, ${PDF}\ncaption_2: "After the rain: wet sand"\nsticker:`);
    expect(readScrap(text).captions).toEqual({ [ROLL]: 'After the rain: wet sand' });
  });
  it('a note with no captions writes no caption lines and reads back none', () => {
    const text = writeScrap(note());
    expect(text).not.toContain('caption_');
    expect(readScrap(text).captions).toEqual({});
  });
  it('a caption whose photo was taken off is left out of the file', () => {
    const s = { ...note({ captions: { [PIER]: 'Gone' } }), files: [ROLL] };
    expect(writeScrap(s)).not.toContain('caption_');
  });
  it('a file with no header has no captions', () => {
    expect(readScrap('Just words', ID).captions).toEqual({});
  });
});

describe('captionOf and withCaption', () => {
  it('sets, changes and takes off a caption', () => {
    const one = withCaption(note(), PIER, ' At the pier ', NOW);
    expect(captionOf(one, PIER)).toBe('At the pier');
    expect(one.changed).toBe(NOW);
    const two = withCaption(one, PIER, 'At the old pier', NOW);
    expect(captionOf(two, PIER)).toBe('At the old pier');
    const off = withCaption(two, PIER, '   ', NOW);
    expect(off.captions).toEqual({});
  });
  it('leaves the note as it is when nothing changes, or the file is not on it', () => {
    const s = note({ captions: { [PIER]: 'Same' } });
    expect(withCaption(s, PIER, 'Same', NOW)).toBe(s);
    expect(withCaption(s, 'other.jpg', 'x', NOW)).toBe(s);
    expect(withCaption(null, PIER, 'x', NOW)).toBe(null);
  });
  it('works on a note made before captions (none yet)', () => {
    const s = { id: ID, text: 'x', files: [PIER] };
    expect(withCaption(s, PIER, 'New', NOW).captions).toEqual({ [PIER]: 'New' });
    expect(withCaption(s, PIER, '', NOW)).toBe(s);
    expect(captionOf(s, PIER)).toBe('');
    expect(captionOf(undefined, PIER)).toBe('');
  });
});

describe('photosToCaption', () => {
  it('offers the photos just added to a note that already had words', () => {
    const before = note({ files: [PDF] });
    expect(photosToCaption(before, note())).toEqual([PIER, ROLL]);
  });
  it('offers nothing to a note with no words of its own', () => {
    expect(photosToCaption(note({ text: '  ', files: [] }), note())).toEqual([]);
  });
  it('leaves out files that are not photos, and ones already there', () => {
    expect(photosToCaption(note({ files: [PIER] }), note())).toEqual([ROLL]);
    expect(photosToCaption(note(), note())).toEqual([]);
    expect(photosToCaption(note({ files: [] }), { files: [PDF] })).toEqual([]);
  });
  it('is empty for nothing', () => {
    expect(photosToCaption(undefined, undefined)).toEqual([]);
    expect(photosToCaption({ text: 'x' }, undefined)).toEqual([]);
    expect(photosToCaption({ text: 'x' }, { files: [PIER] })).toEqual([PIER]);
  });
});

describe('captionWords and search', () => {
  it('every caption, for search', () => {
    expect(captionWords(note({ captions: { [PIER]: 'pier', [ROLL]: 'roll' } }))).toBe('pier roll');
    expect(captionWords({})).toBe('');
    expect(captionWords(undefined)).toBe('');
  });
  it("a note is found by a word in a photo's caption", () => {
    const s = note({ captions: { [ROLL]: 'Lighthouse at dusk' } });
    expect(matches(s, 'lighthouse')).toBe(true);
    expect(matches(note(), 'lighthouse')).toBe(false);
    expect(matches({ ...note(), captions: undefined }, 'beach')).toBe(true);
  });
});

describe('captionFieldHtml', () => {
  it('a box with the caption in it, named for its photo', () => {
    const html = captionFieldHtml(note({ captions: { [PIER]: 'Tom & Ana' } }), PIER);
    expect(html).toContain('class="file-caption"');
    expect(html).toContain(`data-caption="${PIER}"`);
    expect(html).toContain('aria-label="Caption for pier.jpg"');
    expect(html).toContain('placeholder="Add a caption"');
    expect(html).toContain(`maxlength="${MOST_CAPTION}"`);
    expect(html).toContain('>Tom &amp; Ana</textarea>');
  });
  it('an empty box on a note with words', () => {
    expect(captionFieldHtml(note(), ROLL)).toContain('></textarea>');
  });
  it('nothing on a note of only a photo, unless it already has a caption', () => {
    expect(captionFieldHtml(note({ text: '' }), PIER)).toBe('');
    expect(captionFieldHtml(note({ text: '', captions: { [PIER]: 'Kept' } }), PIER)).toContain('Kept');
    expect(captionFieldHtml(undefined, PIER)).toBe('');
  });
});

describe('captions on the card and in the open note', () => {
  it("the card shows the first photo's caption under it", () => {
    const html = cardHtml(note({ captions: { [PIER]: 'At the pier' } }), Date.parse(NOW));
    expect(html).toContain('<img class="card-photo"');
    expect(html).toContain('<p class="card-caption">At the pier</p>');
  });
  it('no caption line on a card without one, or for a photo that is not first', () => {
    expect(cardHtml(note(), Date.parse(NOW))).not.toContain('card-caption');
    expect(cardHtml(note({ captions: { [ROLL]: 'Second' } }), Date.parse(NOW))).not.toContain('card-caption');
    expect(cardFilesHtml(note({ captions: { [PIER]: 'x' } }))).not.toContain('card-caption'); // no caption reader given
  });
  it('the open note has a caption box under each photo, none under other files', () => {
    const html = scrapHtml(note(), {});
    expect(html.match(/class="file-caption"/g)).toHaveLength(2);
    expect(noteFilesHtml(note())).not.toContain('file-caption'); // no caption box asked for
  });
});

describe('the popup with a photo', () => {
  it('shows the photo above the question', () => {
    const html = askHtml({ title: 'Add a caption to this photo?', photo: PIER });
    expect(html).toContain(`<img class="ask-photo" data-file="${PIER}" alt="">`);
    expect(html.indexOf('ask-photo')).toBeLessThan(html.indexOf('<h2'));
  });
  it('a one-line box with its own longest length answers on Return', () => {
    const html = askHtml({ field: { most: 200, oneLine: true } });
    expect(html).toContain('rows="1" maxlength="200" data-one-line=""');
  });
  it('a box keeps 500 letters and three rows unless told, and never more than 500', () => {
    expect(askHtml({ field: {} })).toContain('rows="3" maxlength="500" placeholder');
    expect(askHtml({ field: { most: 9000 } })).toContain('maxlength="500"');
    expect(askHtml({ field: { most: 'lots' } })).toContain('maxlength="500"');
    expect(askHtml({ field: { most: -4 } })).toContain('maxlength="1"');
    expect(askHtml({})).not.toContain('ask-photo');
  });
});
