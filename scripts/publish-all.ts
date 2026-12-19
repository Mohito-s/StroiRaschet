/**
 * publish-all.ts
 * Единый мультиканальный автопубликатор для СтройРасчёт.
 * Публикует выбранную (или очередную по расписанию / самую новую) статью сразу в:
 *  1) Telegram-канал (+ опционально в группу обсуждений TG_GROUP_ID) — с уникальной OG-обложкой и кнопками
 *  2) ВКонтакте (официальный VK API wall.post) — работает в РФ без VPN
 *  3) Одноклассники (официальный OK REST API mediatopic.post) — работает в РФ без VPN
 *  4) Telegraph (официальный api.telegra.ph/createPage) — Instant-View зеркало для Google
 *  5) IndexNow (Яндекс + Bing) — мгновенная отправка URL статьи и калькулятора в индекс
 *
 * Примеры запуска:
 *   npm run publish:all -- --dry-run
 *   npm run publish:all -- --latest --dry-run
 *   npm run publish:all -- --slug=marka-betona-m200-m350 --only=telegram,vk,indexnow
 *   npm run tg:autopost -- --dry-run
 */

import crypto from 'node:crypto';
import { ARTICLES_LIST, ARTICLES_REGISTRY, type ArticleItem } from '../src/data/articles';
import { SITE_NAME, SITE_URL } from '../src/config/site';
import {
  buildArticleSeedUrl,
  buildTelegraphNodes,
  formatOkPost,
  formatTelegramPost,
  formatVkPost,
  normalizeTelegramChatId
} from '../src/lib/seo/seeding';

type TargetPlatform = 'telegram' | 'vk' | 'ok' | 'telegraph' | 'indexnow';

const ALL_TARGETS: TargetPlatform[] = ['telegram', 'vk', 'ok', 'telegraph', 'indexnow'];

interface PublishResult {
  platform: TargetPlatform;
  status: 'published' | 'skipped' | 'dry-run' | 'failed';
  detail: string;
}

function getArg(prefix: string): string | null {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : null;
}

function pickArticle(): ArticleItem {
  const slugArg = getArg('--slug=');
  if (slugArg) {
    const found = ARTICLES_REGISTRY[slugArg];
    if (!found) {
      throw new Error(`Статья "${slugArg}" не найдена в ARTICLES_REGISTRY.`);
    }
    return found;
  }

  if (process.argv.includes('--latest')) {
    const sorted = [...ARTICLES_LIST].sort((a, b) => b.publishDate.localeCompare(a.publishDate));
    return sorted[0];
  }

  // Детерминированный слот (3 слота в неделю: ~2.33 дня), без внешней БД
  const slotMs = Math.round((7 / 3) * 24 * 60 * 60 * 1000);
  const idx = Math.floor(Date.now() / slotMs) % ARTICLES_LIST.length;
  return ARTICLES_LIST[idx];
}

function parseTargets(): TargetPlatform[] {
  const onlyArg = getArg('--only=');
  if (!onlyArg || onlyArg === 'all') return ALL_TARGETS;
  const requested = onlyArg
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is TargetPlatform => ALL_TARGETS.includes(s as TargetPlatform));
  return requested.length > 0 ? requested : ALL_TARGETS;
}

async function sendTelegramToChat(
  token: string,
  chatId: string,
  article: ArticleItem
): Promise<string> {
  const { html, captionHtml, coverUrl, calcUrl, articleUrl } = formatTelegramPost(article);
  const replyMarkup = {
    inline_keyboard: [
      [{ text: `🧮 ${article.relatedCalculator.actionText}`, url: calcUrl }],
      [{ text: '📖 Читать руководство и таблицы', url: articleUrl }]
    ]
  };

  // Попытка 1: красивая карточка с уникальной 1200×630 PNG-обложкой
  const photoRes = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      photo: coverUrl,
      caption: captionHtml,
      parse_mode: 'HTML',
      reply_markup: replyMarkup
    })
  });

  if (photoRes.ok) {
    return `sendPhoto -> ${chatId}`;
  }

  // Фолбэк: текстовое сообщение с HTML-разметкой (если обложка ещё не доступна по домену)
  const msgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: html,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
      reply_markup: replyMarkup
    })
  });

  if (!msgRes.ok) {
    const errText = await msgRes.text().catch(() => '');
    throw new Error(`Telegram HTTP ${msgRes.status}: ${errText}`);
  }
  return `sendMessage (fallback) -> ${chatId}`;
}

