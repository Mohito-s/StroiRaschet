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
