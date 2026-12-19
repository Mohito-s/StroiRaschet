/**
 * seeding.ts
 * Чистая библиотека переупаковки инженерных статей (src/data/articles.ts)
 * в нативные форматы для бесплатных посевов: Яндекс.Дзен, Пикабу, VC.ru и Telegram.
 */

import type { ArticleItem } from '../../data/articles';
import { SITE_URL, TELEGRAM_URL } from '../../config/site';

export type SeedingPlatform = 'dzen' | 'pikabu' | 'vc' | 'vk' | 'ok' | 'telegraph' | 'telegram';

export function getArticleCoverUrl(article: ArticleItem): string {
  return `${SITE_URL}/og/${article.slug}.png`;
}

/**
 * Нормализует Telegram chat_id для Bot API:
 * - "https://t.me/StroyRaschetGroup" -> "@StroyRaschetGroup"
 * - "t.me/Stroiraschet/" -> "@Stroiraschet"
 * - "StroyRaschetGroup" -> "@StroyRaschetGroup"
 * - "@Stroiraschet" -> "@Stroiraschet"
 * - "-1001234567890" -> "-1001234567890"
 */
export function normalizeTelegramChatId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^-?\d+$/.test(trimmed)) return trimmed;

  const withoutProto = trimmed
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?(t\.me|telegram\.me)\//i, '')
    .replace(/\/.*$/, '')
    .trim();

  if (!withoutProto) return '';
  if (/^-?\d+$/.test(withoutProto)) return withoutProto;
  return withoutProto.startsWith('@') ? withoutProto : `@${withoutProto}`;
}

function resolveTelegramChannelUrl(): string {
  if (typeof process !== 'undefined' && process.env?.PUBLIC_TG_CHANNEL_URL) {
    return process.env.PUBLIC_TG_CHANNEL_URL;
  }
  return TELEGRAM_URL;
}

// Типовые предзаполненные примеры (через URL-параметры syncUrlParams) —
// читатель кликает из статьи и сразу видит расчёт реального дома, а не пустую форму.
const CALCULATOR_PRESET_PARAMS: Record<string, Record<string, string>> = {
  'kalkulyator-betona': { type: 'tape', len: '44', w: '0.4', h: '0.8', margin: '5' },
  'kalkulyator-gazobetona': { len: '40', h: '3.0', block: '600x250x400', margin: '5' },
  'kalkulyator-lestnicy': { h: '2800', w: '900', step_h: '175' },
  'kalkulyator-snegovoy-nagruzki': { reg: 'III', slope: '28', len: '4.5', step: '0.6', w: '50', h: '200' },
  'kalkulyator-glubiny-promerzaniya': { city: 'moscow', soil: 'loam' },
  'kalkulyator-kirpicha': { b_type: 'single', len: '10', h: '3.0', thick: '1.5', margin: '5' },
  'kalkulyator-utepleniya': { city: 'moscow' },
  'kalkulyator-secheniya-kabelya': { power: '7.0', len: '25' },
  'kalkulyator-septika': { ppl: '4', ugv: '2.5', soil: 'sandy_loam' }
};

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<h[23][^>]*>(.*?)<\/h[23]>/gi, '\n### $1\n')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<code[^>]*>(.*?)<\/code>/gi, '`$1`')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&le;/g, '≤')
    .replace(/&ge;/g, '≥')
    .replace(/&times;/g, '×')
    .replace(/&mdash;/g, '—')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildUtmUrl(
  pathname: string,
  source: SeedingPlatform,
  campaign: string,
  extraParams: Record<string, string> = {}
): string {
  const normalizedPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const url = new URL(`${SITE_URL}${normalizedPath}`);
  for (const [k, v] of Object.entries(extraParams)) {
    url.searchParams.set(k, v);
  }
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', source === 'telegram' ? 'channel' : 'seeding');
  url.searchParams.set('utm_campaign', campaign);
  return url.toString();
}

export function buildCalcSeedUrl(article: ArticleItem, source: SeedingPlatform): string {
  const presets = CALCULATOR_PRESET_PARAMS[article.relatedCalculator.slug] || {};
  return buildUtmUrl(
    `/kalkulyatory/${article.relatedCalculator.slug}/`,
    source,
    article.slug,
    presets
  );
}