async function publishTelegram(article: ArticleItem, dryRun: boolean): Promise<PublishResult> {
  const token = process.env.TG_BOT_TOKEN || '';
  const channelId = normalizeTelegramChatId(process.env.TG_CHANNEL_ID || '');
  const groupId = normalizeTelegramChatId(process.env.TG_GROUP_ID || '');
  const { captionHtml, coverUrl, calcUrl, articleUrl } = formatTelegramPost(article);

  if (dryRun) {
    return {
      platform: 'telegram',
      status: 'dry-run',
      detail: `cover=${coverUrl} | caption=${captionHtml.length} chars | targets=${[channelId || '@channel', groupId].filter(Boolean).join(', ')} | calc=${calcUrl} | article=${articleUrl}`
    };
  }

  if (!token || (!channelId && !groupId)) {
    return { platform: 'telegram', status: 'skipped', detail: 'TG_BOT_TOKEN или TG_CHANNEL_ID не заданы' };
  }

  const destinations = [channelId, groupId].filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);
  const outcomes: string[] = [];
  for (const chatId of destinations) {
    outcomes.push(await sendTelegramToChat(token, chatId, article));
  }

  return { platform: 'telegram', status: 'published', detail: outcomes.join('; ') };
}

async function publishVk(article: ArticleItem, dryRun: boolean): Promise<PublishResult> {
  const token = process.env.VK_ACCESS_TOKEN || '';
  const rawGroupId = process.env.VK_GROUP_ID || '';
  const message = formatVkPost(article);
  const articleUrl = buildArticleSeedUrl(article, 'vk');

  if (dryRun) {
    return {
      platform: 'vk',
      status: 'dry-run',
      detail: `group=${rawGroupId || 'not-set'} | message=${message.length} chars | link=${articleUrl}`
    };
  }

  if (!token || !rawGroupId) {
    return { platform: 'vk', status: 'skipped', detail: 'VK_ACCESS_TOKEN или VK_GROUP_ID не заданы' };
  }

  const groupId = Math.abs(Number(rawGroupId));
  if (!Number.isFinite(groupId) || groupId <= 0) {
    throw new Error(`Некорректный VK_GROUP_ID: "${rawGroupId}"`);
  }

  const params = new URLSearchParams({
    owner_id: String(-groupId),
    from_group: '1',
    message,
    attachments: articleUrl,
    v: '5.199',
    access_token: token
  });

  const res = await fetch('https://api.vk.com/method/wall.post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });

  const json = (await res.json()) as { response?: { post_id?: number }; error?: { error_msg?: string; error_code?: number } };
  if (!res.ok || json.error) {
    throw new Error(`VK API error: ${json.error?.error_code ?? res.status} ${json.error?.error_msg ?? ''}`);
  }

  return {
    platform: 'vk',
    status: 'published',
    detail: `wall-${groupId}_${json.response?.post_id ?? 'ok'}`
  };
}

function md5Hex(input: string): string {
  return crypto.createHash('md5').update(input, 'utf8').digest('hex');
}

async function publishOk(article: ArticleItem, dryRun: boolean): Promise<PublishResult> {
  const accessToken = process.env.OK_ACCESS_TOKEN || '';
  const appKey = process.env.OK_APP_PUBLIC_KEY || '';
  const appSecret = process.env.OK_APP_SECRET_KEY || '';
  const groupId = process.env.OK_GROUP_ID || '';
  const { text, articleUrl } = formatOkPost(article);

  if (dryRun) {
    return {
      platform: 'ok',
      status: 'dry-run',
      detail: `gid=${groupId || 'not-set'} | text=${text.length} chars | link=${articleUrl}`
    };
  }

  if (!accessToken || !appKey || !appSecret || !groupId) {
    return {
      platform: 'ok',
      status: 'skipped',
      detail: 'OK_ACCESS_TOKEN / OK_APP_PUBLIC_KEY / OK_APP_SECRET_KEY / OK_GROUP_ID не заданы'
    };
  }

  const attachment = JSON.stringify({
    media: [
      { type: 'text', text },
      { type: 'link', url: articleUrl }
    ]
  });

  const baseParams: Record<string, string> = {
    application_key: appKey,
    attachment,
    format: 'json',
    gid: groupId,
    method: 'mediatopic.post',
    type: 'GROUP_THEME'
  };

  const sortedStr = Object.keys(baseParams)
    .sort()
    .map((k) => `${k}=${baseParams[k]}`)
    .join('');

  const secretSessionKey = md5Hex(`${accessToken}${appSecret}`);
  const sig = md5Hex(`${sortedStr}${secretSessionKey}`);

  const form = new URLSearchParams({
    ...baseParams,
    access_token: accessToken,
    sig
  });

  const res = await fetch('https://api.ok.ru/fb.do', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  });

  const rawText = await res.text();
  if (!res.ok || rawText.includes('error_code')) {
    throw new Error(`OK API error HTTP ${res.status}: ${rawText}`);
  }

  return { platform: 'ok', status: 'published', detail: `topic=${rawText.replace(/"/g, '').trim()}` };
}

