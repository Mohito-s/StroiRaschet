/**
 * pdfBuilder.ts
 * Программная генерация реального многостраничного файла A4 .pdf (PDF 1.4)
 * прямо в браузере без сторонних библиотек, без внешних шрифтов и с 100% чёткой кириллицей.
 *
 * Как работает:
 *  1) Рисует чистый инженерный бланк A4 (1240×1754 px @ 150 DPI) средствами нативного рендеринга
 *     шрифтов ОС (поддержка любых русских символов, м³, м², ±, №, —) с авторазбиением на страницы.
 *  2) Кодирует каждую страницу в чёткий JPEG и упаковывает в стандартный бинарный PDF 1.4
 *     с точными смещениями xref и форматом страницы ISO A4 (595.28 × 841.89 pt).
 *  3) Работает офлайн (PWA), на ПК, на смартфонах и внутри Telegram / MAX Mini App.
 */

import { SITE_NAME, SITE_URL } from '../../config/site';
import type { SavedCalculation } from '../storage/myHouse';

export interface PdfJpegPage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export interface PdfSpecRow {
  col1: string;
  col2: string;
  col3?: string;
}

export interface SingleEstimatePdfOptions {
  title: string;
  subtitle: string;
  summary: string;
  rows: PdfSpecRow[];
  shareUrl?: string;
  dateStr?: string;
}

const A4_PT_W = 595.28;
const A4_PT_H = 841.89;
const A4_PX_W = 1240;
const A4_PX_H = 1754;

/**
 * Упаковывает массив JPEG-страниц в валидный бинарный документ PDF 1.4.
 * Чистая функция — работает и в браузере, и в Node (Vitest).
 */
