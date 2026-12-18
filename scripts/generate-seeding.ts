/**
 * generate-seeding.ts
 * Генератор готовых контент-паков для бесплатных посевов (Яндекс.Дзен, Пикабу, VC.ru, Telegram)
 * напрямую из единого реестра статей src/data/articles.ts.
 *
 * Использование:
 *   npm run seed:pack                      # сгенерировать для всех 12 статей + контент-календарь
 *   npm run seed:pack -- marka-betona-m200-m350   # для одной статьи
 */

import fs from 'node:fs';
import path from 'node:path';
import { ARTICLES_LIST, ARTICLES_REGISTRY } from '../src/data/articles';
import {
  formatDzenArticle,
  formatPikabuPost,
  formatVcPost,
  formatVkPost,
  formatTelegramPost
} from '../src/lib/seo/seeding';

const OUT_DIR = path.resolve(process.cwd(), '.seeding-drafts');

function main() {
  const targetSlug = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : null;
  const articles = targetSlug
    ? (ARTICLES_REGISTRY[targetSlug] ? [ARTICLES_REGISTRY[targetSlug]] : [])
    : ARTICLES_LIST;

  if (articles.length === 0) {
    console.error(`❌ Статья "${targetSlug}" не найдена в src/data/articles.ts.`);
    console.error('Доступные slug:', ARTICLES_LIST.map((a) => a.slug).join(', '));
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const calendarLines: string[] = [
    '# Контент-календарь бесплатных посевов «СтройРасчёт»',
    '# Правило: 1) оригинал на сайте + IndexNow -> 2) пауза 3–5 дней -> 3) посев на площадки (2–3 раза в неделю)',
    ''
  ];

  articles.forEach((article, index) => {
    const dir = path.join(OUT_DIR, article.slug);
    fs.mkdirSync(dir, { recursive: true });

    fs.writeFileSync(path.join(dir, 'dzen.md'), formatDzenArticle(article), 'utf-8');
    fs.writeFileSync(path.join(dir, 'pikabu.md'), formatPikabuPost(article), 'utf-8');
    fs.writeFileSync(path.join(dir, 'vc.md'), formatVcPost(article), 'utf-8');
    fs.writeFileSync(path.join(dir, 'vk.txt'), formatVkPost(article), 'utf-8');
    const tg = formatTelegramPost(article);
    fs.writeFileSync(path.join(dir, 'telegram.txt'), tg.html, 'utf-8');

    const weekNum = Math.floor(index / 2) + 1;
    const slot = index % 2 === 0 ? 'Вторник (Дзен + VK)' : 'Пятница (Пикабу / VC.ru + VK)';
    calendarLines.push(
      `Неделя ${weekNum} | ${slot} | ${article.slug} (${article.normCode}) -> .seeding-drafts/${article.slug}/`
    );
  });

  if (!targetSlug) {
    fs.writeFileSync(path.join(OUT_DIR, 'CONTENT_CALENDAR.txt'), calendarLines.join('\n') + '\n', 'utf-8');
  }

  console.log(`✅ Сгенерировано контент-паков: ${articles.length} (по 5 форматов: dzen.md, pikabu.md, vc.md, vk.txt, telegram.txt)`);
  console.log(`📁 Папка с черновиками: ${OUT_DIR}`);
}

main();
