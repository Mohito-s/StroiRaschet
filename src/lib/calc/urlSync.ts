/**
 * urlSync.ts
 * Утилита двусторонней синхронизации параметров строительных калькуляторов с URL (Столп 3).
 * Реализует шеринг точного инженерного расчёта в 1 клик через URL query params и history.replaceState.
 */

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingParams: Record<string, string | number | boolean | null | undefined> | null = null;

/**
 * Безопасное чтение строкового параметра из URL (SSR-safe).
 */
export function getUrlString(key: string, defaultValue: string): string {
  if (typeof window === 'undefined' || !window.location) return defaultValue;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get(key);
    return val !== null && val.trim() !== '' ? val.trim() : defaultValue;
  } catch {
    return defaultValue;
  }
}

/**
 * Безопасное чтение числового параметра из URL.
 */
export function getUrlNumber(key: string, defaultValue: number): number {
  if (typeof window === 'undefined' || !window.location) return defaultValue;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get(key);
    if (val === null || val.trim() === '') return defaultValue;
    const parsed = Number(val.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : defaultValue;
  } catch {
    return defaultValue;
  }
}

/**
 * Безопасное чтение булевого параметра из URL.
 */
export function getUrlBoolean(key: string, defaultValue: boolean): boolean {
  if (typeof window === 'undefined' || !window.location) return defaultValue;
  try {
    const params = new URLSearchParams(window.location.search);
    const val = params.get(key);
    if (val === null) return defaultValue;
    return val === '1' || val === 'true';
  } catch {
    return defaultValue;
  }
}

/**
 * Применяет параметры к URL немедленно через history.replaceState.
 */
function applyParams(params: Record<string, string | number | boolean | null | undefined>): void {
  if (typeof window === 'undefined' || !window.history || !window.location) return;

  try {
    const currentUrl = new URL(window.location.href);
    const searchParams = currentUrl.searchParams;

    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') {
        searchParams.delete(key);
      } else {
        searchParams.set(key, String(value));
      }
    }

    const newQuery = searchParams.toString();
    const newRelativePathQuery = currentUrl.pathname + (newQuery ? '?' + newQuery : '') + currentUrl.hash;
    
    // Обновляем адресную строку браузера без перезагрузки страницы
    window.history.replaceState(window.history.state, '', newRelativePathQuery);
  } catch {
    // Безопасный фоллбек при сбоях History API
  }
}

/**
 * Синхронизирует параметры калькулятора с URL с дебаунсом (250мс по умолчанию),
 * чтобы ввод с клавиатуры не нагружал процессор и не тормозил интерфейс.
 */
export function syncUrlParams(
  params: Record<string, string | number | boolean | null | undefined>,
  debounceMs = 250
): void {
  if (typeof window === 'undefined') return;

  pendingParams = { ...(pendingParams || {}), ...params };

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  if (debounceMs <= 0) {
    flushUrlParams();
    return;
  }

  debounceTimer = setTimeout(() => {
    flushUrlParams();
  }, debounceMs);
}

/**
 * Немедленно применяет отложенные параметры к URL.
 * Вызывается перед копированием ссылки или открытием диалога шаринга.
 */
export function flushUrlParams(): void {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  if (pendingParams) {
    const toApply = pendingParams;
    pendingParams = null;
    applyParams(toApply);
  }
}

/**
 * Возвращает полный абсолютный URL с текущими параметрами для шаринга в соцсетях/мессенджерах.
 */
export function getShareableUrl(
  extraParams?: Record<string, string | number | boolean | null | undefined>
): string {
  if (typeof window === 'undefined' || !window.location) return '';
  flushUrlParams();

  if (!extraParams) {
    return window.location.href;
  }

  try {
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(extraParams)) {
      if (v === undefined || v === null || v === '') {
        url.searchParams.delete(k);
      } else {
        url.searchParams.set(k, String(v));
      }
    }
    return url.toString();
  } catch {
    return window.location.href;
  }
}
