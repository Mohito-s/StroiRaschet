/**
 * Cloudflare Pages Function: /api/admin/feedback
 * Защищённый API для будущей админ-панели (admin.stroyraschet.ru).
 * Доступ разрешён СТРОГО при прохождении Cloudflare Access Zero Trust
 * (заголовок Cf-Access-Authenticated-User-Email + env.ADMIN_ALLOWED_EMAIL)
 * либо по секретному заголовку Authorization: Bearer <ADMIN_API_TOKEN>.
 */

import type { FeedbackRecord } from '../feedback';

interface KVListResult {
  keys: { name: string }[];
}

interface KVNamespaceAdmin {
  list(options?: { prefix?: string; limit?: number }): Promise<KVListResult>;
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

interface AdminEnv {
  FEEDBACK_KV?: KVNamespaceAdmin;
  ADMIN_API_TOKEN?: string;
  ADMIN_ALLOWED_EMAIL?: string;
}

interface PagesContextLike<E> {
  request: Request;
  env: E;
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function isAuthorized(request: Request, env: AdminEnv): boolean {
  // 1. Проверка Cloudflare Access Zero Trust (основной способ для admin.stroyraschet.ru)
  const cfEmail = request.headers.get('Cf-Access-Authenticated-User-Email');
  if (cfEmail && env.ADMIN_ALLOWED_EMAIL && cfEmail.toLowerCase() === env.ADMIN_ALLOWED_EMAIL.toLowerCase()) {
    return true;
  }

  // 2. Проверка Bearer токена (для CLI / мобильной админки)
  const authHeader = request.headers.get('Authorization') || '';
  if (env.ADMIN_API_TOKEN && authHeader === `Bearer ${env.ADMIN_API_TOKEN}`) {
    return true;
  }

  return false;
}

export async function onRequestGet(context: PagesContextLike<AdminEnv>): Promise<Response> {
  const { request, env } = context;
  if (!isAuthorized(request, env)) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.FEEDBACK_KV) {
    return json({ ok: false, error: 'FEEDBACK_KV binding is not configured' }, 503);
  }

  const list = await env.FEEDBACK_KV.list({ prefix: 'fb:', limit: 200 });
  const items: (FeedbackRecord & { key: string; source: 'web' | 'email' })[] = [];

  for (const k of list.keys) {
    const raw = await env.FEEDBACK_KV.get(k.name);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as FeedbackRecord;
      items.push({
        ...parsed,
        source: parsed.source === 'email' ? 'email' : 'web',
        key: k.name
      });
    } catch {
      // skip corrupted record
    }
  }

  // Новые сверху
  items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const pageCounts = new Map<string, number>();
  let newCount = 0;
  let webCount = 0;
  let emailCount = 0;

  for (const item of items) {
    if (item.status === 'new') newCount += 1;
    if (item.source === 'email') emailCount += 1;
    else webCount += 1;
    const label = item.pageTitle || item.pageUrl || 'Без страницы';
    pageCounts.set(label, (pageCounts.get(label) || 0) + 1);
  }

  const topPages = Array.from(pageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([page, count]) => ({ page, count }));

  return json({
    ok: true,
    count: items.length,
    stats: {
      total: items.length,
      newCount,
      webCount,
      emailCount,
      topPages
    },
    items
  });
}

export async function onRequestPatch(context: PagesContextLike<AdminEnv>): Promise<Response> {
  const { request, env } = context;
  if (!isAuthorized(request, env)) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.FEEDBACK_KV) {
    return json({ ok: false, error: 'FEEDBACK_KV binding is not configured' }, 503);
  }

  let body: { key?: string; status?: FeedbackRecord['status'] };
  try {
    body = (await request.json()) as { key?: string; status?: FeedbackRecord['status'] };
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400);
  }

  const allowedStatuses: FeedbackRecord['status'][] = ['new', 'in_progress', 'done', 'archived'];
  if (!body.key || !body.key.startsWith('fb:') || !body.status || !allowedStatuses.includes(body.status)) {
    return json({ ok: false, error: 'Invalid key or status' }, 400);
  }

  const raw = await env.FEEDBACK_KV.get(body.key);
  if (!raw) {
    return json({ ok: false, error: 'Record not found' }, 404);
  }

  const record = JSON.parse(raw) as FeedbackRecord;
  record.status = body.status;
  await env.FEEDBACK_KV.put(body.key, JSON.stringify(record));

  return json({ ok: true, item: { ...record, key: body.key } });
}

export async function onRequestDelete(context: PagesContextLike<AdminEnv>): Promise<Response> {
  const { request, env } = context;
  if (!isAuthorized(request, env)) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }
  if (!env.FEEDBACK_KV) {
    return json({ ok: false, error: 'FEEDBACK_KV binding is not configured' }, 503);
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';
  if (!key.startsWith('fb:')) {
    return json({ ok: false, error: 'Invalid key' }, 400);
  }

  await env.FEEDBACK_KV.delete(key);
  return json({ ok: true, deleted: key });
}
