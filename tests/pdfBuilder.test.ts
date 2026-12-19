import { describe, it, expect } from 'vitest';
import { buildPdfFromJpegPages } from '../src/lib/export/pdfBuilder';

describe('Programmatic A4 PDF 1.4 binary builder', () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);

  it('builds a valid single-page A4 PDF with exact xref byte offsets', () => {
    const pdf = buildPdfFromJpegPages([{ bytes: fakeJpeg, width: 1240, height: 1754 }]);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('/Count 1');

    // Verify startxref points directly to "xref\n"
    const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
    expect(startXrefMatch).not.toBeNull();
    const xrefPos = Number(startXrefMatch![1]);
    expect(text.slice(xrefPos, xrefPos + 5)).toBe('xref\n');

    // Verify every object offset in xref points to exact "<id> 0 obj"
    const xrefEntries = Array.from(text.slice(xrefPos).matchAll(/^(\d{10}) 00000 n $/gm));
    expect(xrefEntries.length).toBe(5); // 1 Catalog, 2 Pages, 3 Page, 4 Image, 5 Content
    xrefEntries.forEach((entry, idx) => {
      const objPos = Number(entry[1]);
      expect(text.slice(objPos, objPos + 12)).toContain(`${idx + 1} 0 obj`);
    });
  });

  it('builds valid multi-page A4 PDFs with accurate Kids and object count', () => {
    const pdf = buildPdfFromJpegPages([
      { bytes: fakeJpeg, width: 1240, height: 1754 },
      { bytes: fakeJpeg, width: 1240, height: 1754 },
      { bytes: fakeJpeg, width: 1240, height: 1754 }
    ]);
    const text = new TextDecoder('latin1').decode(pdf);

    expect(text).toContain('/Count 3');
    expect(text).toContain('/Kids [3 0 R 6 0 R 9 0 R]');
    expect(text).toContain('/Size 12');
  });

  it('throws on empty page list', () => {
    expect(() => buildPdfFromJpegPages([])).toThrow();
  });
});
