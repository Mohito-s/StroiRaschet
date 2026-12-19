import type { APIRoute } from 'astro';
import { ARTICLES_LIST } from '../data/articles';
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION } from '../config/site';

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapCdata(html: string): string {
  return `<![CDATA[${html.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

export const GET: APIRoute = () => {
  const sortedArticles = [...ARTICLES_LIST].sort((a, b) =>
    b.publishDate.localeCompare(a.publishDate)
  );

  const lastBuildDate = sortedArticles[0]
    ? new Date(`${sortedArticles[0].publishDate}T09:00:00+03:00`).toUTCString()
    : new Date().toUTCString();

  const itemsXml = sortedArticles
    .map((article) => {
      const link = `${SITE_URL}/stati/${article.slug}/`;
      const calcUrl = `${SITE_URL}/kalkulyatory/${article.relatedCalculator.slug}/?utm_source=rss&utm_medium=feed&utm_campaign=${encodeURIComponent(article.slug)}`;
      const pubDate = new Date(`${article.publishDate}T09:00:00+03:00`).toUTCString();

      const coverUrl = `${SITE_URL}/og/${article.slug}.png`;
      const fullHtml = [
        `<figure><img src="${coverUrl}" alt="${escapeXml(article.title)}" /></figure>`,
        `<p>${article.summary}</p>`,
        article.contentHtml,
        `<p><strong>Интерактивный инструмент:</strong> <a href="${calcUrl}">${article.relatedCalculator.title}</a></p>`
      ].join('\n');

      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <author>${escapeXml(article.author.name)}</author>
      <category>${escapeXml(article.categoryLabel)}</category>
      <enclosure url="${escapeXml(coverUrl)}" length="90000" type="image/png" />
      <description>${escapeXml(article.metaDescription)}</description>
      <content:encoded>${wrapCdata(fullHtml)}</content:encoded>
    </item>`;
    })
    .join('\n');

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} — Инженерный блог и расчёты по СП и ГОСТ</title>
    <link>${SITE_URL}/stati/</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>ru-RU</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(rssXml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8'
    }
  });
};
