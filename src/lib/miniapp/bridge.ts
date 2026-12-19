/**
 * bridge.ts
 * Универсальный адаптер Mini App для Telegram (window.Telegram.WebApp)
 * и российского мессенджера MAX (window.WebApp / https://st.max.ru/js/max-web-app.js).
 *
 * Архитектурный принцип Zero-Overhead для SEO и РФ-браузеров:
 *  - В обычном браузере не делает НИ ОДНОГО внешнего сетевого запроса (telegram.org / st.max.ru не грузятся).
 *  - При запуске внутри Telegram или MAX (или с ?miniapp=1 для предпросмотра)
 *    активирует компактный нативный режим (data-miniapp), разворачивает WebView,
 *    синхронизирует тему, кнопку «Назад», виброотклик и диплинки startapp.
 */

export type MiniAppHost = 'telegram' | 'max' | 'preview' | 'browser';

interface MiniAppBackButton {
  show?: () => void;
  hide?: () => void;
  onClick?: (cb: () => void) => void;
  offClick?: (cb: () => void) => void;
}

interface MiniAppHaptic {
  impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  selectionChanged?: () => void;
}

interface GenericWebApp {
  initData?: string;
  initDataUnsafe?: { start_param?: string };
  platform?: string;
  colorScheme?: 'light' | 'dark';
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  BackButton?: MiniAppBackButton;
  HapticFeedback?: MiniAppHaptic;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: GenericWebApp };
    WebApp?: GenericWebApp;
    __miniAppHost?: MiniAppHost;
    __miniAppInitialized?: boolean;
  }
}

const START_PARAM_ALIASES: Record<string, string> = {
  katalog: '/kalkulyatory/',
  stati: '/stati/',
  beton: '/kalkulyatory/kalkulyator-betona/',
  armatura: '/kalkulyatory/kalkulyator-armatury/',
  kirpich: '/kalkulyatory/kalkulyator-kirpicha/',
  gazobeton: '/kalkulyatory/kalkulyator-gazobetona/',
  pilomaterialy: '/kalkulyatory/kalkulyator-pilomaterialov/',
  krovlya: '/kalkulyatory/kalkulyator-krovli/',
  plitka: '/kalkulyatory/kalkulyator-plitki/',
  styazhka: '/kalkulyatory/kalkulyator-styazhki/',
  shtukaturka: '/kalkulyatory/kalkulyator-shtukaturki/',
  shpaklevka: '/kalkulyatory/kalkulyator-shpaklevki/',
  gipsokarton: '/kalkulyatory/kalkulyator-gipsokartona/',
  lestnica: '/kalkulyatory/kalkulyator-lestnicy/',
  sneg: '/kalkulyatory/kalkulyator-snegovoy-nagruzki/',
  promerzanie: '/kalkulyatory/kalkulyator-glubiny-promerzaniya/',
  uteplenie: '/kalkulyatory/kalkulyator-utepleniya/',
  kabel: '/kalkulyatory/kalkulyator-secheniya-kabelya/',
  septik: '/kalkulyatory/kalkulyator-septika/',
  ventilyaciya: '/kalkulyatory/kalkulyator-ventilyacii/'
};

export interface DetectInput {
  search: string;
  hash: string;
  userAgent: string;
  hasTelegramWebApp: boolean;
  hasMaxWebApp: boolean;
}

export function detectMiniAppHost(input: DetectInput): MiniAppHost {
  const { search, hash, userAgent, hasTelegramWebApp, hasMaxWebApp } = input;
  const combined = `${search}&${hash}`;

  if (
    hasTelegramWebApp ||
    /tgWebAppData=|tgWebAppPlatform=|tgWebAppVersion=|tgWebAppStartParam=/i.test(combined) ||
    /Telegram/i.test(userAgent)
  ) {
    return 'telegram';
  }

  if (
    hasMaxWebApp ||
    /WebAppData=|WebAppPlatform=|max_app=1/i.test(combined) ||
    /\bMAX\b|MaxApp/i.test(userAgent)
  ) {
    return 'max';
  }

  if (/(?:^|[?&])miniapp=1(?:&|$)/i.test(search)) {
    return 'preview';
  }

  return 'browser';
}

export function resolveStartParamPath(rawParam: string | null | undefined): string | null {
  if (!rawParam) return null;
  const cleaned = rawParam.trim().toLowerCase();
  if (!cleaned || cleaned.length > 96) return null;

  if (START_PARAM_ALIASES[cleaned]) {
    return START_PARAM_ALIASES[cleaned];
  }

  if (cleaned.startsWith('article__')) {
    const slug = cleaned.slice('article__'.length);
    if (/^[a-z0-9-]+$/.test(slug)) {
      return `/stati/${slug}/`;
    }
    return null;
  }

  if (cleaned.startsWith('kalkulyator-') && /^[a-z0-9-]+$/.test(cleaned)) {
    return `/kalkulyatory/${cleaned}/`;
  }

  return null;
}

function loadExternalScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
}

