import { useState, useEffect } from 'preact/hooks';
import { calculateCableSection, type CableCalcResult } from '../../lib/calc/cableSection';
import { CalculationActions } from './CalculationActions';
import { NumericInput } from './common/NumericInput';
import { SegmentedControl } from './common/SegmentedControl';
import { getUrlString, syncUrlParams } from '../../lib/calc/urlSync';

export function CableSectionCalculator() {
  const [powerKw, setPowerKw] = useState<string>(() => getUrlString('kw', '3.5'));
  const [voltage, setVoltage] = useState<'230' | '400'>(() => {
    const v = getUrlString('volt', '230');
    return v === '400' ? '400' : '230';
  });
  const [lengthMeters, setLengthMeters] = useState<string>(() => getUrlString('len', '20'));
  const [metal, setMetal] = useState<'copper' | 'aluminum'>(() => {
    const m = getUrlString('metal', 'copper');
    return m === 'aluminum' ? 'aluminum' : 'copper';
  });
  const [installation, setInstallation] = useState<'closed' | 'open'>(() => {
    const i = getUrlString('inst', 'closed');
    return i === 'open' ? 'open' : 'closed';
  });

  const [result, setResult] = useState<CableCalcResult | null>(() => {
    try {
      const kw = parseFloat(getUrlString('kw', '3.5').replace(',', '.')) || 3.5;
      const v = getUrlString('volt', '230') === '400' ? 400 : 230;
      const len = parseFloat(getUrlString('len', '20').replace(',', '.')) || 20;
      const met = getUrlString('metal', 'copper') === 'aluminum' ? 'aluminum' : 'copper';
      const inst = getUrlString('inst', 'closed') === 'open' ? 'open' : 'closed';
      return calculateCableSection({
        powerWatts: kw * 1000,
        voltage: v,
        lengthMeters: len,
        metal: met,
        installation: inst
      });
    } catch {
      return null;
    }
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const kw = parseFloat(powerKw.replace(',', '.')) || 0;
      const len = parseFloat(lengthMeters.replace(',', '.')) || 0;

      if (kw > 0 && len > 0) {
        const res = calculateCableSection({
          powerWatts: kw * 1000,
          voltage: voltage === '400' ? 400 : 230,
          lengthMeters: len,
          metal,
          installation
        });
        setResult(res);
      } else {
        setResult(null);
      }

      // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
      syncUrlParams({
        kw: powerKw !== '3.5' ? powerKw : undefined,
        volt: voltage !== '230' ? voltage : undefined,
        len: lengthMeters !== '20' ? lengthMeters : undefined,
        metal: metal !== 'copper' ? metal : undefined,
        inst: installation !== 'closed' ? installation : undefined
      });
    } catch {
      setResult(null);
    }
  }, [powerKw, voltage, lengthMeters, metal, installation]);

  const voltageOptions = [
    { value: '230' as const, label: '230 В (1 фаза)' },
    { value: '400' as const, label: '400 В (3 фазы)' }
  ];

  const metalOptions = [
    { value: 'copper' as const, label: 'Медь (Cu)' },
    { value: 'aluminum' as const, label: 'Алюминий (Al)' }
  ];

  const installOptions = [
    { value: 'closed' as const, label: 'В штробе / трубе (скрыто)' },
    { value: 'open' as const, label: 'Открыто в воздухе' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const summary = `Кабель ${result.cableLabelRecommendation}: сечение ${result.recommendedSectionMm2} мм² (ток ${result.currentAmps} А, доп. ${result.permissibleCurrentAmps} А). Падение напряжения: ${result.voltageDropPercent}%. Автомат защиты: ${result.recommendedBreakerAmps} А.`;

    return (
      <div class="space-y-5" aria-live="polite">
        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold block mb-1">
              Рекомендуемое сечение
            </span>
            <div class="text-3xl sm:text-4xl font-black text-amber-800 dark:text-amber-400 font-mono truncate">
              {result.recommendedSectionMm2} <span class="text-lg font-sans text-amber-700 dark:text-amber-300">мм²</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block truncate">
              Кабель: {result.cableLabelRecommendation}
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Расчётный ток нагрузки
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              {result.currentAmps} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">А</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Автомат защиты: {result.recommendedBreakerAmps} А (хар-ка B/C)
            </span>
          </div>

          <div class={`p-4 sm:p-5 rounded-2xl border min-w-0 ${
            result.isDropAcceptable ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'
          }`}>
            <span class="text-xs uppercase tracking-wider font-bold block mb-1">
              {result.isDropAcceptable ? 'Падение напряжения' : 'Превышение нормы ΔU'}
            </span>
            <div class="text-3xl sm:text-4xl font-black font-mono truncate text-emerald-800 dark:text-emerald-400">
              {result.voltageDropPercent}% <span class="text-base font-sans">({result.voltageDropVolts} В)</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Норма ПУЭ: до 5.0% (лимит: {result.limitingFactor === 'voltage_drop' ? 'падение напряжения' : 'нагрев'})
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-secheniya-kabelya"
          calcName="Сечение электрического кабеля"
          defaultTitle={`Кабель (${powerKw} кВт, ${voltage} В): ${result.recommendedSectionMm2} мм²`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Электротехнический параметр</th>
                <th class="px-3.5 py-2.5">Значение</th>
                <th class="px-3.5 py-2.5">Ед.</th>
                <th class="px-3.5 py-2.5">Стандарт</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Номинальная мощность нагрузки</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{powerKw}</td>
                <td class="px-3.5 py-2">кВт</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">P = I·U·cosφ</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Длительно допустимый ток кабеля</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.permissibleCurrentAmps}</td>
                <td class="px-3.5 py-2">А</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">ПУЭ-7 Табл. 1.3.4</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Номинал автоматического выключателя</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.recommendedBreakerAmps}</td>
                <td class="px-3.5 py-2">А</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">ГОСТ Р 50345-2010</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Потеря напряжения в линии</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.voltageDropPercent}</td>
                <td class="px-3.5 py-2">%</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 256.1325800 ≤ 5%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1.5">
          <div class="font-bold text-[var(--text)]">⚡ Инженерные требования ПУЭ-7:</div>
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
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="powerKw"
              label="Мощность потребителя (кВт)"
              value={powerKw}
              onChange={setPowerKw}
              min={0.1}
              max={150}
              step={0.5}
              presets={[
                { label: '2.2 кВт (стиралка)', value: 2.2 },
                { label: '3.5 кВт (розетки)', value: 3.5 },
                { label: '7.0 кВт (варочная)', value: 7.0 },
                { label: '15.0 кВт (ввод)', value: 15.0 }
              ]}
            />

            <NumericInput
              id="lengthMeters"
              label="Длина кабельной линии (м)"
              value={lengthMeters}
              onChange={setLengthMeters}
              min={1}
              max={300}
              step={1}
              presets={[
                { label: '10 м', value: 10 },
                { label: '20 м', value: 20 },
                { label: '50 м', value: 50 },
                { label: '80 м', value: 80 }
              ]}
              hint="От щитка до конечного потребителя"
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Напряжение и фазность сети
            </label>
            <SegmentedControl
              options={voltageOptions}
              value={voltage}
              onChange={(val) => setVoltage(val as '230' | '400')}
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Материал жил проводника
            </label>
            <SegmentedControl
              options={metalOptions}
              value={metal}
              onChange={(val) => setMetal(val as 'copper' | 'aluminum')}
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Способ прокладки линии
            </label>
            <SegmentedControl
              options={installOptions}
              value={installation}
              onChange={(val) => setInstallation(val as 'closed' | 'open')}
            />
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
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка подбора кабеля</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Сечение кабеля</span>
              <span class="text-xl font-bold font-mono text-[var(--accent)]">{result.recommendedSectionMm2} мм²</span>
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
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет ПУЭ-7</h3>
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
