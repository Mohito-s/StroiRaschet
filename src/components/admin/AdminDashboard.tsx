import { useEffect, useMemo, useState } from 'preact/hooks';

export interface SeedingPackItem {
  slug: string;
  title: string;
  normCode: string;
  categoryLabel: string;
  publishDate: string;
  pikabu: string;
  vc: string;
  dzen: string;
  vk: string;
  ok: string;
}

interface InboxItem {
  key: string;
  id: string;
  source: 'web' | 'email';
  topic: 'error' | 'idea' | 'review' | 'other';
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

interface InboxStats {
  total: number;
  newCount: number;
  webCount: number;
  emailCount: number;
  topPages: { page: string; count: number }[];
}

interface Props {
  seedingPacks: SeedingPackItem[];
  siteUrl: string;
}

type AdminTab = 'inbox' | 'seeding' | 'analytics';
type InboxFilter = 'all' | 'new' | 'web' | 'email' | 'error' | 'idea';
type CopyPlatform = 'pikabu' | 'vc' | 'dzen' | 'vk' | 'ok';

const TOKEN_STORAGE_KEY = 'stroyraschet_admin_token_session';

const TOPIC_LABELS: Record<InboxItem['topic'], string> = {
  error: 'Ошибка в формуле',
  idea: 'Идея калькулятора',
  review: 'Отзыв / вопрос',
  other: 'Другое'
};

const STATUS_LABELS: Record<InboxItem['status'], string> = {
  new: 'Новое',
  in_progress: 'В работе',
  done: 'Готово',
  archived: 'Архив'
};

const PLATFORM_LABELS: Record<CopyPlatform, string> = {
  pikabu: 'Пикабу',
  vc: 'VC.ru',
  dzen: 'Дзен',
  vk: 'ВК',
  ok: 'ОК'
};

function formatRuDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function extractEmail(item: InboxItem): string | null {
  const candidate = item.fromEmail || item.contact || '';
  const match = candidate.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match ? match[0] : null;
}

export default function AdminDashboard({ seedingPacks, siteUrl }: Props) {
  const [tab, setTab] = useState<AdminTab>('inbox');
  const [token, setToken] = useState<string>('');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [authorized, setAuthorized] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [items, setItems] = useState<InboxItem[]>([]);
  const [stats, setStats] = useState<InboxStats>({
    total: 0,
    newCount: 0,
    webCount: 0,
    emailCount: 0,
    topPages: []
  });
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [busyKey, setBusyKey] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');
  const [previewPack, setPreviewPack] = useState<{ slug: string; platform: CopyPlatform } | null>(null);

  async function fetchInbox(explicitToken?: string) {
    setLoading(true);
    setErrorMsg('');
    const activeToken = explicitToken !== undefined ? explicitToken : token;
    const headers: Record<string, string> = {};
    if (activeToken) {
      headers['Authorization'] = `Bearer ${activeToken}`;
    }

    try {
      const res = await fetch('/api/admin/feedback', { headers, cache: 'no-store' });
      if (res.status === 401) {
        setAuthorized(false);
        setLoading(false);
        if (explicitToken) {
          setErrorMsg('Неверный токен доступа. Проверьте значение ADMIN_API_TOKEN.');
        }
        return;
      }

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        items?: InboxItem[];
        stats?: InboxStats;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || `Ошибка сервера (HTTP ${res.status})`);
        setLoading(false);
        return;
      }

      setAuthorized(true);
      setItems(data.items || []);
      if (data.stats) setStats(data.stats);
      if (activeToken && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, activeToken);
      }
    } catch {
      setErrorMsg('Не удалось связаться с /api/admin/feedback (в локальном dev-режиме API доступен только на Cloudflare Pages).');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(TOKEN_STORAGE_KEY) || '' : '';
    if (saved) setToken(saved);
    fetchInbox(saved);
  }, []);

  async function handleLogin(e: Event) {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned) return;
    setToken(cleaned);
    await fetchInbox(cleaned);
  }

  function handleLogout() {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    setToken('');
    setTokenInput('');
    setAuthorized(false);
    setItems([]);
  }

  async function updateStatus(key: string, status: InboxItem['status']) {
    setBusyKey(key);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    try {
      const res = await fetch('/api/admin/feedback', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ key, status })
      });
      if (res.ok) {
        setItems((prev) => prev.map((it) => (it.key === key ? { ...it, status } : it)));
        setStats((prev) => {
          const nextItems = items.map((it) => (it.key === key ? { ...it, status } : it));
          return { ...prev, newCount: nextItems.filter((i) => i.status === 'new').length };
        });
      }
    } finally {
      setBusyKey('');
    }
  }

  async function deleteRecord(key: string) {
    setBusyKey(key);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    try {
      const res = await fetch(`/api/admin/feedback?key=${encodeURIComponent(key)}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        const next = items.filter((it) => it.key !== key);
        setItems(next);
        setStats((prev) => ({
          ...prev,
          total: next.length,
          newCount: next.filter((i) => i.status === 'new').length,
          webCount: next.filter((i) => i.source === 'web').length,
          emailCount: next.filter((i) => i.source === 'email').length
        }));
      }
    } finally {
      setBusyKey('');
    }
  }

  async function copyDraft(pack: SeedingPackItem, platform: CopyPlatform) {
    const text = pack[platform];
    try {
      await navigator.clipboard.writeText(text);
      const id = `${pack.slug}:${platform}`;
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? '' : cur)), 2000);
    } catch {
      setPreviewPack({ slug: pack.slug, platform });
    }
  }

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'all') return true;
      if (filter === 'new') return item.status === 'new';
      if (filter === 'web') return item.source === 'web';
      if (filter === 'email') return item.source === 'email';
      return item.topic === filter;
    });
  }, [items, filter]);

  const activePreviewText = useMemo(() => {
    if (!previewPack) return '';
    const pack = seedingPacks.find((p) => p.slug === previewPack.slug);
    return pack ? pack[previewPack.platform] : '';
  }, [previewPack, seedingPacks]);

  if (!authorized && !loading) {
    return (
      <div class="max-w-md mx-auto my-12 glass-card rounded-3xl p-6 sm:p-8 border border-[var(--border)] space-y-5">
        <div class="space-y-1">
          <span class="inline-block px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--accent)]">
            ЗАКРЫТЫЙ КОНТУР
          </span>
          <h1 class="text-2xl font-extrabold text-[var(--text)] tracking-tight">
            Кабинет владельца
          </h1>
          <p class="text-xs text-[var(--text-muted)] leading-relaxed">
            На боевом домене вход проходит автоматически через Cloudflare Access Zero Trust. Для прямого доступа введите <code class="font-mono text-[var(--accent)]">ADMIN_API_TOKEN</code> (хранится только в текущей вкладке).
          </p>
        </div>

        <form onSubmit={handleLogin} class="space-y-3">
          <div>
            <label for="admin-token-input" class="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
              Токен доступа
            </label>
            <input
              id="admin-token-input"
              type="password"
              autocomplete="current-password"
              value={tokenInput}
              onInput={(e) => setTokenInput((e.target as HTMLInputElement).value)}
              placeholder="Вставьте ADMIN_API_TOKEN..."
              class="w-full px-3.5 py-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--accent)] min-h-[44px]"
            />
          </div>
          {errorMsg && (
            <p class="text-xs text-[var(--accent-2)] bg-[var(--surface-hover)] border border-[var(--border)] rounded-xl p-3">
              {errorMsg}
            </p>
          )}
          <button
            type="submit"
            class="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--btn-text)] text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            Войти в кабинет
          </button>
        </form>
      </div>
    );
  }

  return (
    <div class="space-y-6">
      {/* Top Bar */}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-[var(--text)] tracking-tight">
            Кабинет управления
          </h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">
            Единый Inbox (форма сайта + доменная почта), посевы в 1 клик и пульт аналитики.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchInbox()}
            disabled={loading}
            class="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] transition-all cursor-pointer"
          >
            {loading ? 'Обновляю...' : 'Обновить'}
          </button>
          {token && (
            <button
              type="button"
              onClick={handleLogout}
              class="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-muted)] transition-all cursor-pointer"
            >
              Выйти
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div class="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
        {(
          [
            ['inbox', `Inbox (${stats.newCount} новых / ${stats.total})`],
            ['seeding', `Посевы в 1 клик (${seedingPacks.length})`],
            ['analytics', 'Аналитика и сервисы']
          ] as [AdminTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            class={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              tab === id
                ? 'bg-[var(--accent)] text-[var(--btn-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: UNIFIED INBOX */}
      {tab === 'inbox' && (
        <div class="space-y-5">
          <h2 class="sr-only">Единый Inbox обращений и почты</h2>
          {/* KPI Strip */}
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Всего обращений', String(stats.total)],
              ['Новые', String(stats.newCount)],
              ['С формы сайта', String(stats.webCount)],
              ['С почты домена', String(stats.emailCount)]
            ].map(([label, value]) => (
              <div key={label} class="glass-card rounded-2xl p-4 border border-[var(--border)]">
                <div class="text-xs text-[var(--text-muted)]">{label}</div>
                <div class="text-2xl font-extrabold text-[var(--text)] mt-1 font-mono">{value}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div class="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Все'],
                ['new', 'Новые'],
                ['web', 'Сайт'],
                ['email', 'Email'],
                ['error', 'Ошибки'],
                ['idea', 'Идеи']
              ] as [InboxFilter, string][]
            ).map(([fId, fLabel]) => (
              <button
                key={fId}
                type="button"
                onClick={() => setFilter(fId)}
                class={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  filter === fId
                    ? 'bg-[var(--accent)] text-[var(--btn-text)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                {fLabel}
              </button>
            ))}
          </div>

          {/* Messages List */}
          {filteredItems.length === 0 ? (
            <div class="glass-card rounded-2xl p-8 border border-[var(--border)] text-center space-y-2">
              <div class="text-base font-bold text-[var(--text)]">Пока нет обращений по этому фильтру</div>
              <p class="text-xs text-[var(--text-muted)]">
                Отправьте тестовое сообщение через форму внизу любого калькулятора — оно мгновенно появится здесь.
              </p>
            </div>
          ) : (
            <div class="space-y-3">
              {filteredItems.map((item) => {
                const replyEmail = extractEmail(item);
                const isBusy = busyKey === item.key;
                return (
                  <article
                    key={item.key}
                    class="glass-card rounded-2xl p-4 sm:p-5 border border-[var(--border)] space-y-3"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-2 text-xs">
                        <span class="px-2.5 py-1 rounded-lg font-mono font-bold bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--accent)]">
                          {item.source === 'email' ? 'EMAIL' : 'САЙТ'}
                        </span>
                        <span class="px-2.5 py-1 rounded-lg font-semibold bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)]">
                          {TOPIC_LABELS[item.topic] || item.topic}
                        </span>
                        <span class="text-[var(--text-muted)] font-mono">{formatRuDate(item.createdAt)}</span>
                      </div>

                      <div class="flex items-center gap-2">
                        <select
                          aria-label="Статус обращения"
                          value={item.status}
                          disabled={isBusy}
                          onChange={(e) =>
                            updateStatus(item.key, (e.target as HTMLSelectElement).value as InboxItem['status'])
                          }
                          class="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs font-semibold text-[var(--text)] cursor-pointer"
                        >
                          {(Object.keys(STATUS_LABELS) as InboxItem['status'][]).map((st) => (
                            <option key={st} value={st}>
                              {STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => deleteRecord(item.key)}
                          class="min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
                          title="Удалить обращение"
                        >
                          Удалить
                        </button>
                      </div>
                    </div>

                    {item.subject && (
                      <div class="text-sm font-bold text-[var(--text)]">Тема: {item.subject}</div>
                    )}

                    <p class="text-sm text-[var(--text)] whitespace-pre-wrap leading-relaxed bg-[var(--surface-hover)] p-3.5 rounded-xl border border-[var(--border)]">
                      {item.message}
                    </p>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                      <div class="flex flex-wrap items-center gap-3">
                        {item.pageTitle && (
                          <span>
                            Страница: <strong class="text-[var(--text)]">{item.pageTitle}</strong>
                          </span>
                        )}
                        {(item.fromEmail || item.contact) && (
                          <span>
                            Контакт: <strong class="text-[var(--accent)]">{item.fromEmail || item.contact}</strong>
                          </span>
                        )}
                      </div>
                      {replyEmail && (
                        <a
                          href={`mailto:${replyEmail}?subject=${encodeURIComponent(`Re: ${item.subject || item.pageTitle || 'СтройРасчёт'}`)}`}
                          class="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[var(--accent)] font-semibold inline-flex items-center"
                        >
                          Ответить на {replyEmail}
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 1-CLICK SEEDING */}
      {tab === 'seeding' && (
        <div class="space-y-4">
          <div class="glass-card rounded-2xl p-4 border border-[var(--border)] text-xs text-[var(--text-muted)]">
            Нажмите на кнопку площадки — готовый текст с предзаполненным калькулятором, таблицей норм и UTM-метками скопируется в буфер обмена. Останется только вставить на Пикабу, VC.ru или Дзен.
          </div>

          {previewPack && (
            <div class="glass-card rounded-2xl p-4 sm:p-5 border border-[var(--accent)] space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="text-xs font-bold text-[var(--accent)]">
                  Предпросмотр ({PLATFORM_LABELS[previewPack.platform]}): {previewPack.slug}
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewPack(null)}
                  class="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--border)] text-xs font-semibold text-[var(--text)] cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
              <textarea
                readOnly
                rows={12}
                value={activePreviewText}
                class="w-full p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs font-mono text-[var(--text)]"
              />
            </div>
          )}

          <div class="space-y-3">
            {seedingPacks.map((pack) => (
              <div
                key={pack.slug}
                class="glass-card rounded-2xl p-4 sm:p-5 border border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--accent)]">
                    <span>{pack.normCode}</span>
                    <span class="text-[var(--text-muted)]">·</span>
                    <span class="text-[var(--text-muted)]">{pack.categoryLabel}</span>
                    <span class="text-[var(--text-muted)]">·</span>
                    <span class="text-[var(--text-muted)]">{pack.publishDate}</span>
                  </div>
                  <div class="text-sm sm:text-base font-bold text-[var(--text)]">{pack.title}</div>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  {(['pikabu', 'vc', 'dzen', 'vk', 'ok'] as CopyPlatform[]).map((platform) => {
                    const id = `${pack.slug}:${platform}`;
                    const isCopied = copiedId === id;
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => copyDraft(pack, platform)}
                        class={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isCopied
                            ? 'bg-[var(--accent)] text-[var(--btn-text)] border-[var(--accent)]'
                            : 'bg-[var(--surface-hover)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {isCopied ? 'Скопировано ✓' : PLATFORM_LABELS[platform]}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setPreviewPack({ slug: pack.slug, platform: 'pikabu' })}
                    class="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    Текст
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ANALYTICS & QUICK LINKS */}
      {tab === 'analytics' && (
        <div class="space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              ['Яндекс.Метрика', 'Источники переходов, Вебвизор, UTM-метки, отказы', 'https://metrika.yandex.ru/'],
              ['Яндекс.Вебмастер', 'Индексация, поисковые запросы, проверка sitemap', 'https://webmaster.yandex.ru/'],
              ['Google Search Console', 'Клики, показы и CTR в Google', 'https://search.google.com/search-console'],
              ['Cloudflare Pages & Analytics', 'Трафик CDN, KV, деплои и почтовый роутинг', 'https://dash.cloudflare.com/'],
              ['GitHub Actions (Автопостинг)', 'Запуск публикатора в Telegram/VK/OK в 1 клик', 'https://github.com/Mohito-s/StroiRaschet/actions'],
              ['RSS-лента сайта', 'Фид для автоимпорта в Яндекс.Дзен', `${siteUrl}/rss.xml`]
            ].map(([title, desc, href]) => (
              <a
                key={title}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                class="glass-card rounded-2xl p-5 border border-[var(--border)] hover:border-[var(--accent)] transition-all space-y-1.5 block"
              >
                <div class="text-sm font-extrabold text-[var(--text)]">{title} →</div>
                <p class="text-xs text-[var(--text-muted)] leading-relaxed">{desc}</p>
              </a>
            ))}
          </div>

          <div class="glass-card rounded-2xl p-5 border border-[var(--border)] space-y-3">
            <h2 class="text-sm font-extrabold text-[var(--text)]">
              Топ страниц по обращениям пользователей (из FEEDBACK_KV)
            </h2>
            {stats.topPages.length === 0 ? (
              <p class="text-xs text-[var(--text-muted)]">
                Статистика появится после первых обращений с сайта или писем на доменную почту.
              </p>
            ) : (
              <div class="space-y-2">
                {stats.topPages.map((row) => (
                  <div
                    key={row.page}
                    class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs"
                  >
                    <span class="font-semibold text-[var(--text)] truncate">{row.page}</span>
                    <span class="font-mono font-bold text-[var(--accent)] shrink-0">{row.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
