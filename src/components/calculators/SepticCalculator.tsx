import { useState, useEffect } from 'preact/hooks';
import { calculateSepticVolume, type SepticSoilType, type SepticCalcResult } from '../../lib/calc/septicVolume';
import { CalculationActions } from './CalculationActions';
import { NumericInput } from './common/NumericInput';
import { getUrlString, syncUrlParams } from '../../lib/calc/urlSync';

export function SepticCalculator() {
  const [residentsCount, setResidentsCount] = useState<string>(() => getUrlString('ppl', '4'));
  const [waterTableDepthM, setWaterTableDepthM] = useState<string>(() => getUrlString('ugv', '3.0'));
  const [soilType, setSoilType] = useState<SepticSoilType>(() => {
    const s = getUrlString('soil', 'sandy_loam') as SepticSoilType;
    return ['sand_coarse', 'sand_medium', 'sandy_loam', 'loam', 'clay'].includes(s) ? s : 'sandy_loam';
  });
  const [dailyLiters, setDailyLiters] = useState<string>(() => getUrlString('liters', '200'));

  const [result, setResult] = useState<SepticCalcResult | null>(() => {
    try {
      const ppl = parseInt(getUrlString('ppl', '4'), 10) || 4;
      const ugv = parseFloat(getUrlString('ugv', '3.0').replace(',', '.')) || 3.0;
      const s = (['sand_coarse', 'sand_medium', 'sandy_loam', 'loam', 'clay'].includes(getUrlString('soil', 'sandy_loam')) ? getUrlString('soil', 'sandy_loam') : 'sandy_loam') as SepticSoilType;
      const liters = parseFloat(getUrlString('liters', '200').replace(',', '.')) || 200;
      return calculateSepticVolume({
        residentsCount: ppl,
        waterTableDepthM: ugv,
        soilType: s,
        dailyLitersPerPerson: liters
      });
    } catch {
      return null;
    }
  });

  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const residents = parseInt(residentsCount, 10) || 0;
      const ugv = parseFloat(waterTableDepthM.replace(',', '.')) || 0;
      const liters = parseFloat(dailyLiters.replace(',', '.')) || 200;

      if (residents > 0 && ugv >= 0) {
        const res = calculateSepticVolume({
          residentsCount: residents,
          waterTableDepthM: ugv,
          soilType,
          dailyLitersPerPerson: liters
        });
        setResult(res);
      } else {
        setResult(null);
      }

      // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
      syncUrlParams({
        ppl: residentsCount !== '4' ? residentsCount : undefined,
        ugv: waterTableDepthM !== '3.0' ? waterTableDepthM : undefined,
        soil: soilType !== 'sandy_loam' ? soilType : undefined,
        liters: dailyLiters !== '200' ? dailyLiters : undefined
      });
    } catch {
      setResult(null);
    }
  }, [residentsCount, waterTableDepthM, soilType, dailyLiters]);

  const soilOptions: { value: SepticSoilType; label: string; desc: string }[] = [
    { value: 'sand_coarse', label: 'Песок крупный', desc: '80 л/м²·сут' },
    { value: 'sand_medium', label: 'Песок средний', desc: '60 л/м²·сут' },
    { value: 'sandy_loam', label: 'Супесь', desc: '25 л/м²·сут' },
    { value: 'loam', label: 'Суглинок', desc: '12 л/м²·сут' },
    { value: 'clay', label: 'Глина тяжелая', desc: 'Водоупор (0)' }
  ];

  const renderResults = () => {
    if (!result) return null;

    const summary = `Септик на ${residentsCount} чел.: суточный сброс ${result.dailyFlowM3} м³, рабочий объём ${result.totalWorkingVolumeM3} м³ (${result.chambersCount} камеры). Поле фильтрации: ${result.filtrationAreaM2} м² (${result.drainagePipeLengthM} м труб).`;

    return (
      <div class="space-y-5" aria-live="polite">
        {result.warning && (
          <div class="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
            ⚠️ <strong>Нормативное предупреждение:</strong> {result.warning}
          </div>
        )}

        <div class="grid grid-cols-1 sm:grid-cols-3 [@media(min-width:900px)]:grid-cols-1 gap-3.5">
          <div class="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold block mb-1">
              Полезный объём септика
            </span>
            <div class="text-3xl sm:text-4xl font-black text-amber-800 dark:text-amber-400 font-mono truncate">
              {result.totalWorkingVolumeM3} <span class="text-lg font-sans text-amber-700 dark:text-amber-300">м³</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              3-суточный запас отстаивания стоков
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-sky-700 dark:text-cyan-300 font-bold block mb-1">
              Камеры отстаивания
            </span>
            <div class="text-3xl sm:text-4xl font-black text-sky-800 dark:text-cyan-400 font-mono truncate">
              {result.chambersCount} <span class="text-lg font-sans text-sky-700 dark:text-cyan-300">кам.</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              {result.chamberVolumesM3.join(' м³ + ')} м³
            </span>
          </div>

          <div class="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 min-w-0">
            <span class="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-bold block mb-1">
              {result.isDrainageWellAllowed ? 'Фильтрующий колодец' : 'Дренажное поле'}
            </span>
            <div class="text-3xl sm:text-4xl font-black text-emerald-800 dark:text-emerald-400 font-mono truncate">
              {result.filtrationAreaM2} <span class="text-lg font-sans text-emerald-700 dark:text-emerald-300">м²</span>
            </div>
            <span class="text-[11px] text-[var(--text-muted)] mt-1 block">
              Трубы d=110 мм: {result.drainagePipeLengthM} м
            </span>
          </div>
        </div>

        <CalculationActions
          calcSlug="kalkulyator-septika"
          calcName="Септик для загородного дома"
          defaultTitle={`Септик (${residentsCount} чел.): ${result.totalWorkingVolumeM3} м³ (${result.chambersCount} кам.)`}
          summaryText={summary}
        />

        <div class="overflow-x-auto rounded-xl border border-[var(--border)] max-w-full">
          <table class="w-full text-xs text-left text-[var(--text)] min-w-[340px]">
            <thead class="bg-[var(--surface-hover)] text-[var(--text-muted)] font-semibold uppercase text-[10px] tracking-wider border-b border-[var(--border)]">
              <tr>
                <th class="px-3.5 py-2.5">Санитарная охранная зона</th>
                <th class="px-3.5 py-2.5">Дистанция</th>
                <th class="px-3.5 py-2.5">Норматив РФ</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">От септика до жилого дома</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">≥ 5.0 м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 32.13330 п. 9.2</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">От поля фильтрации до питьевого колодца/скважины</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">≥ {result.sanitaryNorms.distanceToWellM} м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СанПиН 2.1.4.1110-02</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">От септика до границы соседнего участка</td>
                <td class="px-3.5 py-2 font-mono text-amber-700 dark:text-amber-300 font-semibold">≥ 1.0 м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СП 53.13330.2019</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rounded-2xl p-4 bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1.5">
          <div class="font-bold text-[var(--text)]">💧 Заключение СП 32.13330:</div>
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
              id="residentsCount"
              label="Количество постоянных жителей"
              value={residentsCount}
              onChange={setResidentsCount}
              min={1}
              max={30}
              step={1}
              presets={[
                { label: '2 чел.', value: 2 },
                { label: '4 чел. (семья)', value: 4 },
                { label: '6 чел.', value: 6 },
                { label: '8 чел.', value: 8 }
              ]}
            />

            <NumericInput
              id="waterTableDepthM"
              label="Глубина грунтовых вод УГВ (м)"
              value={waterTableDepthM}
              onChange={setWaterTableDepthM}
              min={0.5}
              max={15}
              step={0.1}
              presets={[
                { label: '1.2 м (высокий)', value: 1.2 },
                { label: '2.0 м', value: 2.0 },
                { label: '3.0 м (сухой)', value: 3.0 },
                { label: '4.5 м', value: 4.5 }
              ]}
              hint="Весенний максимум уровня воды в колодцах"
            />
          </div>

          <div class="space-y-3">
            <label class="block text-sm font-bold text-[var(--text)]">
              Грунт в зоне фильтрации стоков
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
                  <div class="text-[11px] text-[var(--text-muted)] mt-0.5">Впитывание: {opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <NumericInput
            id="dailyLiters"
            label="Норма водоотведения на 1 человека (л/сутки)"
            value={dailyLiters}
            onChange={setDailyLiters}
            min={100}
            max={350}
            step={25}
            presets={[
              { label: '150 л (эконом)', value: 150 },
              { label: '200 л (СП 32)', value: 200 },
              { label: '250 л (с ванной)', value: 250 }
            ]}
          />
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
          <h3 class="text-lg font-bold text-[var(--text)] mb-4">Сводка подбора септика</h3>
          {renderResults()}
        </div>
      </div>

      {result && (
        <div class="fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] [@media(min-width:900px)]:hidden">
          <div class="flex items-center justify-between gap-3 max-w-lg mx-auto">
            <div>
              <span class="text-[10px] text-[var(--text-muted)] uppercase block">Объем септика</span>
              <span class="text-xl font-bold font-mono text-[var(--accent)]">{result.totalWorkingVolumeM3} м³</span>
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
              <h3 class="text-base font-bold text-[var(--text)]">Инженерный отчет СП 32.13330</h3>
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
