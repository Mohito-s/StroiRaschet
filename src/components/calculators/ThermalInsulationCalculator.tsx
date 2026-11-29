import { useState, useEffect } from 'preact/hooks';
import {
  calculateThermalInsulation,
  type BaseWallMaterial,
  type InsulationMaterial,
  type ThermalCalcResult
} from '../../lib/calc/thermalInsulation';
import { RUSSIAN_CITIES_CLIMATE, THERMAL_MATERIALS } from '../../data/engineeringNorms';
import { CalculationActions } from './CalculationActions';
import { NumericInput } from './common/NumericInput';
import { SegmentedControl } from './common/SegmentedControl';
import { getUrlString, syncUrlParams } from '../../lib/calc/urlSync';

export function ThermalInsulationCalculator() {
  const [cityId, setCityId] = useState<string>(() => {
    const c = getUrlString('city', 'moscow');
    return RUSSIAN_CITIES_CLIMATE[c] ? c : 'moscow';
  });
  const [baseMaterial, setBaseMaterial] = useState<BaseWallMaterial>(() => {
    const m = getUrlString('base_mat', 'ceramic_brick_solid') as BaseWallMaterial;
    return THERMAL_MATERIALS[m] ? m : 'ceramic_brick_solid';
  });
  const [baseThicknessMm, setBaseThicknessMm] = useState<string>(() => getUrlString('base_t', '380'));
  const [insulationMaterial, setInsulationMaterial] = useState<InsulationMaterial>(() => {
    const ins = getUrlString('ins_mat', 'mineral_wool') as InsulationMaterial;
    return THERMAL_MATERIALS[ins] ? ins : 'mineral_wool';
  });
  const [wallAreaM2, setWallAreaM2] = useState<string>(() => getUrlString('area', '120'));

  const [result, setResult] = useState<ThermalCalcResult | null>(() => {
    try {
      const c = RUSSIAN_CITIES_CLIMATE[getUrlString('city', 'moscow')] ? getUrlString('city', 'moscow') : 'moscow';
      const m = THERMAL_MATERIALS[getUrlString('base_mat', 'ceramic_brick_solid')] ? getUrlString('base_mat', 'ceramic_brick_solid') as BaseWallMaterial : 'ceramic_brick_solid';
      const ins = THERMAL_MATERIALS[getUrlString('ins_mat', 'mineral_wool')] ? getUrlString('ins_mat', 'mineral_wool') as InsulationMaterial : 'mineral_wool';
      const thick = parseFloat(getUrlString('base_t', '380').replace(',', '.')) || 380;
      const area = parseFloat(getUrlString('area', '120').replace(',', '.')) || 120;
      return calculateThermalInsulation({
        cityId: c,
        baseMaterial: m,
        baseThicknessMm: thick,
        insulationMaterial: ins,
        wallAreaM2: area > 0 ? area : undefined
      });
    } catch {
      return null;
    }
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const thick = parseFloat(baseThicknessMm.replace(',', '.')) || 0;
      const area = parseFloat(wallAreaM2.replace(',', '.')) || 0;

      if (thick > 0) {
        const res = calculateThermalInsulation({
          cityId,
          baseMaterial,
          baseThicknessMm: thick,
          insulationMaterial,
          wallAreaM2: area > 0 ? area : undefined
        });
        setResult(res);
      } else {
        setResult(null);
      }

      // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
      syncUrlParams({
        city: cityId !== 'moscow' ? cityId : undefined,
        base_mat: baseMaterial !== 'ceramic_brick_solid' ? baseMaterial : undefined,
        base_t: baseThicknessMm !== '380' ? baseThicknessMm : undefined,
        ins_mat: insulationMaterial !== 'mineral_wool' ? insulationMaterial : undefined,
        area: wallAreaM2 !== '120' ? wallAreaM2 : undefined
      });
    } catch {
      setResult(null);
    }
  }, [cityId, baseMaterial, baseThicknessMm, insulationMaterial, wallAreaM2]);

  const baseOptions: { value: BaseWallMaterial; label: string }[] = [
    { value: 'gazobeton_d400', label: 'Газобетон D400' },
    { value: 'gazobeton_d500', label: 'Газобетон D500' },
    { value: 'ceramic_brick_solid', label: 'Кирпич полнотелый' },
    { value: 'ceramic_brick_hollow', label: 'Кирпич пустотелый' },
    { value: 'timber_pine', label: 'Брус хвойный' },
    { value: 'reinforced_concrete', label: 'Железобетон' }
  ];

  const insulationOptions = [
    { value: 'mineral_wool' as InsulationMaterial, label: 'Минвата (базальт)' },
    { value: 'expanded_polystyrene' as InsulationMaterial, label: 'Пенопласт (ППС)' },
    { value: 'extruded_polystyrene' as InsulationMaterial, label: 'Экструзия (XPS)' },
    { value: 'pir_board' as InsulationMaterial, label: 'PIR плита' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const cityName = RUSSIAN_CITIES_CLIMATE[cityId]?.city || 'Регион';
    const summary = `Теплоизоляция (${cityName}, ГСОП=${result.gsop}): норма СП 50.13330 Rreq = ${result.requiredR} м²·°C/Вт. Базовая стена: R = ${result.baseR}. Рекомендуемая толщина утеплителя: ${result.recommendedThicknessMm} мм. Экономия тепла: ${result.energySavingPercent}%.`;

    return (
      <div class="space-y-5" aria-live="polite">
        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class={`p-4 sm:p-5 rounded-2xl border min-w-0 ${
            result.isBaseSufficient ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'
          }`}>
            <span class="text-xs uppercase tracking-wider font-bold block mb-1">
              {result.isBaseSufficient ? 'Утеплитель не требуется' : 'Рекомендуемый утеплитель'}
            </span>
            <div class="text-3xl sm:text-4xl font-black font-mono truncate text-amber-800 dark:text-amber-400">
              {result.isBaseSufficient ? '0' : result.recommendedThicknessMm} <span class="text-lg font-sans">мм</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              {result.isBaseSufficient ? 'Стена удовлетворяет нормам СП' : `Расчетный минимум: ${result.exactInsulationThicknessMm} мм`}
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Теплосопротивление R
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              {result.finalR} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">м²·°C/Вт</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Норма СП 50.13330: {result.requiredR} м²·°C/Вт
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-bold block mb-1">
              Экономия теплопотерь
            </span>
            <div class="text-3xl sm:text-4xl font-black text-emerald-800 dark:text-emerald-400 font-mono truncate">
              {result.energySavingPercent}%
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              {result.totalAnnualSavingsKWh ? `Экономия: ${result.totalAnnualSavingsKWh} кВт·ч/сезон` : 'Снижение теплопотерь фасада'}
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-utepleniya"
          calcName="Теплоизоляция стен (ГСОП)"
          defaultTitle={`Утепление (${cityName}): ${result.isBaseSufficient ? 'Без утепления' : `${result.recommendedThicknessMm} мм`}`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Параметр конструкции</th>
                <th class="px-3.5 py-2.5">Значение</th>
                <th class="px-3.5 py-2.5">Ед.</th>
                <th class="px-3.5 py-2.5">Норматив</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Градусо-сутки (ГСОП)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.gsop}</td>
                <td class="px-3.5 py-2">°C·сут</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 131.13330.2020</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Норма СП Rreq</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.requiredR}</td>
                <td class="px-3.5 py-2">м²·°C/Вт</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 50.13330 п. 5.1</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Стена без утепления</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.baseR}</td>
                <td class="px-3.5 py-2">м²·°C/Вт</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">d / λbase · r</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Теплопотери до утепления</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.annualHeatLossBeforeKWhM2}</td>
                <td class="px-3.5 py-2">кВт·ч/м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">За сезон</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Теплопотери после утепления</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.annualHeatLossAfterKWhM2}</td>
                <td class="px-3.5 py-2">кВт·ч/м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">За сезон</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1.5">
          <div class="font-bold text-[var(--text)]">🧱 Инженерное заключение СП 50.13330:</div>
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
              Город строительства (климат по СП 131.13330)
            </label>
            <select
              value={cityId}
              onChange={(e) => setCityId((e.target as HTMLSelectElement).value)}
              class="w-full px-4 py-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] text-sm font-medium"
            >
              {Object.entries(RUSSIAN_CITIES_CLIMATE).map(([key, data]) => (
                <option key={key} value={key}>
                  {data.city} — ГСОП = {data.GSOP} °C·сут (t_зима = {data.tExtColdestFiveDays}°C)
                </option>
              ))}
            </select>
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Материал несущей стены
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {baseOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBaseMaterial(opt.value)}
                  class={`p-3 text-left rounded-xl border text-xs font-semibold transition-all ${
                    baseMaterial === opt.value
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--text-muted)]'
                  }`}
                >
                  <div class="font-bold text-[var(--text)]">{opt.label}</div>
                  <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                    λ = {THERMAL_MATERIALS[opt.value].lambdaB} Вт/(м·°C)
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="baseThicknessMm"
              label="Толщина несущей стены (мм)"
              value={baseThicknessMm}
              onChange={setBaseThicknessMm}
              min={100}
              max={1000}
              step={10}
              presets={[
                { label: '250 мм (1 кирпич)', value: 250 },
                { label: '380 мм (1.5 кирпича)', value: 380 },
                { label: '300 мм (газоблок)', value: 300 },
                { label: '400 мм', value: 400 }
              ]}
            />

            <NumericInput
              id="wallAreaM2"
              label="Площадь стен фасада (м²)"
              value={wallAreaM2}
              onChange={setWallAreaM2}
              min={10}
              max={1000}
              step={5}
              presets={[
                { label: '80 м²', value: 80 },
                { label: '120 м²', value: 120 },
                { label: '180 м²', value: 180 }
              ]}
              hint="Для расчета суммарной экономии тепла в руб/кВт·ч"
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Эффективный утеплитель
            </label>
            <SegmentedControl
              options={insulationOptions}
              value={insulationMaterial}
              onChange={(val) => setInsulationMaterial(val as InsulationMaterial)}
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
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка теплотехнического расчёта</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Утеплитель</span>
              <span class="text-xl font-bold font-mono text-[var(--accent)]">
                {result.isBaseSufficient ? '0 мм (норма)' : `${result.recommendedThicknessMm} мм`}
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
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет СП 50.13330</h3>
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
