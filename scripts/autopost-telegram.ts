/**
 * autopost-telegram.ts
 * Автоматическая публикация карточки инженерного разбора со ссылкой на калькулятор в Telegram-канал.
 * Предназначен для запуска по расписанию в GitHub Actions (.github/workflows/telegram-autopost.yml)
 * или вручную:
 *   npm run tg:autopost -- --dry-run
 *   TG_BOT_TOKEN=... TG_CHANNEL_ID=@stroyraschet npm run tg:autopost -- --slug=marka-betona-m200-m350
 */

import { ARTICLES_LIST, ARTICLES_REGISTRY } from '../src/data/articles';
import { formatTelegramPost } from '../src/lib/seo/seeding';

function getArg(prefix: string): string | null {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function getSlotIndex(): number {
  // Детерминированный выбор статьи по номеру полунедели от эпохи — без хранения БД состояния
  const halfWeekMs = 3.5 * 24 * 60 * 60 * 1000;
  return Math.floor(Date.now() / halfWeekMs) % ARTICLES_LIST.length;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const slugArg = getArg('--slug=');
  const token = process.env.TG_BOT_TOKEN || '';
  const channelId = process.env.TG_CHANNEL_ID || '';

  const article = slugArg
    ? ARTICLES_REGISTRY[slugArg]
    : ARTICLES_LIST[getSlotIndex()];

  if (!article) {
    console.error(`❌ Статья "${slugArg}" не найдена.`);
    process.exit(1);
  }

  const { html, calcUrl, articleUrl } = formatTelegramPost(article);

  if (dryRun) {
    console.log(`🧪 [DRY RUN] Выбрана статья: ${article.slug}`);
    console.log('--- HTML поста ---');
    console.log(html);
    console.log('--- Кнопки ---');
    console.log(`1) ${article.relatedCalculator.actionText} -> ${calcUrl}`);
    console.log(`2) Полная статья и таблицы -> ${articleUrl}`);
    return;
  }

  if (!token || !channelId) {
    console.log('⏭️ TG_BOT_TOKEN или TG_CHANNEL_ID не заданы — публикация пропущена.');
    return;
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      text: html,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
      reply_markup: {
        inline_keyboard: [
          [{ text: `🧮 ${article.relatedCalculator.actionText}`, url: calcUrl }],
          [{ text: '📖 Читать руководство и таблицы', url: articleUrl }]
        ]
      }
    })
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Telegram API HTTP ${res.status}: ${body}`);
  }

  console.log(`✅ Пост "${article.slug}" успешно опубликован в ${channelId}`);
}

main().catch((err) => {
  console.error('❌ Ошибка автопостинга Telegram:', err instanceof Error ? err.message : err);
  process.exit(1);
});