function getActiveWebApp(host: MiniAppHost): GenericWebApp | null {
  if (host === 'telegram') return window.Telegram?.WebApp ?? null;
  if (host === 'max') return window.WebApp ?? null;
  return null;
}

function syncMiniAppChrome(webApp: GenericWebApp | null): void {
  if (!webApp) return;
  try {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) {
      webApp.setHeaderColor?.(bg);
      webApp.setBackgroundColor?.(bg);
    }
  } catch {
    // ignore unsupported client versions
  }
}

function isRootMiniAppPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/' || clean === '/kalkulyatory';
}

let backButtonHandler: (() => void) | null = null;

export function syncMiniAppBackButton(): void {
  const host = window.__miniAppHost;
  if (!host || host === 'browser' || host === 'preview') return;
  const webApp = getActiveWebApp(host);
  const backBtn = webApp?.BackButton;
  if (!backBtn) return;

  if (backButtonHandler && backBtn.offClick) {
    backBtn.offClick(backButtonHandler);
  }

  if (isRootMiniAppPath(window.location.pathname)) {
    backBtn.hide?.();
    backButtonHandler = null;
    return;
  }

  backButtonHandler = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/kalkulyatory/';
    }
  };
  backBtn.onClick?.(backButtonHandler);
  backBtn.show?.();
}

export function triggerMiniAppHaptic(style: 'light' | 'medium' | 'selection' = 'light'): void {
  const host = window.__miniAppHost;
  if (!host || host === 'browser' || host === 'preview') return;
  const haptic = getActiveWebApp(host)?.HapticFeedback;
  if (!haptic) return;
  try {
    if (style === 'selection') {
      haptic.selectionChanged?.();
    } else {
      haptic.impactOccurred?.(style);
    }
  } catch {
    // ignore on desktop clients
  }
}

export function applyMiniAppAttribute(): void {
  const host = window.__miniAppHost;
  if (host && host !== 'browser') {
    document.documentElement.setAttribute('data-miniapp', host);
  }
}

export async function initMiniAppBridge(): Promise<MiniAppHost> {
  if (typeof window === 'undefined') return 'browser';

  const existingHost = window.__miniAppHost;
  const tgObj = window.Telegram?.WebApp;
  const maxObj = window.WebApp;

  const detected =
    existingHost ||
    detectMiniAppHost({
      search: window.location.search,
      hash: window.location.hash,
      userAgent: navigator.userAgent || '',
      hasTelegramWebApp: Boolean(tgObj && (tgObj.initData || (tgObj.platform && tgObj.platform !== 'unknown'))),
      hasMaxWebApp: Boolean(maxObj && (maxObj.initData || (maxObj.platform && maxObj.platform !== 'unknown')))
    });

  window.__miniAppHost = detected;

  if (detected === 'browser') {
    return 'browser';
  }

  applyMiniAppAttribute();

  if (window.__miniAppInitialized) {
    syncMiniAppBackButton();
    syncMiniAppChrome(getActiveWebApp(detected));
    return detected;
  }
  window.__miniAppInitialized = true;

  // Загружаем официальный SDK только внутри соответствующего мессенджера
  if (detected === 'telegram' && !window.Telegram?.WebApp) {
    await loadExternalScript('https://telegram.org/js/telegram-web-app.js');
  } else if (detected === 'max' && !window.WebApp) {
    await loadExternalScript('https://st.max.ru/js/max-web-app.js');
  }

  const webApp = getActiveWebApp(detected);
  if (webApp) {
    try {
      webApp.ready?.();
      webApp.expand?.();

      // Если пользователь ещё не выбирал тему вручную — подстраиваем под тему мессенджера
      const hasSavedTheme = Boolean(localStorage.getItem('stroycalc_theme') || localStorage.getItem('stroicalc_theme'));
      if (!hasSavedTheme && webApp.colorScheme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
      }

      syncMiniAppChrome(webApp);
      window.addEventListener('theme-change', () => syncMiniAppChrome(webApp));

      // Одноразовый диплинк startapp (например, t.me/stroyraschet_top_bot/app?startapp=beton)
      const params = new URLSearchParams(window.location.search);
      const startParam = webApp.initDataUnsafe?.start_param || params.get('tgWebAppStartParam') || params.get('startapp');
      const targetPath = resolveStartParamPath(startParam);
      if (targetPath && sessionStorage.getItem('miniapp_start_handled') !== startParam) {
        sessionStorage.setItem('miniapp_start_handled', startParam || '1');
        if (window.location.pathname !== targetPath) {
          window.location.replace(targetPath);
          return detected;
        }
      }
    } catch {
      // safe fallback
    }
  }

  syncMiniAppBackButton();

  // Мягкий тактильный отклик на клики по кнопкам внутри Mini App
  document.addEventListener(
    'click',
    (e) => {
      const btn = (e.target as HTMLElement | null)?.closest('button');
      if (btn) triggerMiniAppHaptic('light');
    },
    { passive: true }
  );

  return detected;
}
