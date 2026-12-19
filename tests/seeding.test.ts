import { describe, it, expect } from 'vitest';
import { ARTICLES_LIST } from '../src/data/articles';
import { SITE_URL } from '../src/config/site';
import {
  buildCalcSeedUrl,
  buildTelegraphNodes,
  formatDzenArticle,
  formatOkPost,
  formatPikabuPost,
  formatVcPost,
  formatVkPost,
  formatTelegramPost,
  getArticleCoverUrl,
  normalizeTelegramChatId
} from '../src/lib/seo/seeding';

describe('Seeding & content distribution formatter', () => {
  const sample = ARTICLES_LIST[0];

  it('builds valid UTM-tagged calculator URLs with prefilled presets', () => {
    const url = buildCalcSeedUrl(sample, 'pikabu');
    const parsed = new URL(url);
    expect(parsed.origin).toBe(SITE_URL);
    expect(parsed.pathname).toBe(`/kalkulyatory/${sample.relatedCalculator.slug}/`);
    expect(parsed.searchParams.get('utm_source')).toBe('pikabu');
    expect(parsed.searchParams.get('utm_campaign')).toBe(sample.slug);
  });

  it('generates adapted drafts for Dzen, Pikabu, VC.ru, VK, OK, Telegraph and Telegram for all articles', () => {
    expect(ARTICLES_LIST.length).toBeGreaterThanOrEqual(12);

    for (const article of ARTICLES_LIST) {
      const dzen = formatDzenArticle(article);
      const pikabu = formatPikabuPost(article);
      const vc = formatVcPost(article);
      const vk = formatVkPost(article);
      const ok = formatOkPost(article);
      const tg = formatTelegramPost(article);
      const tgh = buildTelegraphNodes(article);
      const cover = getArticleCoverUrl(article);

      expect(cover).toContain(`/og/${article.slug}.png`);

      expect(dzen).toContain('utm_source=dzen');
      expect(dzen).toContain(article.normCode);

      expect(pikabu).toContain('utm_source=pikabu');
      expect(pikabu).toContain('Лига строителей');
      expect(pikabu).not.toContain('</p>');

      expect(vc).toContain('utm_source=vc');
      expect(vc).toContain('СтройРасчёт');

      expect(vk).toContain('utm_source=vk');
      expect(vk).toContain('#стройрасчет');

      expect(ok.text).toContain('utm_source=ok');
      expect(ok.calcUrl).toContain('utm_source=ok');

      expect(tg.html).toContain('utm_source=telegram');
      expect(tg.calcUrl).toContain('utm_source=telegram');
      expect(tg.coverUrl).toBe(cover);
      expect(tg.captionHtml.length).toBeLessThanOrEqual(1024);

      expect(tgh.length).toBeGreaterThanOrEqual(5);
      expect(tgh[0].tag).toBe('figure');
    }
  });

  it('normalizes Telegram channel and group links into valid Bot API chat_id values', () => {
    expect(normalizeTelegramChatId('https://t.me/StroyRaschetGroup')).toBe('@StroyRaschetGroup');
    expect(normalizeTelegramChatId('t.me/Stroiraschet/')).toBe('@Stroiraschet');
    expect(normalizeTelegramChatId('StroyRaschetGroup')).toBe('@StroyRaschetGroup');
    expect(normalizeTelegramChatId('@Stroiraschet')).toBe('@Stroiraschet');
    expect(normalizeTelegramChatId('-1001234567890')).toBe('-1001234567890');
    expect(normalizeTelegramChatId('   ')).toBe('');
  });
});
