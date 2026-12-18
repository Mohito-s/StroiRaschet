/**
 * ping-indexnow.ts
 * Пакетное уведомление Яндекса и Bing о новых/обновлённых страницах через протокол IndexNow.
 *
 * Использование:
 *   1. Создайте ключ (32-64 hex/alnum символа) и положите файл public/<KEY>.txt с этим же ключом внутри.
 *   2. Выполните: INDEXNOW_KEY=<KEY> npm run seo:indexnow
 *      (можно передать --dry-run для проверки списка URL без отправки).
 */

import fs from 'node:fs';
import path from 'node:path';

const SITE_HOST = process.env.SITE_HOST || 'stroyraschet.ru';
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '';
const DRY_RUN = process.argv.includes('--dry-run');
const DIST_SITEMAP = path.resolve(process.cwd(), 'dist', 'sitemap-0.xml');

function extractSitemapUrls(sitemapPath: string): string[] {
  if (!fs.existsSync(sitemapPath)) {
    throw new Error(`Файл ${sitemapPath} не найден. Сначала выполните npm run build`);
  }
  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const urls: string[] = [];
  const regex = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const url = match[1].trim();
    if (url.startsWith('http')) {
      urls.push(url);
    }
  }
  return Array.from(new Set(urls));
}

async function main() {
  const urls = extractSitemapUrls(DIST_SITEMAP);
  console.log(`🔎 Найдено URL в sitemap-0.xml: ${urls.length}`);

  if (DRY_RUN) {
    console.log('🧪 Режим --dry-run: первые 10 URL к отправке:');
    urls.slice(0, 10).forEach((u) => console.log(`  - ${u}`));
    console.log('✅ Dry-run завершён успешно.');
    return;
  }

  if (!INDEXNOW_KEY) {
    console.error('❌ Не задана переменная окружения INDEXNOW_KEY.');
    console.error('Пример: $env:INDEXNOW_KEY="your-32-char-key"; npm run seo:indexnow');
    process.exit(1);
  }

  const keyFilePath = path.resolve(process.cwd(), 'public', `${INDEXNOW_KEY}.txt`);
  if (!fs.existsSync(keyFilePath)) {
    console.error(`❌ Файл верификации ${keyFilePath} не найден.`);
    console.error(`Создайте файл public/${INDEXNOW_KEY}.txt с содержимым "${INDEXNOW_KEY}" и задеплойте сайт.`);
    process.exit(1);
  }

  const payload = {
    host: SITE_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `https://${SITE_HOST}/${INDEXNOW_KEY}.txt`,
    urlList: urls
  };

  // Отправляем в единый хаб IndexNow (синхронизируется с Яндексом, Bing, Seznam, Naver)
  const endpoints = [
    'https://yandex.com/indexnow',
    'https://api.indexnow.org/indexnow'
  ];

  for (const endpoint of endpoints) {
    console.log(`📡 Отправка ${urls.length} URL в ${endpoint}...`);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (res.ok || res.status === 202) {
      console.log(`✅ ${endpoint}: принято (HTTP ${res.status})`);
    } else {
      const text = await res.text().catch(() => '');
      console.warn(`⚠️ ${endpoint}: HTTP ${res.status} — ${text.slice(0, 200)}`);
    }
  }
}

main().catch((err) => {
  console.error('❌ Ошибка IndexNow:', err instanceof Error ? err.message : err);
  process.exit(1);
});