export function buildArticleSeedUrl(article: ArticleItem, source: SeedingPlatform): string {
  return buildUtmUrl(`/stati/${article.slug}/`, source, article.slug);
}

function renderMarkdownTable(article: ArticleItem): string {
  if (!article.tableData || article.tableData.headers.length === 0) return '';
  const { headers, rows } = article.tableData;
  const sep = headers.map(() => '---').join(' | ');
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${sep} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`)
  ];
  return lines.join('\n');
}

function escapeTgHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatDzenArticle(article: ArticleItem): string {
  const calcUrl = buildCalcSeedUrl(article, 'dzen');
  const articleUrl = buildArticleSeedUrl(article, 'dzen');
  const tableMd = renderMarkdownTable(article);
  const mistakesMd = article.mistakes
    .map((m, i) => `**${i + 1}. ${m.title}** *(цена ошибки: ${m.cost})*\n${m.desc}`)
    .join('\n\n');

  return [
    `> ⚠️ ПРАВИЛО ПЕРВОИСТОЧНИКА: публиковать в Дзене через 3–5 дней после индексации оригинала (${articleUrl}).`,
    '',
    `# ${article.title} — 3 ошибки, на которых переплачивают на стройке`,
    '',
    article.summary,
    '',
    'Сохраняйте себе эту шпаргалку по нормам **' + article.normCode + '**, чтобы проверить смету до закупки материалов.',
    '',
    tableMd ? `## Справочная таблица (${article.normCode})\n\n${tableMd}\n` : '',
    `## Главные ошибки на стройплощадке\n\n${mistakesMd}`,
    '',
    '## Как быстро посчитать под свои размеры',
    '',
    `Чтобы не ошибиться в единицах и запасах на бумажке, можно сразу подставить размеры своего объекта в бесплатном онлайн-калькуляторе без регистрации — я уже забил типовой пример дома, просто поменяйте цифры под себя:`,
    '',
    `👉 **${article.relatedCalculator.title}:** ${calcUrl}`,
    '',
    `Полная методика с формулами и ответами на частые вопросы: ${articleUrl}`,
    '',
    '---',
    '*А с какими ошибками на этом этапе сталкивались вы? Напишите в комментариях — разберём и дополним формулы.*'
  ]
    .filter((block) => block !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

export function formatPikabuPost(article: ArticleItem): string {
  const calcUrl = buildCalcSeedUrl(article, 'pikabu');
  const tableMd = renderMarkdownTable(article);
  const mistakesMd = article.mistakes
    .map((m, i) => `${i + 1}. **${m.title}** — ${m.desc} *(цена вопроса: ${m.cost})*.`)
    .join('\n');

  const bodyExcerpt = stripHtmlToText(article.contentHtml).split('\n\n').slice(0, 3).join('\n\n');

  return [
    `# ${article.title}: короткий разбор формул и 3 дорогие ошибки`,
    '',
    'Привет, Лига строителей! Делаю бесплатный справочник-калькулятор для самостройщиков (без регистрации, СМС и навязчивой рекламы) — всё строго по действующим СП и ГОСТ.',
    '',
    `Сегодня разобрал тему **${article.normCode}**: ${article.summary}`,
    '',
    bodyExcerpt,
    '',
    tableMd ? `### Таблица норм (${article.normCode})\n\n${tableMd}\n` : '',
    `### На чём чаще всего попадают на деньги\n\n${mistakesMd}`,
    '',
    '### Посчитать свой вариант (и покритиковать формулы)',
    '',
    `Сделал интерактивный расчёт с открытыми формулами и сохранением в PDF/смету. Вот ссылка с уже заполненным примером: ${calcUrl}`,
    '',
    'Буду рад конструктивной критике от практиков и прорабов: если в формулах не хватает какого-то важного коэффициента или нужного вам расчёта — пишите в комменты, допилю.',
    '',
    `**Теги для Пикабу:** Строительство, Ремонт, ${article.categoryLabel}, Своими руками, Инженерия, Лига строителей`
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

export function formatVcPost(article: ArticleItem): string {
  const calcUrl = buildCalcSeedUrl(article, 'vc');
  const articleUrl = buildArticleSeedUrl(article, 'vc');
  const tableMd = renderMarkdownTable(article);
  const mistakesMd = article.mistakes
    .map((m, i) => `**${i + 1}. ${m.title}** (${m.cost}) — ${m.desc}`)
    .join('\n\n');

  return [
    `# Как мы автоматизировали расчёт по ${article.normCode}: разбор «${article.relatedCalculator.title}»`,
    '',
    'Большинство строительных онлайн-калькуляторов в рунете — это чёрные ящики: непонятно, откуда берутся цифры, какой заложен запас и на какой норматив опирается формула.',
    '',
    `В бесплатном пет-проекте **СтройРасчёт** мы пошли от обратного: открываем математику, привязываем каждый коэффициент к действующим СП/ГОСТ и даём делиться точным расчётом по одной ссылке.`,
    '',
    `## Что лежит в основе (${article.normCode})`,
    '',
    article.summary,
    '',
    tableMd ? `${tableMd}\n` : '',
    `## 3 реальные ошибки из практики, от которых защищает расчёт`,
    '',
    mistakesMd,
    '',
    '## Попробовать инструмент',
    '',
    `- Предзаполненный расчёт (можно сразу править параметры и скинуть ссылку прорабу): ${calcUrl}`,
    `- Подробная методика с формулами и FAQ: ${articleUrl}`,
    '',
    'Буду признателен за обратную связь от инженеров, строителей и тех, кто сейчас строится — какие ещё расчёты нужны в первую очередь?'
  ]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

export function formatVkPost(article: ArticleItem): string {
  const calcUrl = buildCalcSeedUrl(article, 'vk');
  const articleUrl = buildArticleSeedUrl(article, 'vk');
  const topMistakes = article.mistakes
    .slice(0, 3)
    .map((m, i) => `${i + 1}) ${m.title} — ${m.cost}`)
    .join('\n');

  const tagCategory = article.categoryLabel.toLowerCase().replace(/\s+/g, '_');

  return [
    `📐 ${article.title}`,
    `Норматив: ${article.normCode}`,
    '',
    article.summary,
    '',
    '⚠️ 3 частые ошибки и их цена:',
    topMistakes,
    '',
    `🧮 Открыть готовый расчёт под свои размеры (бесплатно, без регистрации):`,
    calcUrl,
    '',
    `📖 Полная методика, таблицы и FAQ:`,
    articleUrl,
    ...(resolveTelegramChannelUrl()
      ? ['', `📣 Короткие разборы ошибок по СП/ГОСТ и новые калькуляторы — в нашем канале: ${resolveTelegramChannelUrl()}`]
      : []),
    '',
    '💬 Пишите в комментариях, с какими ошибками сталкивались на стройке и какой калькулятор добавить следующим!',
    '',
    `#строительство #ремонт #своимируками #${tagCategory} #стройрасчет`
  ].join('\n');
}

export function formatOkPost(article: ArticleItem): {
  text: string;
  calcUrl: string;
  articleUrl: string;
} {
  const calcUrl = buildCalcSeedUrl(article, 'ok');
  const articleUrl = buildArticleSeedUrl(article, 'ok');
  const topMistakes = article.mistakes
    .slice(0, 3)
    .map((m, i) => `${i + 1}) ${m.title} (${m.cost})`)
    .join('\n');

  const text = [
    `📐 ${article.title}`,
    `Нормы: ${article.normCode}`,
    '',
    article.summary,
    '',
    '⚠️ 3 частые ошибки при строительстве:',
    topMistakes,
    '',
    `🧮 Бесплатный калькулятор под ваши размеры (без регистрации): ${calcUrl}`,
    `📖 Подробная статья и таблицы: ${articleUrl}`,
    '',
    'Сохраняйте пост, чтобы не потерять перед закупкой материалов!'
  ].join('\n');

  return { text, calcUrl, articleUrl };
}

export interface TelegraphNode {
  tag: string;
  attrs?: Record<string, string>;
  children?: (string | TelegraphNode)[];
}

export function buildTelegraphNodes(article: ArticleItem): TelegraphNode[] {
  const calcUrl = buildCalcSeedUrl(article, 'telegraph');
  const articleUrl = buildArticleSeedUrl(article, 'telegraph');
  const coverUrl = getArticleCoverUrl(article);

  const nodes: TelegraphNode[] = [
    {
      tag: 'figure',
      children: [
        { tag: 'img', attrs: { src: coverUrl } },
        { tag: 'figcaption', children: [`${article.normCode} · ${article.categoryLabel}`] }
      ]
    },
    { tag: 'p', children: [article.summary] },
    { tag: 'h3', children: ['3 частые ошибки и их финансовая цена'] },
    {
      tag: 'ul',
      children: article.mistakes.map((m) => ({
        tag: 'li',
        children: [
          { tag: 'strong', children: [`${m.title} (${m.cost}): `] },
          m.desc
        ]
      }))
    }
  ];

  if (article.tableData && article.tableData.rows.length > 0) {
    nodes.push({ tag: 'h3', children: [`Справочные данные (${article.normCode})`] });
    nodes.push({
      tag: 'ul',
      children: article.tableData.rows.slice(0, 8).map((row) => ({
        tag: 'li',
        children: [row.join(' — ')]
      }))
    });
  }

  nodes.push(
    { tag: 'h3', children: ['Посчитать под свой объект'] },
    {
      tag: 'p',
      children: [
        'Интерактивный калькулятор с предзаполненным примером: ',
        { tag: 'a', attrs: { href: calcUrl }, children: [article.relatedCalculator.title] }
      ]
    },
    {
      tag: 'p',
      children: [
        'Полная версия статьи с таблицами и FAQ: ',
        { tag: 'a', attrs: { href: articleUrl }, children: [article.title] }
      ]
    },
    ...(resolveTelegramChannelUrl()
      ? [
          {
            tag: 'p',
            children: [
              'Канал с разборами строительных ошибок: ',
              { tag: 'a', attrs: { href: resolveTelegramChannelUrl() }, children: [resolveTelegramChannelUrl()] }
            ]
          }
        ]
      : [])
  );

  return nodes;
}

export function formatTelegramPost(article: ArticleItem): {
  html: string;
  captionHtml: string;
  coverUrl: string;
  calcUrl: string;
  articleUrl: string;
} {
  const calcUrl = buildCalcSeedUrl(article, 'telegram');
  const articleUrl = buildArticleSeedUrl(article, 'telegram');
  const coverUrl = getArticleCoverUrl(article);

  const topMistakes = article.mistakes
    .slice(0, 3)
    .map((m, i) => `${i + 1}. <b>${escapeTgHtml(m.title)}</b> (${escapeTgHtml(m.cost)})`)
    .join('\n');

  const html = [
    `📐 <b>${escapeTgHtml(article.title)}</b>`,
    `<code>${escapeTgHtml(article.normCode)}</code> · ${escapeTgHtml(article.categoryLabel)}`,
    '',
    escapeTgHtml(article.summary),
    '',
    '⚠️ <b>3 частые ошибки и их цена:</b>',
    topMistakes,
    '',
    `🧮 <a href="${calcUrl}">Открыть готовый расчёт в калькуляторе</a>`,
    `📖 <a href="${articleUrl}">Читать полную методику и таблицы</a>`,
    ...(resolveTelegramChannelUrl()
      ? ['', `💬 Замечания по формулам и новые калькуляторы — в ${escapeTgHtml(resolveTelegramChannelUrl())}`]
      : [])
  ].join('\n');

  // Компактная подпись строго <= 1000 символов (лимит Telegram sendPhoto caption = 1024)
  const compactMistakes = article.mistakes
    .slice(0, 3)
    .map((m, i) => `${i + 1}. <b>${escapeTgHtml(m.title)}</b> (${escapeTgHtml(m.cost)})`)
    .join('\n');

  const captionHtml = [
    `📐 <b>${escapeTgHtml(article.title)}</b>`,
    `<code>${escapeTgHtml(article.normCode)}</code>`,
    '',
    escapeTgHtml(article.summary.slice(0, 240)),
    '',
    '⚠️ <b>Частые ошибки:</b>',
    compactMistakes,
    '',
    `👇 Расчёт с примером и полная статья — по кнопкам ниже`
  ]
    .join('\n')
    .slice(0, 1000);

  return { html, captionHtml, coverUrl, calcUrl, articleUrl };
}
