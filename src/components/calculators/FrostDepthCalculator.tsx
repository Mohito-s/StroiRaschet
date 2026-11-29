import { useState, useEffect, useMemo } from 'preact/hooks';
import { calculateFrostDepth, type SoilType, type ThermalMode, type FrostDepthResult } from '../../lib/calc/frostDepth';
import { RUSSIAN_CITIES_CLIMATE, SOIL_FROST_COEFFICIENTS } from '../../data/engineeringNorms';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlBoolean, syncUrlParams } from '../../lib/calc/urlSync';

export interface FrostDepthCalculatorProps {
  initialCityId?: string;
}

export function FrostDepthCalculator({ initialCityId }: FrostDepthCalculatorProps = {}) {
  const urlCity = getUrlString('city', '');
  const resolvedInitial = initialCityId && RUSSIAN_CITIES_CLIMATE[initialCityId]
    ? initialCityId
    : (urlCity && RUSSIAN_CITIES_CLIMATE[urlCity] ? urlCity : 'moscow');

  const [cityId, setCityId] = useState<string>(resolvedInitial);
  const [isCustomMt, setIsCustomMt] = useState<boolean>(() => getUrlString('custom_mt', '') !== '');
  const [customMt, setCustomMt] = useState<string>(() => getUrlString('custom_mt', RUSSIAN_CITIES_CLIMATE[resolvedInitial]?.Mt.toFixed(1) || '23.0'));
  const [soilType, setSoilType] = useState<SoilType>(() => {
    const s = getUrlString('soil', 'clay_loam') as SoilType;
    return ['clay_loam', 'sandy_loam', 'sand_medium_coarse', 'coarse_gravel'].includes(s) ? s : 'clay_loam';
  });
  const [thermalMode, setThermalMode] = useState<ThermalMode>(() => {
    const t = getUrlString('thermal', 'slab_ground') as ThermalMode;
    return ['unheated', 'insulated_floor', 'slab_ground', 'basement'].includes(t) ? t : 'slab_ground';
  });
  const [hasInsulatedSkirt, setHasInsulatedSkirt] = useState<boolean>(() => getUrlBoolean('skirt', true));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      city: !initialCityId && cityId !== 'moscow' ? cityId : undefined,
      custom_mt: isCustomMt ? customMt : undefined,
      soil: soilType !== 'clay_loam' ? soilType : undefined,
      thermal: thermalMode !== 'slab_ground' ? thermalMode : undefined,
      skirt: !hasInsulatedSkirt ? false : undefined
    });
  }, [cityId, isCustomMt, customMt, soilType, thermalMode, hasInsulatedSkirt, initialCityId]);

  const result = useMemo<FrostDepthResult | null>(() => {
    try {
      const mtVal = isCustomMt ? (parseFloat(customMt.replace(',', '.')) || 0) : undefined;
      return calculateFrostDepth({
        cityId: isCustomMt ? undefined : cityId,
        customMt: mtVal,
        soilType,
        thermalMode,
        hasInsulatedSkirt
      });
    } catch {
      return null;
    }
  }, [cityId, isCustomMt, customMt, soilType, thermalMode, hasInsulatedSkirt]);

  const soilOptions = [
    { value: 'clay_loam' as SoilType, label: 'Суглинок / Глина' },
    { value: 'sandy_loam' as SoilType, label: 'Супесь / Мелкий песок' },
    { value: 'sand_medium_coarse' as SoilType, label: 'Песок средний / Крупный' },
    { value: 'coarse_gravel' as SoilType, label: 'Гравий / Щебень' }
  ];

  const thermalOptions = [
    { value: 'unheated' as ThermalMode, label: 'Неотапливаемое (kh=1.1)' },
    { value: 'insulated_floor' as ThermalMode, label: 'Полы по лагам (kh=0.8)' },
    { value: 'slab_ground' as ThermalMode, label: 'Плита по грунту (kh=0.5)' },
    { value: 'basement' as ThermalMode, label: 'С подвалом (kh=0.4)' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const cityName = isCustomMt ? `Своё Mt (${customMt})` : (RUSSIAN_CITIES_CLIMATE[cityId]?.city || 'Город');
    const summary = `Глубина промерзания в г. ${cityName}: расчётная ${result.designFrostDepthM} м (нормативная ${result.normativeFrostDepthM} м). Подошва фундамента: от ${result.recommendedFoundationDepthM} м.`;

    const heavingBadgeColors = {
      'сильнопучинистый': 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
      'среднепучинистый': 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
      'слабопучинистый': 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30',
      'непучинистый': 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
    }[result.frostHeavingRisk];

    return (
      <div class="space-y-5" aria-live="polite">
        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold block mb-1">
              Расчетная глубина (df)
            </span>
            <div class="text-3xl sm:text-4xl font-black text-amber-800 dark:text-amber-400 font-mono truncate">
              {result.designFrostDepthM} <span class="text-lg font-sans text-amber-700 dark:text-amber-300">м</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Нормативная dfn: {result.normativeFrostDepthM} м
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Заложение подошвы
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              {result.recommendedFoundationDepthM} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">м</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Ниже расчетного промерзания
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-bold block mb-1">
              Пучинистость основания
            </span>
            <div class="mt-1">
              <span class={`inline-block px-3 py-1 rounded-full text-xs font-bold border capitalize ${heavingBadgeColors}`}>
                {result.frostHeavingRisk}
              </span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-2 block">
              Тип грунта: {result.soilName}
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-glubiny-promerzaniya"
          calcName="Глубина промерзания грунта"
          defaultTitle={`Промерзание (${cityName}): ${result.designFrostDepthM} м`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Коэффициент</th>
                <th class="px-3.5 py-2.5">Обозначение</th>
                <th class="px-3.5 py-2.5">Значение</th>
                <th class="px-3.5 py-2.5">Стандарт</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Коэффициент грунта d0</td>
                <td class="px-3.5 py-2 font-mono">d0</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.soilD0} м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 22.13330 п. 5.5.3</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Температурный индекс Mt</td>
                <td class="px-3.5 py-2 font-mono">Mt</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">
                  {isCustomMt ? customMt : RUSSIAN_CITIES_CLIMATE[cityId]?.Mt || 23.0}
                </td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 131.13330.2020</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Тепловое влияние здания kh</td>
                <td class="px-3.5 py-2 font-mono">kh</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.thermalKh}</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 22.13330 Табл. 5.2</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] space-y-2 text-xs text-[var(--text-muted)] leading-relaxed">
          <div class="font-bold text-[var(--text)] flex items-center gap-1.5">
            <span>🛡️</span> Инженерные рекомендации:
          </div>
          {result.recommendations.map((rec, i) => (
            <p key={i}>• {rec}</p>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-8 items-start">
      <div class="calculator-inputs no-print [@media(min-width:900px)]:col-span-7 space-y-6">
        <div class="glass-card rounded-3xl p-6 sm:p-8 border border-[var(--border)] space-y-6">
          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Город или климатическая зона (СП 131.13330.2020)
            </label>
            {!isCustomMt ? (
              <select
                value={cityId}
                onChange={(e) => setCityId((e.target as HTMLSelectElement).value)}
                class="w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] text-sm font-medium"
              >
                {Object.entries(RUSSIAN_CITIES_CLIMATE).map(([key, data]) => (
                  <option key={key} value={key}>
                    {data.city} ({data.region}) — Mt = {data.Mt}
                  </option>
                ))}
              </select>
            ) : (
              <div class="space-y-1">
                <input
                  type="text"
                  value={customMt}
                  onInput={(e) => setCustomMt((e.target as HTMLInputElement).value)}
                  placeholder="23.0"
                  class="w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] text-sm font-mono"
                />
                <span class="text-[11px] text-[var(--text-muted)]">
                  Сумма абсолютных среднемесячных отрицательных температур (из табл. СП 131)
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsCustomMt(!isCustomMt)}
              class="text-xs text-[var(--accent)] hover:underline font-semibold block"
            >
              {isCustomMt ? '← Выбрать город из списка' : '+ Ввести Mt вручную'}
            </button>
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Тип грунта на участке (СП 22.13330 п. 5.5.3)
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {soilOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSoilType(opt.value)}
                  class={`p-3 text-left rounded-xl border text-xs font-semibold transition-all ${
                    soilType === opt.value
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  <div class="font-bold text-[var(--text)]">{opt.label}</div>
                  <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                    d0 = {SOIL_FROST_COEFFICIENTS[opt.value].d0} м
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Конструкция здания и тепловой режим (kh)
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {thermalOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setThermalMode(opt.value)}
                  class={`p-3 text-left rounded-xl border text-xs font-semibold transition-all ${
                    thermalMode === opt.value
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div class="pt-2 border-t border-[var(--border)]">
            <label class="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={hasInsulatedSkirt}
                onChange={(e) => setHasInsulatedSkirt((e.target as HTMLInputElement).checked)}
                class="w-5 h-5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
              />
              <span class="text-xs sm:text-sm font-medium text-[var(--text)]">
                Утеплённая отмостка (XPS ≥ 50 мм шириной от 1.0 м)
              </span>
            </label>
          </div>
        </div>

        <div class="block [@media(min-width:900px)]:hidden no-print">
          <div class="glass-card rounded-3xl p-6 border border-[var(--border)]">
            <h3 class="text-base font-bold text-[var(--text)] mb-4">Результаты расчёта</h3>
            {renderResults()}
          </div>
        </div>
      </div>

      <div id="calculator-result" class="calculator-result-card hidden [@media(min-width:900px)]:block [@media(min-width:900px)]:col-span-5 sticky top-24">
        <div class="glass-card rounded-3xl p-6 sm:p-7 border border-[var(--border)]">
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка инженерного расчёта</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Расчетное df</span>
              <span class="text-xl font-bold font-mono text-[var(--accent)]">{result.designFrostDepthM} м</span>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              class="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--bg)] font-bold text-xs shadow-lg"
            >
              Подробный отчет
            </button>
          </div>
        </div>
      )}

      {isMobileDrawerOpen && (
        <div class="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm [@media(min-width:900px)]:hidden">
          <div class="bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto space-y-4">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет СП 22.13330</h3>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                class="w-8 h-8 rounded-full bg-[var(--surface-hover)] text-[var(--text)] flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>
            {renderResults()}
          </div>
        </div>
      )}
    </div>
  );
}
