import { describe, it, expect } from 'vitest';
import { FILES, MOST_BYTES, MOST_FILES, LONG_SIDE, safeName, isFileName, extOf, isImage, typeOf, pathOfFile, shownName, nextNumber,
  storedName, fitSize, checkFile, withFile, withoutFile, filesTitle, cardFilesHtml, noteFilesHtml, pickedHtml } from '../../ui/logic/attachments.mjs';

const ID = '20261206-191000-abcd';
const note = (files = []) => ({ id: ID, files, changed: '2026-12-06T19:10:00.000Z' });
const NOW = '2026-12-06T19:20:00.000Z';

describe('safeName', () => {
  it('lower case, dashes for spaces and odd letters, keeps the extension', () => {
    expect(safeName('Beach Day #2.JPG')).toBe('beach-day-2.jpg');
    expect(safeName('Café menu.pdf')).toBe('cafe-menu.pdf');
  });
  it('drops any folder in front of the name', () => {
    expect(safeName('/Users/x/Desktop/plan.pdf')).toBe('plan.pdf');
    expect(safeName('C:\\docs\\plan.pdf')).toBe('plan.pdf');
    expect(safeName('../../etc/passwd')).toBe('passwd');
  });
  it('never starts or ends with a dot or dash, and never has two dots together', () => {
    expect(safeName('.hidden')).toBe('hidden');
    expect(safeName('a..b.txt')).toBe('a.b.txt');
    expect(safeName('--x--')).toBe('x');
  });
  it('a name with nothing safe in it, or nothing at all, is "file"', () => {
    expect(safeName('###')).toBe('file');
    expect(safeName('')).toBe('file');
    expect(safeName(undefined)).toBe('file');
    expect(safeName('-.pdf')).toBe('pdf');
    expect(safeName('é.pdf')).toBe('e.pdf');
  });
  it('a very long name is cut, its extension kept', () => {
    const got = safeName(`${'a'.repeat(200)}.pdf`);
    expect(got).toBe(`${'a'.repeat(50)}.pdf`);
    expect(safeName('b'.repeat(200))).toBe('b'.repeat(60));
  });
});

describe('stored names', () => {
  it('isFileName takes only id-number-name', () => {
    expect(isFileName(`${ID}-1-beach.jpg`)).toBe(true);
    expect(isFileName('beach.jpg')).toBe(false);
    expect(isFileName(`${ID}-1-../x`)).toBe(false);
    expect(isFileName(`${ID}-1-a..b`)).toBe(false);
    expect(isFileName(`${ID}-1-Beach.jpg`)).toBe(false);
    expect(isFileName(null)).toBe(false);
    expect(isFileName(42)).toBe(false);
  });
  it('extOf, isImage, typeOf', () => {
    expect(extOf('a.JPEG')).toBe('jpeg');
    expect(extOf('noext')).toBe('');
    expect(extOf(undefined)).toBe('');
    expect(isImage('x.png')).toBe(true);
    expect(isImage('x.pdf')).toBe(false);
    expect(typeOf('x.jpg')).toBe('image/jpeg');
    expect(typeOf('x.pdf')).toBe('application/pdf');
    expect(typeOf('x.zzz')).toBe('application/octet-stream');
  });
  it('the path beside the notes, and the name he sees', () => {
    expect(FILES).toBe('stkrs/files');
    expect(pathOfFile(`${ID}-1-a.jpg`)).toBe(`stkrs/files/${ID}-1-a.jpg`);
    expect(shownName(`${ID}-12-call-sheet.pdf`)).toBe('call-sheet.pdf');
    expect(shownName('plain.pdf')).toBe('plain.pdf');
    expect(shownName(undefined)).toBe('');
  });
  it('nextNumber counts past the highest in use', () => {
    expect(nextNumber(note())).toBe(1);
    expect(nextNumber(note([`${ID}-1-a.jpg`, `${ID}-7-b.jpg`]))).toBe(8);
    expect(nextNumber({})).toBe(1);
    expect(nextNumber(null)).toBe(1);
    expect(nextNumber(note(['odd']))).toBe(1);
  });
  it('storedName: the note, the number, the safe name; a photo made smaller ends .jpg', () => {
    expect(storedName(note(), 'Beach Day.HEIC', { asJpeg: true })).toBe(`${ID}-1-beach-day.jpg`);
    expect(storedName(note([`${ID}-1-a.jpg`]), 'Plan.pdf')).toBe(`${ID}-2-plan.pdf`);
    expect(storedName(note(), 'x.pdf', { number: 5 })).toBe(`${ID}-5-x.pdf`);
    expect(storedName(note(), '.png', { asJpeg: true })).toBe(`${ID}-1-png.jpg`);
    expect(isFileName(storedName(note(), '../../evil name?.exe'))).toBe(true);
  });
});

describe('fitSize', () => {
  it('a big photo comes down to 2000 on its long side, keeping its shape', () => {
    expect(fitSize(4032, 3024)).toEqual({ width: LONG_SIDE, height: 1500 });
    expect(fitSize(3024, 4032)).toEqual({ width: 1500, height: 2000 });
  });
  it('a small one stays as it is', () => expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 }));
  it('a size of its own, and bad numbers read as 1', () => {
    expect(fitSize(1000, 500, 100)).toEqual({ width: 100, height: 50 });
    expect(fitSize(0, undefined)).toEqual({ width: 1, height: 1 });
    expect(fitSize(10000, 1)).toEqual({ width: 2000, height: 1 });
  });
});

