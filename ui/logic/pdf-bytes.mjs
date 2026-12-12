// A PDF FROM PICTURES OF ITS PAGES: each page is a JPEG (drawn by ui/components/share-draw.js), set full size on an
// A4 page. A PDF is plain text around the picture bytes, so this writes it by hand: no library, nothing to download.
// Pure: JPEG bytes in, the PDF's bytes out.

export const A4 = Object.freeze({ width: 595.28, height: 841.89 }); // in PDF points (1/72 inch)

const latin = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);

// pages: [{ jpeg: Uint8Array, width, height }] (the picture's pixels). size: the page in points (A4 unless told).
export function pdfOf(pages, size = A4) {
  if (!Array.isArray(pages) || !pages.length) throw new Error('A PDF needs at least one page.');
  for (const p of pages) {
    if (!(p?.jpeg instanceof Uint8Array) || !p.jpeg.length || !(p.width > 0 && p.height > 0)) throw new Error('Each page needs its picture.');
  }
  const parts = [];
  const offsets = [];
  let length = 0;
  const add = (bytes) => { parts.push(bytes); length += bytes.length; };
  const object = (number, head, stream) => {
    offsets[number] = length;
    add(latin(`${number} 0 obj\n${head}\n`));
    if (stream) { add(latin('stream\n')); add(stream); add(latin('\nendstream\n')); }
    add(latin('endobj\n'));
  };
  const w = size.width.toFixed(2);
  const h = size.height.toFixed(2);
  // 1 the catalog, 2 the page list, then three objects per page: the page, its picture, and what draws it.
  const pageNumbers = pages.map((_, i) => 3 + i * 3);
  add(latin('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Kids [${pageNumbers.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pages.forEach((p, i) => {
    const n = pageNumbers[i];
    const draw = latin(`q ${w} 0 0 ${h} 0 0 cm /P Do Q`);
    object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    object(n + 1, `<< /Type /XObject /Subtype /Image /Width ${Math.round(p.width)} /Height ${Math.round(p.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
    object(n + 2, `<< /Length ${draw.length} >>`, draw);
  });
  const count = 3 + pages.length * 3;
  const xref = length;
  const rows = ['0000000000 65535 f \n'];
  for (let n = 1; n < count; n += 1) rows.push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  add(latin(`xref\n0 ${count}\n${rows.join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
