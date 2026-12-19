export interface SavedCalculation {
  id: string;
  title: string;
  calcSlug: string;
  calcName: string;
  summary: string;
  date: string;
  timestamp: number;
  url: string;
  details?: Record<string, string | number>;
}

const STORAGE_KEY = 'stroycalc_my_house_v1';

export function getSavedCalculations(): SavedCalculation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCalculation(calc: Omit<SavedCalculation, 'id' | 'timestamp' | 'date'>): SavedCalculation {
  const calculations = getSavedCalculations();
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const newCalc: SavedCalculation = {
    ...calc,
    id: 'calc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    timestamp: Date.now(),
    date: dateFormatted
  };

  // Keep last 25 calculations
  const updated = [newCalc, ...calculations.filter(c => c.title !== newCalc.title || c.calcSlug !== newCalc.calcSlug)].slice(0, 25);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  // Dispatch event so other components (e.g. RecentCalculations on homepage) update immediately
  window.dispatchEvent(new CustomEvent('my-house-updated', { detail: { count: updated.length } }));

  return newCalc;
}

export function deleteCalculation(id: string): void {
  const calculations = getSavedCalculations();
  const updated = calculations.filter(c => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('my-house-updated', { detail: { count: updated.length } }));
}

export function clearAllCalculations(): void {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('my-house-updated', { detail: { count: 0 } }));
}

/**
 * Генерирует CSV-строку (UTF-8 BOM с разделителем ;) для экспорта сметы в Microsoft Excel / МойСклад / 1С
 */
function escapeCsvCell(raw: string): string {
  let safe = String(raw || '').replace(/"/g, '""');
  // Prevent CSV / Excel formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(safe)) {
    safe = `'${safe}`;
  }
  return `"${safe}"`;
}

export function generateCalculationsCsv(calculations: SavedCalculation[]): string {
  const header = ['№', 'Калькулятор', 'Наименование расчёта', 'Объёмы и показатели', 'Дата', 'Ссылка на расчёт'];
  const rows = calculations.map((c, idx) => [
    idx + 1,
    escapeCsvCell(c.calcName || ''),
    escapeCsvCell(c.title || ''),
    escapeCsvCell(c.summary || ''),
    escapeCsvCell(c.date || ''),
    escapeCsvCell(c.url || '')
  ]);

  return '\uFEFF' + [header.join(';'), ...rows.map(r => r.join(';'))].join('\r\n');
}

/**
 * Скачивание сметы в файл .csv
 */
export function downloadCalculationsCsv(): void {
  if (typeof window === 'undefined') return;
  const calculations = getSavedCalculations();
  if (calculations.length === 0) return;

  const csvContent = generateCalculationsCsv(calculations);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const dateStr = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `stroyraschet_smeta_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Форматирует сводную смету «Мой дом» в аккуратный текст для отправки прорабу в Telegram / WhatsApp
 */
export function generateCalculationsText(calculations: SavedCalculation[]): string {
  if (calculations.length === 0) return '';
  const dateStr = new Date().toLocaleDateString('ru-RU');
  const lines = [
    `📐 Сводная смета «Мой дом» — СтройРасчёт (${dateStr})`,
    `Всего позиций: ${calculations.length}`,
    ''
  ];

  calculations.forEach((c, idx) => {
    lines.push(`${idx + 1}. ${c.title} [${c.calcName}]`);
    lines.push(`   ${c.summary}`);
    if (c.url) lines.push(`   Ссылка: ${c.url}`);
    lines.push('');
  });

  return lines.join('\n').trim();
}

/**
 * Экспорт резервной копии «Мой дом» в JSON для переноса между телефоном и ПК
 */
export function exportCalculationsJson(calculations: SavedCalculation[]): string {
  return JSON.stringify(
    {
      format: 'stroyraschet-my-house',
      version: 1,
      exportedAt: new Date().toISOString(),
      items: calculations
    },
    null,
    2
  );
}

export function downloadCalculationsJson(): void {
  if (typeof window === 'undefined') return;
  const calculations = getSavedCalculations();
  if (calculations.length === 0) return;

  const jsonContent = exportCalculationsJson(calculations);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `stroyraschet_moy_dom_backup_${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/**
 * Безопасный импорт резервной копии JSON в «Мой дом» (валидация полей, защита от XSS-URL)
 */
export function importCalculationsJson(rawJson: string): { imported: number; total: number } {
  const parsed = JSON.parse(rawJson) as { items?: unknown } | unknown[];
  const rawItems = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : null;
  if (!rawItems) {
    throw new Error('Неверный формат файла резервной копии.');
  }

  const sanitized: SavedCalculation[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 160) : '';
    const calcSlug = typeof rec.calcSlug === 'string' ? rec.calcSlug.trim().slice(0, 80) : '';
    const calcName = typeof rec.calcName === 'string' ? rec.calcName.trim().slice(0, 120) : 'Расчёт';
    const summary = typeof rec.summary === 'string' ? rec.summary.trim().slice(0, 500) : '';
    const date = typeof rec.date === 'string' ? rec.date.trim().slice(0, 40) : new Date().toLocaleDateString('ru-RU');
    const rawUrl = typeof rec.url === 'string' ? rec.url.trim() : '/';
    const safeUrl = /^https?:\/\/|^\//i.test(rawUrl) ? rawUrl : '/';

    if (!title || !summary) continue;

    sanitized.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id.slice(0, 60) : `imp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      calcSlug: calcSlug || 'imported',
      calcName,
      summary,
      date,
      timestamp: typeof rec.timestamp === 'number' && Number.isFinite(rec.timestamp) ? rec.timestamp : Date.now(),
      url: safeUrl
    });
  }

  if (sanitized.length === 0) {
    throw new Error('В файле не найдено ни одного корректного расчёта.');
  }

  const existing = getSavedCalculations();
  const merged = [...sanitized];
  for (const ex of existing) {
    const dup = merged.some((m) => m.title === ex.title && m.calcSlug === ex.calcSlug);
    if (!dup) merged.push(ex);
  }
  const capped = merged.slice(0, 25);

  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(capped));
    window.dispatchEvent(new CustomEvent('my-house-updated', { detail: { count: capped.length } }));
  }

  return { imported: sanitized.length, total: capped.length };
}