async function publishTelegraph(article: ArticleItem, dryRun: boolean): Promise<PublishResult> {
  const token = process.env.TELEGRAPH_ACCESS_TOKEN || '';
  const nodes = buildTelegraphNodes(article);

  if (dryRun) {
    return {
      platform: 'telegraph',
      status: 'dry-run',
      detail: `title="${article.title}" | nodes=${nodes.length}`
    };
  }

  if (!token) {
    return { platform: 'telegraph', status: 'skipped', detail: 'TELEGRAPH_ACCESS_TOKEN не задан' };
  }

  const res = await fetch('https://api.telegra.ph/createPage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: token,
      title: article.title,
      author_name: SITE_NAME,
      author_url: SITE_URL,
      content: nodes,
      return_content: false
    })
  });

  const json = (await res.json()) as { ok?: boolean; result?: { url?: string }; error?: string };
  if (!res.ok || !json.ok) {
    throw new Error(`Telegraph API error: ${json.error ?? res.status}`);
  }

  return {
    platform: 'telegraph',
    status: 'published',
    detail: json.result?.url || 'created'
  };
}

async function publishIndexNow(article: ArticleItem, dryRun: boolean): Promise<PublishResult> {
  const key = process.env.INDEXNOW_KEY || '';
  const host = new URL(SITE_URL).host;
  const urlList = [
    `${SITE_URL}/stati/${article.slug}/`,
    `${SITE_URL}/kalkulyatory/${article.relatedCalculator.slug}/`,
    `${SITE_URL}/stati/`,
    `${SITE_URL}/rss.xml`
  ];

  if (dryRun) {
    return {
      platform: 'indexnow',
      status: 'dry-run',
      detail: `host=${host} | urls=${urlList.length} (${urlList[0]})`
    };
  }

  if (!key) {
    return { platform: 'indexnow', status: 'skipped', detail: 'INDEXNOW_KEY не задан' };
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `${SITE_URL}/${key}.txt`,
      urlList
    })
  });

  if (res.status !== 200 && res.status !== 202) {
    const body = await res.text().catch(() => '');
    throw new Error(`IndexNow HTTP ${res.status}: ${body}`);
  }

  return {
    platform: 'indexnow',
    status: 'published',
    detail: `HTTP ${res.status} (${urlList.length} URL отправлено в Яндекс/Bing)`
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const targets = parseTargets();
  const article = pickArticle();

  console.log(`\n🚀 Мультиканальная публикация: "${article.title}" (${article.slug})`);
  console.log(`   Режим: ${dryRun ? 'DRY RUN (без реальной отправки)' : 'PRODUCTION'}`);
  console.log(`   Площадки: ${targets.join(', ')}\n`);

  const runners: Record<TargetPlatform, () => Promise<PublishResult>> = {
    telegram: () => publishTelegram(article, dryRun),
    vk: () => publishVk(article, dryRun),
    ok: () => publishOk(article, dryRun),
    telegraph: () => publishTelegraph(article, dryRun),
    indexnow: () => publishIndexNow(article, dryRun)
  };

  const results: PublishResult[] = [];
  for (const target of targets) {
    try {
      results.push(await runners[target]());
    } catch (err) {
      results.push({
        platform: target,
        status: 'failed',
        detail: err instanceof Error ? err.message : String(err)
      });
    }
  }

  const icons: Record<PublishResult['status'], string> = {
    published: '✅',
    'dry-run': '🧪',
    skipped: '⏭️',
    failed: '❌'
  };

  for (const r of results) {
    console.log(`${icons[r.status]} [${r.platform.padEnd(9)}] ${r.status.padEnd(9)} — ${r.detail}`);
  }

  const failures = results.filter((r) => r.status === 'failed');
  if (failures.length > 0) {
    console.error(`\n❌ Ошибки на ${failures.length} площадках.`);
    process.exit(1);
  }

  console.log('\n✨ Готово!');
}

main().catch((err) => {
  console.error('❌ Фатальная ошибка публикатора:', err instanceof Error ? err.message : err);
  process.exit(1);
});
