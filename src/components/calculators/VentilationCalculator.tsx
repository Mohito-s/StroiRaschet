import { useState, useEffect } from 'preact/hooks';
import { calculateVentilation, type VentilationCalcResult } from '../../lib/calc/ventilation';
import { CalculationActions } from './CalculationActions';
import { NumericInput } from './common/NumericInput';
import { SegmentedControl } from './common/SegmentedControl';
import { getUrlString, syncUrlParams } from '../../lib/calc/urlSync';

export function VentilationCalculator() {
  const [residentsCount, setResidentsCount] = useState<string>(() => getUrlString('ppl', '4'));
  const [livingAreaM2, setLivingAreaM2] = useState<string>(() => getUrlString('area', '60'));
  const [ceilingHeightM, setCeilingHeightM] = useState<string>(() => getUrlString('h', '2.8'));
  const [kitchenType, setKitchenType] = useState<'electric' | 'gas'>(() => {
    const k = getUrlString('kitch', 'gas');
    return k === 'electric' ? 'electric' : 'gas';
  });
  const [bathroomsCount, setBathroomsCount] = useState<string>(() => getUrlString('bath', '1'));
  const [separateToiletsCount, setSeparateToiletsCount] = useState<string>(() => getUrlString('wc', '1'));
  const [ventilationType, setVentilationType] = useState<'natural' | 'mechanical'>(() => {
    const v = getUrlString('vtype', 'natural');
    return v === 'mechanical' ? 'mechanical' : 'natural';
  });

  const [result, setResult] = useState<VentilationCalcResult | null>(() => {
    try {
      const residents = parseInt(getUrlString('ppl', '4'), 10) || 4;
      const area = parseFloat(getUrlString('area', '60').replace(',', '.')) || 60;
      const height = parseFloat(getUrlString('h', '2.8').replace(',', '.')) || 2.8;
      const kitch = getUrlString('kitch', 'gas') === 'electric' ? 'electric' : 'gas';
      const parsedBaths = parseInt(getUrlString('bath', '1'), 10);
      const baths = Number.isNaN(parsedBaths) ? 1 : Math.max(0, parsedBaths);
      const parsedToilets = parseInt(getUrlString('wc', '1'), 10);
      const toilets = Number.isNaN(parsedToilets) ? 1 : Math.max(0, parsedToilets);
      const vtype = getUrlString('vtype', 'natural') === 'mechanical' ? 'mechanical' : 'natural';
      return calculateVentilation({
        residentsCount: residents,
        livingAreaM2: area,
        ceilingHeightM: height,
        kitchenType: kitch,
        bathroomsCount: baths,
        separateToiletsCount: toilets,
        ventilationType: vtype
      });
    } catch {
      return null;
    }
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const residents = parseInt(residentsCount, 10) || 0;
      const area = parseFloat(livingAreaM2.replace(',', '.')) || 0;
      const height = parseFloat(ceilingHeightM.replace(',', '.')) || 0;
      const baths = parseInt(bathroomsCount, 10) || 0;
      const toilets = parseInt(separateToiletsCount, 10) || 0;

      if (residents > 0 && area > 0 && height > 0) {
        const res = calculateVentilation({
          residentsCount: residents,
          livingAreaM2: area,
          ceilingHeightM: height,
          kitchenType,
          bathroomsCount: baths,
          separateToiletsCount: toilets,
          ventilationType
        });
        setResult(res);
      } else {
        setResult(null);
      }

      // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
      syncUrlParams({
        ppl: residentsCount !== '4' ? residentsCount : undefined,
        area: livingAreaM2 !== '60' ? livingAreaM2 : undefined,
        h: ceilingHeightM !== '2.8' ? ceilingHeightM : undefined,
        kitch: kitchenType !== 'gas' ? kitchenType : undefined,
        bath: bathroomsCount !== '1' ? bathroomsCount : undefined,
        wc: separateToiletsCount !== '1' ? separateToiletsCount : undefined,
        vtype: ventilationType !== 'natural' ? ventilationType : undefined
      });
    } catch {
      setResult(null);
    }
  }, [residentsCount, livingAreaM2, ceilingHeightM, kitchenType, bathroomsCount, separateToiletsCount, ventilationType]);

  const kitchenOptions = [
    { value: 'electric' as const, label: 'Электроплита (60 м³/ч)' },
    { value: 'gas' as const, label: 'Газовая плита (90 м³/ч)' }
  ];

  const typeOptions = [
    { value: 'natural' as const, label: 'Естественная вентиляция' },
    { value: 'mechanical' as const, label: 'Принудительная (ПВУ)' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const summary = `Вентиляция дома: расчётный расход ${result.designFlowM3h} м³/ч (кратность ${result.airExchangeRatePerHour} ч⁻¹). Канал: Ø${result.calculatedDuctDiameterMm} мм (стандарт Ø${result.standardDuctDiameterMm} мм или ${result.standardDuctsCount} шахт Ø125 мм).`;

    return (
      <div class="space-y-5" aria-live="polite">
        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold block mb-1">
              Расчётный приток/вытяжка
            </span>
            <div class="text-3xl sm:text-4xl font-black text-amber-800 dark:text-amber-400 font-mono truncate">
              {result.designFlowM3h} <span class="text-lg font-sans text-amber-700 dark:text-amber-300">м³/ч</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              По нормам СП 60.13330 / СП 54
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Сечение воздуховода
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              Ø{result.standardDuctDiameterMm} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">мм</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              {ventilationType === 'natural' ? `Или ${result.standardDuctsCount} канала по Ø125 мм` : 'При скорости 3.0 м/с'}
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-bold block mb-1">
              Кратность воздухообмена
            </span>
            <div class="text-3xl sm:text-4xl font-black text-emerald-800 dark:text-emerald-400 font-mono truncate">
              {result.airExchangeRatePerHour} <span class="text-lg font-sans text-emerald-700 dark:text-emerald-300">ч⁻¹</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Санитарная норма СП: ≥ 0.35 ч⁻¹
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-ventilyacii"
          calcName="Вентиляция и воздухообмен"
          defaultTitle={`Вентиляция (${residentsCount} чел., ${livingAreaM2} м²): ${result.designFlowM3h} м³/ч`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Критерий расхода воздуха</th>
                <th class="px-3.5 py-2.5">Расход</th>
                <th class="px-3.5 py-2.5">Ед.</th>
                <th class="px-3.5 py-2.5">Основание СП</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">По числу проживающих ({residentsCount} чел.)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.peopleFlowM3h}</td>
                <td class="px-3.5 py-2">м³/ч</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">30 м³/ч на человека</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">По жилой площади ({livingAreaM2} м²)</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.areaFlowM3h}</td>
                <td class="px-3.5 py-2">м³/ч</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">3.0 м³/ч на 1 м² жилья</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">По вытяжкам из кухни и санузлов</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">{result.exhaustFlowM3h}</td>
                <td class="px-3.5 py-2">м³/ч</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Кухня + ванны + санузлы</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1.5">
          <div class="font-bold text-[var(--text)]">🌬️ Требования СП 60.13330:</div>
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
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumericInput
              id="residentsCount"
              label="Количество жителей"
              value={residentsCount}
              onChange={setResidentsCount}
              min={1}
              max={25}
              step={1}
              presets={[
                { label: '2 чел.', value: 2 },
                { label: '3 чел.', value: 3 },
                { label: '4 чел.', value: 4 },
                { label: '5 чел.', value: 5 }
              ]}
            />

            <NumericInput
              id="livingAreaM2"
              label="Жилая площадь (м²)"
              value={livingAreaM2}
              onChange={setLivingAreaM2}
              min={10}
              max={500}
              step={5}
              presets={[
                { label: '40 м²', value: 40 },
                { label: '60 м²', value: 60 },
                { label: '90 м²', value: 90 },
                { label: '120 м²', value: 120 }
              ]}
            />

            <NumericInput
              id="ceilingHeightM"
              label="Высота потолков (м)"
              value={ceilingHeightM}
              onChange={setCeilingHeightM}
              min={2.0}
              max={5.0}
              step={0.1}
              presets={[
                { label: '2.5 м', value: 2.5 },
                { label: '2.8 м', value: 2.8 },
                { label: '3.0 м', value: 3.0 }
              ]}
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Тип кухонной плиты
            </label>
            <SegmentedControl
              options={kitchenOptions}
              value={kitchenType}
              onChange={(val) => setKitchenType(val as 'electric' | 'gas')}
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="bathroomsCount"
              label="Ванных комнат / совмещенных с/у"
              value={bathroomsCount}
              onChange={setBathroomsCount}
              min={0}
              max={6}
              step={1}
              presets={[
                { label: '1', value: 1 },
                { label: '2', value: 2 }
              ]}
              hint="Норма: 50 м³/ч на каждый"
            />

            <NumericInput
              id="separateToiletsCount"
              label="Отдельных туалетов"
              value={separateToiletsCount}
              onChange={setSeparateToiletsCount}
              min={0}
              max={6}
              step={1}
              presets={[
                { label: '0', value: 0 },
                { label: '1', value: 1 }
              ]}
              hint="Норма: 25 м³/ч на каждый"
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Тип системы вентиляции дома
            </label>
            <SegmentedControl
              options={typeOptions}
              value={ventilationType}
              onChange={(val) => setVentilationType(val as 'natural' | 'mechanical')}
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
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка воздухообмена</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Воздухообмен</span>
              <span class="text-xl font-bold font-mono text-[var(--accent)]">{result.designFlowM3h} м³/ч</span>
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
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет СП 60.13330</h3>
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
