/**
 * generate-og-covers.ts
 * Генерация уникальных Open Graph / RSS / соцсетевых обложек (PNG 1200×630)
 * для каждой статьи из src/data/articles.ts с помощью встроенного sharp.
 *
 * Запуск:
 *   npm run og:generate
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ARTICLES_LIST, type ArticleItem } from '../src/data/articles';
import { SITE_NAME, SITE_URL } from '../src/config/site';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'og');

function escapeSvg(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapText(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  if (lines.length < maxLines && current) {
    const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const remaining = words.slice(usedWords).join(' ');
    if (remaining.length > maxCharsPerLine + 2) {
      const cut = remaining.slice(0, maxCharsPerLine - 1);
      const lastSpace = cut.lastIndexOf(' ');
      const cleanCut = lastSpace > maxCharsPerLine * 0.5 ? cut.slice(0, lastSpace) : cut;
      lines.push(`${cleanCut.replace(/[,.;:—–-]+$/, '').trimEnd()}…`);
    } else if (remaining) {
      lines.push(remaining);
    }
  }

  return lines.slice(0, maxLines);
}

const CATEGORY_ACCENTS: Record<string, { primary: string; secondary: string }> = {
  fundament: { primary: '#06b6d4', secondary: '#38bdf8' },
  steny: { primary: '#f59e0b', secondary: '#fbbf24' },
  krovlya: { primary: '#10b981', secondary: '#34d399' },
  otdelka: { primary: '#a855f7', secondary: '#c084fc' },
  inzheneriya: { primary: '#3b82f6', secondary: '#60a5fa' }
};

function buildArticleSvg(article: ArticleItem): string {
  const colors = CATEGORY_ACCENTS[article.category] || { primary: '#06b6d4', secondary: '#10b981' };
  const titleLines = wrapText(article.title, 34, 3);
  const summaryLines = wrapText(article.summary, 66, 2);
  const domainHost = SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');

  const titleStartY = titleLines.length === 3 ? 250 : 272;
  const titleTspans = titleLines
    .map(
      (line, idx) =>
        `<text x="72" y="${titleStartY + idx * 62}" fill="#f8fafc" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="48" font-weight="700">${escapeSvg(line)}</text>`
    )
    .join('\n  ');

  const summaryStartY = titleStartY + titleLines.length * 62 + 24;
  const summaryTspans = summaryLines
    .map(
      (line, idx) =>
        `<text x="72" y="${summaryStartY + idx * 32}" fill="#94a3b8" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="400">${escapeSvg(line)}</text>`
    )
    .join('\n  ');

  const normLabel = escapeSvg(article.normCode);
  const catLabel = escapeSvg(article.categoryLabel.toUpperCase());
  const normWidth = Math.max(180, Math.min(460, article.normCode.length * 13 + 44));
  const catX = 72 + normWidth + 16;
  const catWidth = Math.max(140, article.categoryLabel.length * 13 + 38);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050a14"/>
      <stop offset="55%" stop-color="#0a1628"/>
      <stop offset="100%" stop-color="#0f233c"/>
    </linearGradient>
    <radialGradient id="glow" cx="85%" cy="18%" r="55%">
      <stop offset="0%" stop-color="${colors.primary}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${colors.primary}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${colors.primary}" stroke-opacity="0.09" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <!-- Frame -->
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="${colors.primary}" stroke-opacity="0.28" stroke-width="2"/>
  <rect x="72" y="72" width="12" height="12" rx="3" fill="${colors.primary}"/>
  <text x="98" y="84" fill="${colors.secondary}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" letter-spacing="2">ИНЖЕНЕРНЫЙ РАЗБОР ПО СП И ГОСТ</text>

  <!-- Norm & Category Pills -->
  <rect x="72" y="118" width="${normWidth}" height="44" rx="22" fill="${colors.primary}" fill-opacity="0.14" stroke="${colors.primary}" stroke-opacity="0.55" stroke-width="1.5"/>
  <text x="${72 + Math.round(normWidth / 2)}" y="147" text-anchor="middle" fill="${colors.secondary}" font-family="DejaVu Sans Mono, Consolas, monospace" font-size="20" font-weight="700">${normLabel}</text>

  <rect x="${catX}" y="118" width="${catWidth}" height="44" rx="22" fill="#ffffff" fill-opacity="0.05" stroke="#94a3b8" stroke-opacity="0.35" stroke-width="1.5"/>
  <text x="${catX + Math.round(catWidth / 2)}" y="147" text-anchor="middle" fill="#cbd5e1" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="700">${catLabel}</text>

  <!-- Title -->
  ${titleTspans}

  <!-- Summary -->
  ${summaryTspans}

  <!-- Divider -->
  <line x1="72" y1="518" x2="1128" y2="518" stroke="#94a3b8" stroke-opacity="0.22" stroke-width="1.5"/>

  <!-- Footer Brand (House emblem) -->
  <rect x="72" y="538" width="40" height="40" rx="10" fill="${colors.primary}"/>
  <path d="M81 558 L92 547 L103 558 M85 556 V568 H99 V556" stroke="#050a14" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="128" y="556" fill="#f8fafc" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">${escapeSvg(SITE_NAME)}</text>
  <text x="128" y="578" fill="#94a3b8" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="15">${escapeSvg(domainHost)}  ·  ${article.readingTimeMin} мин чтения  ·  Бесплатный калькулятор</text>

  <rect x="876" y="538" width="252" height="40" rx="12" fill="${colors.primary}" fill-opacity="0.16" stroke="${colors.primary}" stroke-opacity="0.5"/>
  <text x="1002" y="564" text-anchor="middle" fill="${colors.secondary}" font-family="DejaVu Sans, Segoe UI, Arial, sans-serif" font-size="17" font-weight="700">Открыть калькулятор →</text>
</svg>`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let generated = 0;

  for (const article of ARTICLES_LIST) {
    const svg = buildArticleSvg(article);
    const outPath = path.join(OUT_DIR, `${article.slug}.png`);
    await sharp(Buffer.from(svg, 'utf-8'))
      .png({ compressionLevel: 9, palette: true, quality: 90 })
      .toFile(outPath);
    generated += 1;
  }

  console.log(`✅ Сгенерировано ${generated} OG-обложек (1200×630 PNG) в ${OUT_DIR}`);
}

main().catch((err) => {
  console.error('❌ Ошибка генерации OG-обложек:', err);
  process.exit(1);
});