export function buildPdfFromJpegPages(pages: PdfJpegPage[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('Cannot build PDF without at least one page.');
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    offset += arr.length;
  };

  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  // Header + binary comment (RFC / PDF 1.4 recommendation for binary streams)
  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // For each page i (0..N-1):
  //   pageObjId    = 3 + i * 3
  //   imgObjId     = 4 + i * 3
  //   contentObjId = 5 + i * 3
  const totalObjects = 2 + pages.length * 3;
  const offsets: number[] = new Array(totalObjects + 1).fill(0);

  const startObj = (id: number) => {
    offsets[id] = offset;
    pushStr(`${id} 0 obj\n`);
  };

  const pageIds = pages.map((_, i) => 3 + i * 3);

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  startObj(2);
  pushStr(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);

  // Page objects
  pages.forEach((page, i) => {
    const pageId = 3 + i * 3;
    const imgId = 4 + i * 3;
    const contentId = 5 + i * 3;

    startObj(pageId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_PT_W} ${A4_PT_H}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    startObj(imgId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
    );
    pushBytes(page.bytes);
    pushStr('\nendstream\nendobj\n');

    const contentStream = `q\n${A4_PT_W} 0 0 ${A4_PT_H} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);
    startObj(contentId);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');
  });

  // Cross-reference table
  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjects; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  // Merge chunks
  const result = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length > 0) lines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break ultra-long tokens (like URLs) safely
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : ['—'];
}

function createA4Canvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = A4_PX_W;
  canvas.height = A4_PX_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4_PX_W, A4_PX_H);
  return { canvas, ctx };
}

const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const MARGIN_X = 76;
const CONTENT_W = A4_PX_W - MARGIN_X * 2;
const FOOTER_Y = A4_PX_H - 96;

function drawHeader(
  ctx: CanvasRenderingContext2D,
  subtitle: string,
  dateStr: string
): number {
  // Top brand stripe
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, A4_PX_W, 14);

  // Brand emblem square
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(MARGIN_X, 46, 46, 46);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X + 11, 70);
  ctx.lineTo(MARGIN_X + 23, 57);
  ctx.lineTo(MARGIN_X + 35, 70);
  ctx.moveTo(MARGIN_X + 16, 68);
  ctx.lineTo(MARGIN_X + 16, 81);
  ctx.lineTo(MARGIN_X + 30, 81);
  ctx.lineTo(MARGIN_X + 30, 68);
  ctx.stroke();

  // Brand text
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 28px ${FONT_SANS}`;
  ctx.fillText(SITE_NAME.toUpperCase(), MARGIN_X + 60, 71);

  ctx.fillStyle = '#475569';
  ctx.font = `500 15px ${FONT_SANS}`;
  ctx.fillText(subtitle, MARGIN_X + 60, 92);

  // Date & host on right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText(`Дата: ${dateStr}`, A4_PX_W - MARGIN_X, 68);
  ctx.fillStyle = '#64748b';
  ctx.font = `500 14px ${FONT_SANS}`;
  ctx.fillText(SITE_URL.replace(/^https?:\/\//, ''), A4_PX_W - MARGIN_X, 90);
  ctx.textAlign = 'left';

  // Divider line
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 112);
  ctx.lineTo(A4_PX_W - MARGIN_X, 112);
  ctx.stroke();

  return 148;
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  pageNum: number,
  totalPages: number,
  shareUrl?: string
): void {
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, FOOTER_Y);
  ctx.lineTo(A4_PX_W - MARGIN_X, FOOTER_Y);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = `500 13px ${FONT_SANS}`;
  ctx.fillText(
    'Справочный инженерный расчёт по СП и ГОСТ. Не заменяет рабочую проектную документацию.',
    MARGIN_X,
    FOOTER_Y + 26
  );

  if (shareUrl) {
    const shortUrl = shareUrl.length > 96 ? `${shareUrl.slice(0, 93)}...` : shareUrl;
    ctx.fillStyle = '#0284c7';
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText(`Ссылка на расчёт: ${shortUrl}`, MARGIN_X, FOOTER_Y + 48);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#334155';
  ctx.font = `700 14px ${FONT_SANS}`;
  ctx.fillText(`Стр. ${pageNum} из ${totalPages}`, A4_PX_W - MARGIN_X, FOOTER_Y + 28);
  ctx.textAlign = 'left';
}

function renderTableDocumentPdf(options: {
  subtitle: string;
  title: string;
  summary: string;
  tableHeaders: [string, string, string?];
  colWidths: [number, number, number?];
  rows: PdfSpecRow[];
  shareUrl?: string;
  dateStr?: string;
}): Uint8Array {
  const dateStr =
    options.dateStr ||
    new Date().toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

  const canvases: HTMLCanvasElement[] = [];
  let { canvas, ctx } = createA4Canvas();
  canvases.push(canvas);
  let y = drawHeader(ctx, options.subtitle, dateStr);

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 30px ${FONT_SANS}`;
  const titleLines = wrapCanvasText(ctx, options.title, CONTENT_W);
  for (const line of titleLines) {
    ctx.fillText(line, MARGIN_X, y);
    y += 38;
  }
  y += 6;

  // Summary highlight box
  if (options.summary) {
    ctx.font = `600 18px ${FONT_SANS}`;
    const summaryLines = wrapCanvasText(ctx, options.summary, CONTENT_W - 44);
    const boxH = Math.max(66, summaryLines.length * 26 + 32);

    ctx.fillStyle = '#f0f9ff';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    ctx.fillRect(MARGIN_X, y, CONTENT_W, boxH);
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, boxH);

    ctx.fillStyle = '#0369a1';
    let sy = y + 32;
    for (const line of summaryLines) {
      ctx.fillText(line, MARGIN_X + 22, sy);
      sy += 26;
    }
    y += boxH + 26;
  }

  const hasCol3 = Boolean(options.tableHeaders[2] && options.colWidths[2]);
  const [w1, w2, w3 = 0] = options.colWidths;

  const drawTableHead = () => {
    const headH = 44;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(MARGIN_X, y, CONTENT_W, headH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, headH);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 15px ${FONT_SANS}`;
    ctx.fillText(options.tableHeaders[0], MARGIN_X + 14, y + 28);
    ctx.fillText(options.tableHeaders[1], MARGIN_X + w1 + 14, y + 28);
    if (hasCol3 && options.tableHeaders[2]) {
      ctx.fillText(options.tableHeaders[2], MARGIN_X + w1 + w2 + 14, y + 28);
    }
    y += headH;
  };

  const nextPage = () => {
    const created = createA4Canvas();
    canvas = created.canvas;
    ctx = created.ctx;
    canvases.push(canvas);
    y = drawHeader(ctx, `${options.subtitle} (продолжение)`, dateStr);
    drawTableHead();
  };

  drawTableHead();

  options.rows.forEach((row, idx) => {
    ctx.font = `600 15px ${FONT_SANS}`;
    const c1Lines = wrapCanvasText(ctx, row.col1, w1 - 24);
    ctx.font = `500 15px ${FONT_SANS}`;
    const c2Lines = wrapCanvasText(ctx, row.col2, w2 - 24);
    const c3Lines = hasCol3 ? wrapCanvasText(ctx, row.col3 || '', w3 - 24) : [];

    const maxLines = Math.max(c1Lines.length, c2Lines.length, c3Lines.length, 1);
    const rowH = Math.max(42, maxLines * 22 + 20);

    if (y + rowH > FOOTER_Y - 24) {
      nextPage();
    }

    // Zebra background
    if (idx % 2 === 1) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
    }

    // Row border & column dividers
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(MARGIN_X, y, CONTENT_W, rowH);
    ctx.beginPath();
    ctx.moveTo(MARGIN_X + w1, y);
    ctx.lineTo(MARGIN_X + w1, y + rowH);
    if (hasCol3) {
      ctx.moveTo(MARGIN_X + w1 + w2, y);
      ctx.lineTo(MARGIN_X + w1 + w2, y + rowH);
    }
    ctx.stroke();

    // Cell text
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 15px ${FONT_SANS}`;
    c1Lines.forEach((line, li) => {
      ctx.fillText(line, MARGIN_X + 14, y + 26 + li * 22);
    });

    ctx.fillStyle = '#1e293b';
    ctx.font = `500 15px ${FONT_SANS}`;
    c2Lines.forEach((line, li) => {
      ctx.fillText(line, MARGIN_X + w1 + 14, y + 26 + li * 22);
    });

    if (hasCol3) {
      ctx.fillStyle = '#475569';
      ctx.font = `500 14px ${FONT_SANS}`;
      c3Lines.forEach((line, li) => {
        ctx.fillText(line, MARGIN_X + w1 + w2 + 14, y + 26 + li * 22);
      });
    }

    y += rowH;
  });

  // Finalize footers on every page
  const totalPages = canvases.length;
  const jpegPages: PdfJpegPage[] = canvases.map((cv, idx) => {
    const pageCtx = cv.getContext('2d')!;
    drawFooter(pageCtx, idx + 1, totalPages, options.shareUrl);
    const dataUrl = cv.toDataURL('image/jpeg', 0.92);
    return {
      bytes: dataUrlToBytes(dataUrl),
      width: A4_PX_W,
      height: A4_PX_H
    };
  });

  return buildPdfFromJpegPages(jpegPages);
}

/**
 * Извлекает структурированные строки результатов из видимой карточки .calculator-result-card
 */
export function extractCalculatorRowsFromDom(root?: HTMLElement | null): PdfSpecRow[] {
  const container =
    root ||
    (typeof document !== 'undefined'
      ? document.querySelector<HTMLElement>('.calculator-result-card, #calculator-result')
      : null);

  if (!container) return [];

  const rows: PdfSpecRow[] = [];
  const seen = new Set<string>();

  const pushRow = (label: string, value: string) => {
    const cleanLabel = label.replace(/\s+/g, ' ').trim();
    const cleanValue = value.replace(/\s+/g, ' ').trim();
    if (!cleanLabel || !cleanValue || cleanLabel === cleanValue) return;
    if (cleanLabel.length > 140 || cleanValue.length > 220) return;
    const sig = `${cleanLabel}::${cleanValue}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    rows.push({ col1: cleanLabel, col2: cleanValue });
  };

  // 1. HTML tables inside result card
  container.querySelectorAll('table tr').forEach((tr) => {
    if (tr.closest('.no-print')) return;
    const cells = Array.from(tr.querySelectorAll('td')).map((td) => td.textContent?.trim() || '');
    if (cells.length >= 2) {
      pushRow(cells[0], cells.slice(1).join(' · '));
    }
  });

  // 2. Key-value flex rows (justify-between with 2 direct children)
  container.querySelectorAll('div, li').forEach((el) => {
    if (el.closest('.no-print') || el.closest('table') || el.closest('button')) return;
    const children = Array.from(el.children).filter(
      (ch) => !ch.classList.contains('no-print') && ch.tagName !== 'BUTTON' && ch.tagName !== 'SVG'
    );
    if (children.length === 2) {
      const hasNestedFlex =
        children[0].querySelectorAll('div, table, button').length > 0 ||
        children[1].querySelectorAll('div, table, button').length > 0;
      if (!hasNestedFlex) {
        pushRow(children[0].textContent || '', children[1].textContent || '');
      }
    }
  });

  return rows.slice(0, 35);
}

/**
 * Генерирует и скачивает/делится PDF-файлом текущего расчёта калькулятора
 */
export async function exportSingleCalculatorPdf(options: SingleEstimatePdfOptions): Promise<void> {
  const rows =
    options.rows.length > 0
      ? options.rows
      : [{ col1: options.subtitle || 'Итоговый расчёт', col2: options.summary }];

  const pdfBytes = renderTableDocumentPdf({
    subtitle: `${options.subtitle} · Инженерный бланк`,
    title: options.title,
    summary: options.summary,
    tableHeaders: ['Показатель / материал', 'Расчётное значение'],
    colWidths: [Math.round(CONTENT_W * 0.56), CONTENT_W - Math.round(CONTENT_W * 0.56)],
    rows,
    shareUrl: options.shareUrl,
    dateStr: options.dateStr
  });

  const dateSlug = new Date().toISOString().slice(0, 10);
  await deliverPdfFile(pdfBytes, `stroyraschet_${dateSlug}.pdf`, options.title);
}

/**
 * Генерирует и скачивает/делится многостраничным PDF сводной сметы «Мой дом»
 */
export async function exportMyHousePdf(calculations: SavedCalculation[]): Promise<void> {
  if (calculations.length === 0) return;

  const rows: PdfSpecRow[] = calculations.map((calc, idx) => ({
    col1: `${idx + 1}. ${calc.title}\n(${calc.calcName})`,
    col2: calc.summary,
    col3: calc.date
  }));

  const w1 = Math.round(CONTENT_W * 0.34);
  const w3 = 160;
  const w2 = CONTENT_W - w1 - w3;

  const pdfBytes = renderTableDocumentPdf({
    subtitle: 'Сводная смета объекта «Мой дом» (СП / ГОСТ)',
    title: `Сводная строительная смета (${calculations.length} поз.)`,
    summary: `Сформировано в сервисе ${SITE_NAME}. В документе собраны все сохранённые расчёты объекта из раздела «Мой дом».`,
    tableHeaders: ['№ и этап / расчёт', 'Объёмы и материалы', 'Дата'],
    colWidths: [w1, w2, w3],
    rows,
    shareUrl: SITE_URL
  });

  const dateSlug = new Date().toISOString().slice(0, 10);
  await deliverPdfFile(pdfBytes, `stroyraschet_moy_dom_${dateSlug}.pdf`, 'Сводная смета «Мой дом»');
}

async function deliverPdfFile(
  pdfBytes: Uint8Array,
  filename: string,
  shareTitle: string
): Promise<void> {
  const safeBuffer = new Uint8Array(pdfBytes.length);
  safeBuffer.set(pdfBytes);
  const blob = new Blob([safeBuffer], { type: 'application/pdf' });

  // На мобильных и внутри Mini App пробуем нативный Share файла (сразу в Telegram/WhatsApp), если поддерживается
  const isTouchDevice =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || Boolean(document.documentElement.getAttribute('data-miniapp')));

  if (isTouchDevice && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: shareTitle, files: [file] });
        return;
      }
    } catch (err) {
      // Если пользователь сам отменил окно «Поделиться», не дублируем скачивание
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }

  // Классическое надёжное скачивание .pdf файла
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
