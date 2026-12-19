/**
 * Cloudflare Pages Function: POST /api/feedback
 * Лёгкий бэкенд обратной связи:
 *  1) Валидирует обращение и отсекает ботов (honeypot + лимит длины).
 *  2) Сохраняет запись в Cloudflare KV (binding: FEEDBACK_KV) для будущей админки admin.stroyraschet.ru.
 *  3) Мгновенно отправляет уведомление владельцу в Telegram (TG_BOT_TOKEN + TG_ADMIN_CHAT_ID).
 */

interface KVNamespaceLike {
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  get(key: string): Promise<string | null>;
}

export interface FeedbackEnv {
  RESEND_API_KEY?: string;
  ADMIN_NOTIFY_EMAIL?: string;
  RESEND_FROM_EMAIL?: string;
  TG_BOT_TOKEN?: string;
  TG_ADMIN_CHAT_ID?: string;
  FEEDBACK_KV?: KVNamespaceLike;
}

interface PagesContextLike<E> {
  request: Request;
  env: E;
}

export type FeedbackTopic = 'error' | 'idea' | 'review' | 'other';

export type FeedbackSource = 'web' | 'email';

export interface FeedbackRecord {
  id: string;
  source?: FeedbackSource;
  topic: FeedbackTopic;
  message: string;
  contact: string;
  fromEmail?: string;
  subject?: string;
  pageUrl: string;
  pageTitle: string;
  status: 'new' | 'in_progress' | 'done' | 'archived';
  createdAt: string;
  userAgent: string;
}

const TOPIC_LABELS: Record<FeedbackTopic, string> = {
  error: '🐛 Ошибка в формуле / сайте',
  idea: '💡 Идея нового калькулятора',
  review: '💬 Отзыв / комментарий',
  other: '📩 Другое обращение'
};

function escapeTgHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestPost(context: PagesContextLike<FeedbackEnv>): Promise<Response> {
  const { request, env } = context;

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: 'Некорректный формат запроса (ожидается JSON).' }, 400);
  }

  // Honeypot anti-spam trap: bots fill hidden "website" field -> pretend success without storing/sending
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return jsonResponse({ ok: true, id: 'accepted' }, 200);
  }

  const rawTopic = typeof payload.topic === 'string' ? payload.topic : 'review';
  const topic: FeedbackTopic = (['error', 'idea', 'review', 'other'] as const).includes(rawTopic as FeedbackTopic)
    ? (rawTopic as FeedbackTopic)
    : 'review';

  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const contact = typeof payload.contact === 'string' ? payload.contact.trim().slice(0, 120) : '';
  const pageUrl = typeof payload.pageUrl === 'string' ? payload.pageUrl.trim().slice(0, 300) : '';
  const pageTitle = typeof payload.pageTitle === 'string' ? payload.pageTitle.trim().slice(0, 180) : '';

  if (message.length < 5) {
    return jsonResponse({ ok: false, error: 'Напишите хотя бы 5 символов, чтобы мы поняли суть сообщения.' }, 400);
  }
  if (message.length > 2000) {
    return jsonResponse({ ok: false, error: 'Сообщение слишком длинное (максимум 2000 символов).' }, 400);
  }

  const now = new Date();
  const id = `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
  const record: FeedbackRecord = {
    id,
    source: 'web',
    topic,
    message,
    contact,
    pageUrl,
    pageTitle,
    status: 'new',
    createdAt: now.toISOString(),
    userAgent: (request.headers.get('user-agent') || '').slice(0, 180)
  };

  let stored = false;
  let notifiedEmail = false;
  let notifiedTelegram = false;

  // 1. Сохраняем в Cloudflare KV (база для будущей защищённой админки admin.stroyraschet.ru)
  if (env.FEEDBACK_KV) {
    try {
      await env.FEEDBACK_KV.put(`fb:${record.createdAt}:${id}`, JSON.stringify(record));
      stored = true;
    } catch (err) {
      console.error('[feedback] KV put failed:', err);
    }
  }

  // 2. Уведомление на Email (работает в РФ без VPN — Яндекс.Почта / Mail.ru через Resend API)
  if (env.RESEND_API_KEY && env.ADMIN_NOTIFY_EMAIL) {
    const emailHtml = [
      `<h3>${TOPIC_LABELS[topic]}</h3>`,
      pageTitle ? `<p><strong>Страница:</strong> ${escapeTgHtml(pageTitle)}</p>` : '',
      pageUrl ? `<p><strong>URL:</strong> <a href="${escapeTgHtml(pageUrl)}">${escapeTgHtml(pageUrl)}</a></p>` : '',
      `<blockquote style="border-left:3px solid #06b6d4;padding-left:12px;margin:12px 0;">${escapeTgHtml(message).replace(/\n/g, '<br/>')}</blockquote>`,
      `<p><strong>Контакт:</strong> ${contact ? escapeTgHtml(contact) : 'не указан'}</p>`,
      `<p style="color:#64748b;font-size:12px;">ID: ${escapeTgHtml(id)} · ${escapeTgHtml(record.createdAt)}</p>`
    ].join('\n');

    try {
      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: env.RESEND_FROM_EMAIL || 'СтройРасчёт <onboarding@resend.dev>',
          to: [env.ADMIN_NOTIFY_EMAIL],
          subject: `[СтройРасчёт] ${TOPIC_LABELS[topic]} — ${pageTitle || 'обращение'}`,
          html: emailHtml
        })
      });
      notifiedEmail = mailRes.ok;
    } catch (err) {
      console.error('[feedback] Email notify failed:', err);
    }
  }

  // 3. Опциональное уведомление в Telegram (если заданы секреты)
  if (env.TG_BOT_TOKEN && env.TG_ADMIN_CHAT_ID) {
    const lines = [
      `<b>${TOPIC_LABELS[topic]}</b>`,
      pageTitle ? `<b>Страница:</b> ${escapeTgHtml(pageTitle)}` : '',
      pageUrl ? `<b>URL:</b> ${escapeTgHtml(pageUrl)}` : '',
      '',
      escapeTgHtml(message),
      '',
      contact ? `<b>Контакт:</b> ${escapeTgHtml(contact)}` : '<i>Контакт не указан</i>',
      `<code>ID: ${escapeTgHtml(id)}</code>`
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    try {
      const tgRes = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: env.TG_ADMIN_CHAT_ID,
          text: lines.join('\n'),
          parse_mode: 'HTML',
          disable_web_page_preview: true
        })
      });
      notifiedTelegram = tgRes.ok;
    } catch (err) {
      console.error('[feedback] Telegram notify failed:', err);
    }
  }

  const notified = notifiedEmail || notifiedTelegram;

  if (!stored && !notified) {
    return jsonResponse(
      {
        ok: false,
        fallback: 'email',
        error: 'Сервер обратной связи ещё не активирован. Напишите нам на почту.'
      },
      503
    );
  }

  return jsonResponse({ ok: true, id, stored, notified, notifiedEmail, notifiedTelegram }, 200);
}
