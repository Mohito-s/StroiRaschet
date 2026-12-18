import { useState, useEffect } from 'preact/hooks';
import { calculateSnowRafter, type SnowRegion, type RoofingType, type SnowRafterResult } from '../../lib/calc/snowRafter';
import { SNOW_REGIONS_SP20 } from '../../data/engineeringNorms';
import { CalculationActions } from './CalculationActions';
import { NumericInput } from './common/NumericInput';
import { SegmentedControl } from './common/SegmentedControl';
import { getUrlString, getUrlBoolean, syncUrlParams } from '../../lib/calc/urlSync';

export interface SnowRafterCalculatorProps {
  initialRegion?: SnowRegion;
}

const VALID_REGIONS: string[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

const VALID_ROOFING_TYPES: RoofingType[] = ['metallocherepica', 'profnastil', 'gibkaya_cherepica', 'natural_tile'];

export function SnowRafterCalculator({ initialRegion }: SnowRafterCalculatorProps = {}) {
  const defaultRegion: SnowRegion = initialRegion && VALID_REGIONS.includes(initialRegion) ? initialRegion : 'III';
  const [region, setRegion] = useState<SnowRegion>(() => {
    const r = getUrlString('reg', String(defaultRegion)) as SnowRegion;
    return VALID_REGIONS.includes(r) ? r : defaultRegion;
  });
  const [roofSlopeDeg, setRoofSlopeDeg] = useState<string>(() => getUrlString('slope', '25'));
  const [rafterLengthM, setRafterLengthM] = useState<string>(() => getUrlString('len', '4.0'));
  const [rafterStepM, setRafterStepM] = useState<string>(() => getUrlString('step', '0.6'));
  const [rafterWidthMm, setRafterWidthMm] = useState<string>(() => getUrlString('w', '50'));
  const [rafterHeightMm, setRafterHeightMm] = useState<string>(() => getUrlString('h', '200'));
  const [roofingType, setRoofingType] = useState<RoofingType>(() => {
    const rt = getUrlString('mat', 'metallocherepica') as RoofingType;
    return VALID_ROOFING_TYPES.includes(rt) ? rt : 'metallocherepica';
  });
  const [hasInsulation, setHasInsulation] = useState<boolean>(() => getUrlBoolean('insul', true));

  const [result, setResult] = useState<SnowRafterResult | null>(() => {
    try {
      const reg = (VALID_REGIONS.includes(getUrlString('reg', String(defaultRegion))) ? getUrlString('reg', String(defaultRegion)) : defaultRegion) as SnowRegion;
      const rawRt = getUrlString('mat', 'metallocherepica') as RoofingType;
      const rt: RoofingType = VALID_ROOFING_TYPES.includes(rawRt) ? rawRt : 'metallocherepica';
      return calculateSnowRafter({
        region: reg,
        roofSlopeDeg: parseFloat(getUrlString('slope', '25').replace(',', '.')) || 25,
        rafterLengthM: parseFloat(getUrlString('len', '4.0').replace(',', '.')) || 4.0,
        rafterStepM: parseFloat(getUrlString('step', '0.6').replace(',', '.')) || 0.6,
        rafterWidthMm: parseFloat(getUrlString('w', '50').replace(',', '.')) || 50,
        rafterHeightMm: parseFloat(getUrlString('h', '200').replace(',', '.')) || 200,
        roofingType: rt,
        hasInsulation: getUrlBoolean('insul', true)
      });
    } catch {
      return null;
    }
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const slope = parseFloat(roofSlopeDeg.replace(',', '.')) || 0;
      const len = parseFloat(rafterLengthM.replace(',', '.')) || 0;
      const step = parseFloat(rafterStepM.replace(',', '.')) || 0;
      const w = parseFloat(rafterWidthMm.replace(',', '.')) || 50;
      const h = parseFloat(rafterHeightMm.replace(',', '.')) || 150;

      if (len > 0 && step > 0 && w > 0 && h > 0) {
        const res = calculateSnowRafter({
          region,
          roofSlopeDeg: slope,
          rafterLengthM: len,
          rafterStepM: step,
          rafterWidthMm: w,
          rafterHeightMm: h,
          roofingType,
          hasInsulation
        });
        setResult(res);
      } else {
        setResult(null);
      }

      // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
      syncUrlParams({
        reg: region !== defaultRegion ? region : undefined,
        slope: roofSlopeDeg !== '25' ? roofSlopeDeg : undefined,
        len: rafterLengthM !== '4.0' ? rafterLengthM : undefined,
        step: rafterStepM !== '0.6' ? rafterStepM : undefined,
        w: rafterWidthMm !== '50' ? rafterWidthMm : undefined,
        h: rafterHeightMm !== '200' ? rafterHeightMm : undefined,
        mat: roofingType !== 'metallocherepica' ? roofingType : undefined,
        insul: !hasInsulation ? false : undefined
      });
    } catch {
      setResult(null);
    }
  }, [region, roofSlopeDeg, rafterLengthM, rafterStepM, rafterWidthMm, rafterHeightMm, roofingType, hasInsulation]);

  const roofingOptions = [
    { value: 'metallocherepica' as RoofingType, label: 'Металлочерепица' },
    { value: 'profnastil' as RoofingType, label: 'Профнастил' },
    { value: 'gibkaya_cherepica' as RoofingType, label: 'Гибкая черепица' },
    { value: 'natural_tile' as RoofingType, label: 'ЦПЧ / Керамика' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const summary = `Снеговой район ${region} (Sg = ${result.groundSnowLoadKgM2} кгс/м²): нагрузка на стропило ${result.rafterLinearLoadKgM} кгс/м. Напряжение: ${result.actualStressKgCm2} кгс/см² (${result.strengthUtilizationPercent}% от предела). Статус: ${result.isSafe ? 'ЗАПАС ОБЕСПЕЧЕН' : 'ПЕРЕГРУЗКА'}.`;

    return (
      <div class="space-y-5" aria-live="polite">
        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class={`p-4 sm:p-5 rounded-2xl border min-w-0 ${
            result.isSafe ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'
          }`}>
            <span class="text-xs uppercase tracking-wider font-bold block mb-1">
              {result.isSafe ? '✅ Прочность стропил' : '⚠️ Внимание: Перегрузка'}
            </span>
            <div class="text-3xl sm:text-4xl font-black font-mono truncate">
              {result.strengthUtilizationPercent}% <span class="text-lg font-sans">нагрузки</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              {result.actualStressKgCm2} из {result.maxAllowableStressKgCm2} кгс/см² (сосна 2с)
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold block mb-1">
              Нагрузка на скат
            </span>
            <div class="text-3xl sm:text-4xl font-black text-amber-800 dark:text-amber-400 font-mono truncate">
              {result.totalDesignLoadKgM2} <span class="text-lg font-sans text-amber-700 dark:text-amber-300">кгс/м²</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Погонная на балку: {result.rafterLinearLoadKgM} кгс/м
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Предельный шаг стропил
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              до {result.maxAllowableStepM} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">м</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Текущий выбранный шаг: {rafterStepM} м
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-snegovoy-nagruzki"
          calcName="Снеговая нагрузка на стропила"
          defaultTitle={`Стропила (${region} район, уклон ${roofSlopeDeg}°): ${result.isSafe ? 'Проходит' : 'Перегрузка'}`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Параметр</th>
                <th class="px-3.5 py-2.5">Значение</th>
                <th class="px-3.5 py-2.5">Ед.</th>
                <th class="px-3.5 py-2.5">СП / ГОСТ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Снеговой покров земли (Sg)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.groundSnowLoadKgM2}</td>
                <td class="px-3.5 py-2">кгс/м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 20.13330 Табл. 10.1</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Коэффициент формы кровли (μ)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.slopeFactorMu}</td>
                <td class="px-3.5 py-2">—</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 20.13330 Схема Б.1</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Изгибающий момент (Mmax)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.bendingMomentKgM}</td>
                <td class="px-3.5 py-2">кгс·м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">M = q·L²/8</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Момент сопротивления доски (W)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.sectionModulusCm3}</td>
                <td class="px-3.5 py-2">см³</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">W = b·h²/6</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1.5">
          <div class="font-bold text-[var(--text)]">📐 Инженерная оценка СП 64.13330:</div>
          {result.isSafe ? (
            <p>
              Стропильные балки сечением {rafterWidthMm}×{rafterHeightMm} мм с шагом {rafterStepM} м выдерживают полную расчетную снеговую нагрузку с запасом прочности {(100 - result.strengthUtilizationPercent)}%. Дополнительных подкосов не требуется.
            </p>
          ) : (
            <p class="text-rose-600 dark:text-rose-400 font-semibold">
              Внимание: Напряжения в стропиле превышают предел прочности древесины на {(result.strengthUtilizationPercent - 100)}%! Рекомендуется: увеличить высоту доски до 200–250 мм, уменьшить шаг стропил до {result.maxAllowableStepM} м, либо установить промежуточные прогоны или подкосы.
            </p>
          )}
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
              Снеговой район РФ (СП 20.13330.2016)
            </label>
            <select
              value={region}
              onChange={(e) => setRegion((e.target as HTMLSelectElement).value as SnowRegion)}
              class="w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] text-sm font-medium"
            >
              {Object.entries(SNOW_REGIONS_SP20).map(([k, reg]) => (
                <option key={k} value={k}>
                  Район {reg.region} (Sg = {reg.designSgKgM2} кгс/м²) — {reg.description}
                </option>
              ))}
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="roofSlopeDeg"
              label="Угол наклона ската (°)"
              value={roofSlopeDeg}
              onChange={setRoofSlopeDeg}
              min={5}
              max={85}
              step={1}
              presets={[
                { label: '15°', value: 15 },
                { label: '25° (стандарт)', value: 25 },
                { label: '35°', value: 35 },
                { label: '45°', value: 45 }
              ]}
              hint="При уклоне ≥ 60° снег сходит со ската (μ = 0)"
            />

            <NumericInput
              id="rafterLengthM"
              label="Длина стропильной ноги (м)"
              value={rafterLengthM}
              onChange={setRafterLengthM}
              min={1.0}
              max={12.0}
              step={0.1}
              presets={[
                { label: '3.0 м', value: 3.0 },
                { label: '4.0 м', value: 4.0 },
                { label: '5.0 м', value: 5.0 },
                { label: '6.0 м', value: 6.0 }
              ]}
              hint="Длина свободного пролета от мауэрлата до конька"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumericInput
              id="rafterStepM"
              label="Шаг стропил (м)"
              value={rafterStepM}
              onChange={setRafterStepM}
              min={0.3}
              max={1.5}
              step={0.05}
              presets={[
                { label: '0.6 м (под утеплитель)', value: 0.6 },
                { label: '0.8 м', value: 0.8 },
                { label: '1.0 м', value: 1.0 }
              ]}
            />

            <NumericInput
              id="rafterWidthMm"
              label="Ширина доски b (мм)"
              value={rafterWidthMm}
              onChange={setRafterWidthMm}
              min={40}
              max={150}
              step={10}
              presets={[
                { label: '50 мм', value: 50 },
                { label: '75 мм', value: 75 },
                { label: '100 мм', value: 100 }
              ]}
            />

            <NumericInput
              id="rafterHeightMm"
              label="Высота доски h (мм)"
              value={rafterHeightMm}
              onChange={setRafterHeightMm}
              min={100}
              max={300}
              step={25}
              presets={[
                { label: '150 мм', value: 150 },
                { label: '200 мм', value: 200 },
                { label: '250 мм', value: 250 }
              ]}
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Тип кровельного покрытия
            </label>
            <SegmentedControl
              options={roofingOptions}
              value={roofingType}
              onChange={(val) => setRoofingType(val as RoofingType)}
            />
          </div>

          <div class="pt-2 border-t border-[var(--border)]">
            <label class="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={hasInsulation}
                onChange={(e) => setHasInsulation((e.target as HTMLInputElement).checked)}
                class="w-5 h-5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
              />
              <span class="text-xs sm:text-sm font-medium text-[var(--text)]">
                Утеплённая мансарда (пирог минваты 200 мм + подшивка потолка)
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
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка прочности стропил</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Запас стропил</span>
              <span class={`text-xl font-bold font-mono ${result.isSafe ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                {result.strengthUtilizationPercent}% ({result.isSafe ? 'Норма' : 'Перегруз'})
              </span>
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
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет СП 20.13330</h3>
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