describe('checkFile', () => {
  it('a file with something in it, under 20 MB, is fine', () => expect(checkFile({ size: 1000, name: 'a.jpg' })).toEqual({ ok: true }));
  it('empty or too big says why, by name', () => {
    expect(checkFile({ size: 0, name: 'a.jpg' })).toEqual({ ok: false, why: 'a.jpg is empty.' });
    expect(checkFile({ size: MOST_BYTES + 1, name: 'film.mov' }).why).toBe('film.mov is over 20 MB, too big to keep here.');
    expect(checkFile({ size: MOST_BYTES })).toEqual({ ok: true });
    expect(checkFile().why).toBe('That file is empty.');
    expect(checkFile({ size: MOST_BYTES + 1 }).why).toMatch(/^That file is over/);
  });
  it('a note already holding 20 files takes no more', () => {
    const full = note(Array.from({ length: MOST_FILES }, (_, i) => `${ID}-${i + 1}-f.txt`));
    expect(checkFile({ size: 5, name: 'a' }, full)).toEqual({ ok: false, why: 'A note holds 20 files at most.' });
  });
});

describe('withFile and withoutFile', () => {
  const A = `${ID}-1-a.jpg`;
  it('adds a file once, and marks the change', () => {
    const got = withFile(note(), A, NOW);
    expect(got.files).toEqual([A]);
    expect(got.changed).toBe(NOW);
    expect(withFile(got, A, 'later')).toBe(got);
    expect(withFile({ id: ID }, A, NOW).files).toEqual([A]);
  });
  it('never adds a name that is not a stored name', () => {
    const n = note();
    expect(withFile(n, '../x', NOW)).toBe(n);
  });
  it('takes one off, and leaves a note without it as it is', () => {
    expect(withoutFile(note([A, `${ID}-2-b.pdf`]), A, NOW)).toMatchObject({ files: [`${ID}-2-b.pdf`], changed: NOW });
    const n = note();
    expect(withoutFile(n, A, NOW)).toBe(n);
    const bare = { id: ID };
    expect(withoutFile(bare, A, NOW)).toBe(bare);
  });
});

describe('the title of a note with only files', () => {
  it('"Photo" for a photo first, else the file\'s own name, else nothing', () => {
    expect(filesTitle(note([`${ID}-1-a.jpg`]))).toBe('Photo');
    expect(filesTitle(note([`${ID}-1-plan.pdf`, `${ID}-2-a.jpg`]))).toBe('plan.pdf');
    expect(filesTitle(note())).toBe('');
    expect(filesTitle(null)).toBe('');
  });
});

describe('the markup', () => {
  const photo = `${ID}-1-beach.jpg`;
  const pdf = `${ID}-2-call-sheet.pdf`;
  const txt = `${ID}-3-list.txt`;
  it('a card: the first photo in a fixed box, then the other file by name', () => {
    expect(cardFilesHtml(note([pdf, photo]))).toBe(`<img class="card-photo" data-file="${photo}" alt=""><p class="card-files"><span class="file-name">call-sheet.pdf</span></p>`);
  });
  it('a card with no photo, with many files, and with none', () => {
    expect(cardFilesHtml(note([pdf]))).toBe('<p class="card-files"><span class="file-name">call-sheet.pdf</span></p>');
    expect(cardFilesHtml(note([photo, pdf, txt]))).toContain('<span class="file-name">2 more files</span>');
    expect(cardFilesHtml(note([photo]))).toBe(`<img class="card-photo" data-file="${photo}" alt="">`);
    expect(cardFilesHtml(note())).toBe('');
    expect(cardFilesHtml({})).toBe('');
  });
  it('the open note: each photo and file, each with Remove', () => {
    const html = noteFilesHtml(note([photo, pdf]));
    expect(html.startsWith('<ul class="note-files" aria-label="Photos and files">')).toBe(true);
    expect(html).toContain(`<li class="note-file is-photo"><a class="file-open" data-file="${photo}" target="_blank" rel="noopener"><img data-file="${photo}" alt="beach.jpg"></a>`);
    expect(html).toContain(`<li class="note-file"><a class="file-open" data-file="${pdf}" target="_blank" rel="noopener"><span class="file-name">call-sheet.pdf</span></a>`);
    expect(html).toContain(`data-act="unfile" data-file="${pdf}" aria-label="Remove call-sheet.pdf">Remove</button>`);
    expect(noteFilesHtml(note())).toBe('');
    expect(noteFilesHtml(null)).toBe('');
  });
  it('the files picked under the jot bar, each with a way off, escaped', () => {
    expect(pickedHtml([{ name: 'a<b>.jpg' }, { name: 'c.pdf' }])).toBe('<span class="picked">a&lt;b&gt;.jpg<button type="button" data-unpick="0" aria-label="Take off a&lt;b&gt;.jpg">×</button></span><span class="picked">c.pdf<button type="button" data-unpick="1" aria-label="Take off c.pdf">×</button></span>');
    expect(pickedHtml([])).toBe('');
    expect(pickedHtml(undefined)).toBe('');
  });
});
