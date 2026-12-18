import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateShtukaturka,
  type PlasterType
} from '../../lib/calc/shtukaturka';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

export function ShtukaturkaCalculator() {
  const [plasterType, setPlasterType] = useState<PlasterType>(() => {
    const p = getUrlString('type', 'gypsum') as PlasterType;
    return ['gypsum', 'cement', 'cement_lime'].includes(p) ? p : 'gypsum';
  });
  const [areaMode, setAreaMode] = useState<'area' | 'room'>(() => {
    const m = getUrlString('mode', 'area');
    return m === 'room' ? 'room' : 'area';
  });
  const [directArea, setDirectArea] = useState(() => getUrlString('area', '45.0'));
  const [perimeter, setPerimeter] = useState(() => getUrlString('perim', '16.0'));
  const [wallHeight, setWallHeight] = useState(() => getUrlString('h', '2.7'));
  const [openingsArea, setOpeningsArea] = useState(() => getUrlString('openings', '4.2')); // Окна + двери
  const [thickness, setThickness] = useState(() => getUrlString('thick', '15'));
  const [bagWeight, setBagWeight] = useState<25 | 30>(() => (getUrlNumber('bag', 30) === 25 ? 25 : 30));
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 5));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      type: plasterType !== 'gypsum' ? plasterType : undefined,
      mode: areaMode !== 'area' ? areaMode : undefined,
      area: areaMode === 'area' && directArea !== '45.0' ? directArea : undefined,
      perim: areaMode === 'room' ? perimeter : undefined,
      h: wallHeight !== '2.7' ? wallHeight : undefined,
      openings: areaMode === 'room' && openingsArea !== '4.2' ? openingsArea : undefined,
      thick: thickness !== '15' ? thickness : undefined,
      bag: bagWeight !== 30 ? bagWeight : undefined,
      margin: margin !== 5 ? margin : undefined
    });
  }, [plasterType, areaMode, directArea, perimeter, wallHeight, openingsArea, thickness, bagWeight, margin]);

  // Вычисляемая площадь стен
  const computedArea = useMemo(() => {
    if (areaMode === 'area') {
      return parseFloat(directArea.replace(',', '.')) || 0;
    }
    const p = parseFloat(perimeter.replace(',', '.')) || 0;
    const h = parseFloat(wallHeight.replace(',', '.')) || 0;
    const o = parseFloat(openingsArea.replace(',', '.')) || 0;
    return Math.max(0, Math.round((p * h - o) * 10) / 10);
  }, [areaMode, directArea, perimeter, wallHeight, openingsArea]);

  const result = useMemo(() => {
    const t = parseFloat(thickness.replace(',', '.')) || 0;
    const h = parseFloat(wallHeight.replace(',', '.')) || 2.7;

    if (computedArea <= 0 || t <= 0) return null;

    return calculateShtukaturka({
      areaM2: computedArea,
      thicknessMm: t,
      plasterType,
      bagWeightKg: plasterType === 'gypsum' ? bagWeight : 25,
      wallHeightM: h,
      marginPercent: margin
    });
  }, [computedArea, thickness, plasterType, bagWeight, wallHeight, margin]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните площадь стен и толщину слоя для расчета штукатурки.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Warnings */}
        {result.needsMeshWarning && (
          <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Требование СП 71.13330.2017 (п. 7.2.14):
            </span>
            <p>
              При толщине штукатурного слоя более 20 мм обязательно применение фасадной или щелочестойкой стеклотканевой армирующей сетки с ячейкой 5×5 мм для предотвращения усадочных трещин.
            </p>
          </div>
        )}

        {result.multiLayerWarning && (
          <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Нанесение в несколько слоёв (п. 7.2.13):
            </span>
            <p>
              Максимальная толщина одного слоя цементной штукатурки составляет <strong>{result.maxSingleLayerMm} мм</strong>. Слой {result.thicknessMm} мм необходимо наносить минимум в 2 слоя (обрызг + грунт) с полным высыханием каждого слоя.
            </p>
          </div>
        )}

        {/* Main Highlights */}
        <div class="grid grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Мешков к заказу
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--accent)] tracking-tight">
              {result.bagsCount}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">шт.</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              по {result.bagWeightKg} кг (запас {result.marginPercent}%)
            </span>
          </div>

          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Вес сухой смеси
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--text)] tracking-tight">
              {result.dryMixTotalKg >= 1000
                ? (result.dryMixTotalKg / 1000).toFixed(2)
                : result.dryMixTotalKg}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text-muted)]">
                {result.dryMixTotalKg >= 1000 ? 'т' : 'кг'}
              </span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              ~{result.waterLiters} л воды
            </span>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div class="space-y-2.5">
          <span class="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)] block">
            Спецификация комплектующих и материалов
          </span>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Площадь оштукатуривания:</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.areaM2} м²</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Штукатурные маяки (ПМ 6/10 мм, 3.0 м):</span>
            <span class="font-mono font-bold text-[var(--accent)]">{result.beaconsCount} шт.</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <div>
              <span class="text-[var(--text-muted)] block">Грунтовка глубокого проникновения:</span>
              <span class="text-[10px] text-[var(--text-muted)]">Расход 0.18 л/м² в 1–2 слоя</span>
            </div>
            <span class="font-mono font-bold text-[var(--text)] text-right">
              {result.primerLiters} л ({result.primerCanisters10L} кан. по 10 л)
            </span>
          </div>

          {result.needsMeshWarning && (
            <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
              <div>
                <span class="text-[var(--text-muted)] block">Сетка стеклотканевая 5×5 мм:</span>
                <span class="text-[10px] text-[var(--text-muted)]">С нахлестом 10 см (+10%)</span>
              </div>
              <span class="font-mono font-bold text-[var(--text)] text-right">
                {result.meshAreaM2} м² ({result.meshRolls50m2} рул. по 50 м²)
              </span>
            </div>
          )}

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Рекомендуемый шаг маяков:</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.beaconStepM} м (под правило 1.5 м)</span>
          </div>
        </div>

        {/* Calculation Actions */}
        <CalculationActions
          calcSlug="kalkulyator-shtukaturki"
          calcName="Калькулятор штукатурки стен"
          defaultTitle="Расчет штукатурки стен"
          summaryText={`${result.bagsCount} меш. по ${result.bagWeightKg} кг (${result.dryMixTotalKg} кг), ${result.beaconsCount} маяков`}
        />
      </div>
    );
  };

  return (
    <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-8 items-start">
      {/* Left Column: Input Controls */}
      <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
        <div>
          <SegmentedControl
            label="1. Тип штукатурной смеси"
            value={plasterType}
            onChange={(val) => {
              setPlasterType(val);
              if (val !== 'gypsum') {
                setBagWeight(25);
              }
            }}
            options={[
              { value: 'gypsum', label: 'Гипсовая (Ротбанд)' },
              { value: 'cement', label: 'Цементная (Фасад/Влажн.)' },
              { value: 'cement_lime', label: 'Цементно-известк.' }
            ]}
          />
          <p class="text-[11px] text-[var(--text-muted)] mt-1.5">
            {plasterType === 'gypsum'
              ? 'Для жилых комнат, спален и коридоров. Расход ~8.5 кг/м² на 10 мм слоя. Пластичная, белая.'
              : plasterType === 'cement'
              ? 'Для санузлов, душевых, подвалов и неотапливаемых зон. Влагостойкая, расход ~16.5 кг/м² на 10 мм.'
              : 'Для влажных зон и кладки из пористых блоков. Расход ~14.0 кг/м² на 10 мм.'}
          </p>
        </div>

        <div>
          <SegmentedControl
            label="2. Способ расчета площади"
            value={areaMode}
            onChange={(val) => setAreaMode(val)}
            options={[
              { value: 'area', label: 'Площадь стен напрямую' },
              { value: 'room', label: 'По периметру комнаты' }
            ]}
          />
        </div>

        {areaMode === 'area' ? (
          <div>
            <NumericInput
              id="shtuk-area"
              label="Общая площадь стен под штукатурку"
              unit="м²"
              value={directArea}
              onChange={setDirectArea}
              min={1}
              max={1000}
              step={1}
              presets={[
                { label: '20 м²', value: '20.0' },
                { label: '35 м²', value: '35.0' },
                { label: '50 м²', value: '50.0' },
                { label: '80 м²', value: '80.0' },
                { label: '120 м²', value: '120.0' }
              ]}
            />
          </div>
        ) : (
          <div class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumericInput
                id="shtuk-perimeter"
                label="Периметр стен комнаты"
                unit="м"
                value={perimeter}
                onChange={setPerimeter}
                min={3}
                max={200}
                step={0.5}
                presets={[
                  { label: '12 м', value: '12.0' },
                  { label: '16 м', value: '16.0' },
                  { label: '20 м', value: '20.0' },
                  { label: '24 м', value: '24.0' }
                ]}
              />
              <NumericInput
                id="shtuk-height"
                label="Высота потолков"
                unit="м"
                value={wallHeight}
                onChange={setWallHeight}
                min={2.0}
                max={6.0}
                step={0.1}
                presets={[
                  { label: '2.5 м', value: '2.5' },
                  { label: '2.7 м', value: '2.7' },
                  { label: '3.0 м', value: '3.0' },
                  { label: '3.2 м', value: '3.2' }
                ]}
              />
            </div>
            <NumericInput
              id="shtuk-openings"
              label="Площадь проемов (окна + двери)"
              unit="м²"
              value={openingsArea}
              onChange={setOpeningsArea}
              min={0}
              max={100}
              step={0.5}
              presets={[
                { label: '0 м²', value: '0.0' },
                { label: '3.5 м²', value: '3.5' },
                { label: '5.0 м²', value: '5.0' },
                { label: '7.5 м²', value: '7.5' }
              ]}
            />
            <div class="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs flex justify-between">
              <span class="text-[var(--text-muted)]">Расчетная площадь стен:</span>
              <span class="font-mono font-bold text-[var(--accent)]">{computedArea} м²</span>
            </div>
          </div>
        )}

        <div>
          <NumericInput
            id="shtuk-thickness"
            label="Средняя толщина слоя по маякам"
            unit="мм"
            value={thickness}
            onChange={setThickness}
            min={5}
            max={80}
            step={1}
            presets={[
              { label: '10 мм', value: '10' },
              { label: '15 мм', value: '15' },
              { label: '20 мм', value: '20' },
              { label: '30 мм', value: '30' },
              { label: '40 мм', value: '40' }
            ]}
          />
          <p class="text-[11px] text-[var(--text-muted)] mt-1.5">
            При установке маяков 6 мм средний слой обычно составляет 12–15 мм; при маяках 10 мм — 15–20 мм.
          </p>
        </div>

        {plasterType === 'gypsum' && (
          <div>
            <SegmentedControl
              label="Фасовка мешков"
              value={String(bagWeight) as '25' | '30'}
              onChange={(val) => setBagWeight(Number(val) as 25 | 30)}
              options={[
                { value: '30', label: '30 кг (Стандарт Ротбанд)' },
                { value: '25', label: '25 кг' }
              ]}
            />
          </div>
        )}

        <div>
          <MarginSlider
            value={margin}
            onChange={setMargin}
            min={0}
            max={15}
            step={1}
            label="Запас на неровности и потери смеси"
            presets={[
              { value: 0, label: '0%' },
              { value: 5, label: '5%' },
              { value: 7, label: '7%' },
              { value: 10, label: '10%' }
            ]}
          />
        </div>
      </div>

      {/* Right Column: Desktop Sticky Results */}
      <div
        id="calculator-result"
        class="calculator-result-card min-w-0 max-w-full [@media(min-width:900px)]:col-span-5 [@media(min-width:900px)]:sticky [@media(min-width:900px)]:top-20 space-y-4"
      >
        <div class="glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl">
          <div class="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-5">
            <div>
              <span class="text-xs uppercase font-extrabold tracking-wider text-[var(--accent)] block">
                Сводный расчет материалов
              </span>
              <h3 class="text-lg font-bold text-[var(--text)]">Штукатурка стен по СП 71</h3>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text-muted)]">
              ГОСТ 31377
            </span>
          </div>

          {renderResultsContent()}
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div class="fixed bottom-0 inset-x-0 z-40 [@media(min-width:900px)]:hidden bg-[var(--surface)] backdrop-blur-xl border-t border-[var(--border)] px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
        <div class="min-w-0">
          <span class="text-[10px] uppercase font-bold text-[var(--text-muted)] block truncate">
            {result ? `${result.areaM2} м² • слой ${result.thicknessMm} мм` : 'Заполните параметры'}
          </span>
          <div class="text-base font-black font-mono text-[var(--accent)] truncate">
            {result ? `${result.bagsCount} меш. (${result.dryMixTotalKg} кг)` : '—'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileDrawerOpen(true)}
          class="shrink-0 px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--btn-text)] text-xs font-bold shadow-lg shadow-[var(--accent)]/25 flex items-center gap-1.5"
        >
          <span>Итоги расчёта</span>
          <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>

      {/* Mobile Drawer Modal */}
      {isMobileDrawerOpen && (
        <div class="fixed inset-0 z-50 [@media(min-width:900px)]:hidden flex flex-col justify-end">
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div class="relative bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto shadow-2xl space-y-4">
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 class="text-base font-bold text-[var(--text)]">Результаты расчёта штукатурки</h3>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                class="p-2 rounded-xl hover:bg-[var(--surface-hover)] text-[var(--text-muted)]"
              >
                ✕
              </button>
            </div>
            {renderResultsContent()}
          </div>
        </div>
      )}
    </div>
  );
}
