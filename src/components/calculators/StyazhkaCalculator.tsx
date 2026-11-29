import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateStyazhka,
  type ScreedType
} from '../../lib/calc/styazhka';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, getUrlBoolean, syncUrlParams } from '../../lib/calc/urlSync';

export function StyazhkaCalculator() {
  const [screedType, setScreedType] = useState<ScreedType>(() => {
    const s = getUrlString('type', 'sand_concrete_m300') as ScreedType;
    return ['sand_concrete_m300', 'dry_screed', 'self_leveling'].includes(s) ? s : 'sand_concrete_m300';
  });
  const [area, setArea] = useState(() => getUrlString('area', '25.0'));
  const [perimeter, setPerimeter] = useState(() => getUrlString('perim', '20.0'));
  const [thickness, setThickness] = useState(() => getUrlString('thick', '50'));
  const [isFloating, setIsFloating] = useState(() => getUrlBoolean('floating', false));
  const [bagWeight, setBagWeight] = useState<40 | 50>(() => (getUrlNumber('bag', 40) === 50 ? 50 : 40));
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 5));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      type: screedType !== 'sand_concrete_m300' ? screedType : undefined,
      area: area !== '25.0' ? area : undefined,
      perim: perimeter !== '20.0' ? perimeter : undefined,
      thick: thickness !== '50' ? thickness : undefined,
      floating: isFloating ? true : undefined,
      bag: bagWeight !== 40 ? bagWeight : undefined,
      margin: margin !== 5 ? margin : undefined
    });
  }, [screedType, area, perimeter, thickness, isFloating, bagWeight, margin]);

  const result = useMemo(() => {
    const a = parseFloat(area.replace(',', '.')) || 0;
    const p = parseFloat(perimeter.replace(',', '.')) || undefined;
    const t = parseFloat(thickness.replace(',', '.')) || 0;

    if (a <= 0 || t <= 0) return null;

    return calculateStyazhka({
      areaM2: a,
      perimeterM: p,
      thicknessMm: t,
      screedType,
      isFloating,
      bagWeightKg: screedType === 'self_leveling' ? 25 : bagWeight,
      marginPercent: margin
    });
  }, [area, perimeter, thickness, screedType, isFloating, bagWeight, margin]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните площадь пола и толщину стяжки для расчета материалов.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Warning if thickness is invalid per SP 29.13330 */}
        {!result.isThicknessValid && (
          <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Нарушение норм СП 29.13330.2011 (п. 8.4):
            </span>
            <p>
              Минимальная толщина {result.screedType === 'self_leveling' ? 'наливного пола' : isFloating ? 'плавающей стяжки по изоляции' : 'цементно-песчаной стяжки'} составляет <strong>{result.minAllowedThicknessMm} мм</strong>. Слой {result.thicknessMm} мм приведет к растрескиванию и отслоению.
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
            <div class="text-2xl sm:text-3xl font-black font-mono text-amber-700 dark:text-amber-400 tracking-tight">
              {result.dryMixTotalKg >= 1000 ? `${(result.dryMixTotalKg / 1000).toFixed(2)} тн` : `${result.dryMixTotalKg} кг`}
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              Объем раствора: {result.volumeM3} м³
            </span>
          </div>
        </div>

        {/* Secondary Badges */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Демпферная лента</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.damperTapeRolls20m} рул.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">{result.perimeterM} м по периметру</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Вода затворения</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">~{result.waterLiters} л</span>
            <span class="text-[9px] text-[var(--text-muted)] block">по инструкции смеси</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs col-span-2 sm:col-span-1">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">
              {result.reinforcementMeshAreaM2 > 0 ? 'Сетка Вр-1' : result.fiberKg ? 'Фиброволокно' : 'Грунтовка'}
            </span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">
              {result.reinforcementMeshAreaM2 > 0
                ? `${result.reinforcementMeshAreaM2} м²`
                : result.fiberKg
                ? `${result.fiberKg} кг`
                : `~${Math.ceil(result.areaM2 * 0.25)} л`}
            </span>
            <span class="text-[9px] text-[var(--text-muted)] block">
              {result.reinforcementMeshAreaM2 > 0 ? '100х100 мм' : result.fiberKg ? 'полипропилен' : 'глубокого проникн.'}
            </span>
          </div>
        </div>

        {/* Itemized Specification Table */}
        <div class="border border-[var(--border)] rounded-2xl overflow-hidden text-xs">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-[var(--surface-hover)] text-[var(--text-muted)] border-b border-[var(--border)]">
                <th class="px-3.5 py-2.5 font-semibold">Материал для стяжки</th>
                <th class="px-3.5 py-2.5 font-semibold">Кол-во</th>
                <th class="px-3.5 py-2.5 font-semibold">Ед.</th>
                <th class="px-3.5 py-2.5 font-semibold">Норматив</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)] text-[var(--text)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">
                  {result.screedType === 'self_leveling'
                    ? 'Смесь самонивелирующаяся (наливной пол)'
                    : result.screedType === 'semi_dry'
                    ? 'Смесь для полусухой стяжки пола'
                    : 'Пескобетон М300 / ЦПС'}
                </td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.bagsCount}
                </td>
                <td class="px-3.5 py-2">меш.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">по {result.bagWeightKg} кг ({result.dryMixTotalKg} кг)</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Общий геометрический объём стяжки</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.volumeM3}
                </td>
                <td class="px-3.5 py-2">м³</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Площадь {result.areaM2} м² × {result.thicknessMm} мм</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Демпферная компенсационная лента (рулоны 20 м)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.damperTapeRolls20m}
                </td>
                <td class="px-3.5 py-2">рул.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Периметр {result.perimeterM} м</td>
              </tr>
              {result.reinforcementMeshAreaM2 > 0 && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Арматурная сетка Вр-1 100×100 ⌀4 мм</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.reinforcementMeshAreaM2}
                  </td>
                  <td class="px-3.5 py-2">м²</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">Нахлест 15%</td>
                </tr>
              )}
              {result.underlayFilmAreaM2 && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Полиэтиленовая плёнка 200 мкм (подложка)</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.underlayFilmAreaM2}
                  </td>
                  <td class="px-3.5 py-2">м²</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">Нахлест 20 см</td>
                </tr>
              )}
              {result.fiberKg && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Полипропиленовая фибра (12 мм)</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.fiberKg}
                  </td>
                  <td class="px-3.5 py-2">кг</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">0.9 кг/м³</td>
                </tr>
              )}
              <tr>
                <td class="px-3.5 py-2 font-medium">Грунтовка глубокого проникновения (2 слоя)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {Math.ceil(result.areaM2 * 0.25)}
                </td>
                <td class="px-3.5 py-2">л</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">~0.25 л/м²</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Normative Advice Note */}
        <div class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
          <span class="font-semibold text-amber-700 dark:text-amber-400 block">
            💡 Требования СП 29.13330.2011 («Полы»):
          </span>
          <p>
            Демпферная лента по всему периметру стен обязательна: она компенсирует тепловое расширение стяжки и предотвращает передачу ударного шума в стены. При площади помещения более 30 м² необходимо прорезать деформационные швы на глубину 1/3 толщины.
          </p>
        </div>

        {/* Actions */}
        <CalculationActions
          calcSlug="kalkulyator-styazhki"
          calcName="Расчёт стяжки пола"
          defaultTitle={`Стяжка пола ${result.areaM2} м² толщиной ${result.thicknessMm} мм`}
          summaryText={`Стяжка пола (${result.screedType === 'self_leveling' ? 'наливной пол' : 'пескобетон М300'}): площадь ${result.areaM2} м², толщина ${result.thicknessMm} мм, объем ${result.volumeM3} м³: требуется ${result.bagsCount} мешков по ${result.bagWeightKg} кг (${result.dryMixTotalKg} кг смеси), демпферная лента ${result.damperTapeRolls20m} рул., вода ~${result.waterLiters} л. Расчёт по СП 29.13330 на stroyraschet.ru`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid pb-20 [@media(min-width:900px)]:pb-0 max-w-full">
      <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-6 lg:gap-8 items-start max-w-full">
        {/* Left Column: Form Inputs */}
        <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
          {/* Screed Type Selector */}
          <div>
            <SegmentedControl
              label="Вид стяжки и состав смеси"
              value={screedType}
              onChange={(val) => {
                const st = val as ScreedType;
                setScreedType(st);
                if (st === 'self_leveling') {
                  setThickness('10');
                } else if (st === 'sand_concrete_m300') {
                  setThickness('50');
                } else {
                  setThickness('60');
                }
              }}
              options={[
                { value: 'sand_concrete_m300', label: 'Пескобетон М300 / ЦПС', sublabel: 'Слой 30–80 мм' },
                { value: 'self_leveling', label: 'Наливной пол', sublabel: 'Слой 2–20 мм' },
                { value: 'semi_dry', label: 'Полусухая стяжка', sublabel: 'Слой 50–90 мм' }
              ]}
            />
          </div>

          {/* Area & Perimeter */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              label="Площадь пола"
              value={area}
              onChange={(val) => {
                setArea(val);
                const a = parseFloat(val) || 0;
                if (a > 0) {
                  setPerimeter(String(Math.round(4 * Math.sqrt(a) * 10) / 10));
                }
              }}
              unit="м²"
              placeholder="25.0"
              hint="Площадь помещения"
              step="0.5"
              presets={[
                { label: '15 м²', value: '15.0' },
                { label: '25 м²', value: '25.0' },
                { label: '40 м²', value: '40.0' },
                { label: '60 м²', value: '60.0' }
              ]}
            />
            <NumericInput
              label="Периметр помещения"
              value={perimeter}
              onChange={setPerimeter}
              unit="м"
              placeholder="20.0"
              hint="Для демпферной ленты"
              step="0.5"
            />
          </div>

          {/* Thickness & Bag Weight */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              label="Толщина слоя стяжки"
              value={thickness}
              onChange={setThickness}
              unit="мм"
              placeholder={screedType === 'self_leveling' ? '10' : '50'}
              hint={screedType === 'self_leveling' ? 'Обычно 5–20 мм' : 'Минимум 30–40 мм'}
              min={1}
              max={150}
              step={screedType === 'self_leveling' ? 1 : 5}
              presets={
                screedType === 'self_leveling'
                  ? [
                      { label: '5 мм', value: '5' },
                      { label: '10 мм', value: '10' },
                      { label: '15 мм', value: '15' },
                      { label: '20 мм', value: '20' }
                    ]
                  : [
                      { label: '30 мм (мин)', value: '30' },
                      { label: '50 мм (норма)', value: '50' },
                      { label: '70 мм (с тёплым полом)', value: '70' }
                    ]
              }
            />

            {screedType !== 'self_leveling' ? (
              <div>
                <label class="block text-xs font-semibold text-[var(--text)] mb-1.5">
                  Фасовка мешков
                </label>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBagWeight(40)}
                    class={`p-2.5 rounded-xl border text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                      bagWeight === 40
                        ? 'bg-[var(--accent)] text-[var(--btn-text)] border-[var(--accent)]'
                        : 'bg-[var(--surface-hover)] border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    40 кг
                  </button>
                  <button
                    type="button"
                    onClick={() => setBagWeight(50)}
                    class={`p-2.5 rounded-xl border text-xs font-bold transition-all min-h-[44px] cursor-pointer ${
                      bagWeight === 50
                        ? 'bg-[var(--accent)] text-[var(--btn-text)] border-[var(--accent)]'
                        : 'bg-[var(--surface-hover)] border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    50 кг
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label class="block text-xs font-semibold text-[var(--text)] mb-1.5">
                  Фасовка ровнителя
                </label>
                <div class="p-2.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs text-[var(--text-muted)] min-h-[44px] flex items-center">
                  Стандартные мешки по 25 кг
                </div>
              </div>
            )}
          </div>

          {/* Floating Screed Toggle */}
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <label class="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isFloating}
                onChange={(e) => {
                  const checked = (e.target as HTMLInputElement).checked;
                  setIsFloating(checked);
                  if (checked && parseFloat(thickness) < 40) {
                    setThickness('50');
                  }
                }}
                class="w-5 h-5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
              />
              <div>
                <span class="text-xs sm:text-sm font-semibold text-[var(--text)] block">
                  Плавающая стяжка (по утеплителю, ЭППС или шумоизоляции)
                </span>
                <span class="text-[11px] text-[var(--text-muted)] block mt-0.5">
                  СП 29.13330 требует минимальную толщину от 40 мм, подложку из плёнки и армирование сеткой Вр-1
                </span>
              </div>
            </label>
          </div>

          {/* Margin Slider */}
          <div class="pt-4 border-t border-[var(--border)]">
            <MarginSlider
              value={margin}
              onChange={setMargin}
              label="Запас на неровности основания и потери"
              sublabel="Рекомендуется 5% (при сильных перепадах плит — до 7–10%)"
              presets={[
                { value: 0, label: '0%', hint: 'Без запаса' },
                { value: 3, label: '3%', hint: 'Идеальная плита' },
                { value: 5, label: '5%', hint: 'Стандарт (СП)' },
                { value: 7, label: '7%', hint: 'С перепадами' },
                { value: 10, label: '10%', hint: 'Большие уклоны' }
              ]}
            />
          </div>
        </div>

        {/* Right Column: Result Panel */}
        <div id="calculator-result" class="calculator-result-card min-w-0 max-w-full [@media(min-width:900px)]:col-span-5 [@media(min-width:900px)]:sticky [@media(min-width:900px)]:top-20 space-y-4">
          <div class="glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-2xl">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4 pb-2 border-b border-[var(--border)] flex items-center justify-between">
              <span>Спецификация стяжки</span>
              {result && (
                <span class="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                  ● Онлайн-обновление
                </span>
              )}
            </h3>
            {renderResultsContent()}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Summary Bar (<= 900px) */}
      {result && (
        <div class="fixed bottom-0 inset-x-0 z-40 [@media(min-width:900px)]:hidden bg-[var(--surface)] backdrop-blur-xl border-t border-[var(--border)] px-4 py-3 shadow-[0_-10px_30px_rgba(0,0,0,0.3)] flex items-center justify-between gap-3 text-[var(--text)]">
          <div class="min-w-0 flex-1">
            <span class="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)] block truncate">
              Смеси к заказу ({result.bagWeightKg} кг мешки)
            </span>
            <div class="text-xl sm:text-2xl font-black font-mono text-[var(--accent)] truncate leading-none mt-0.5">
              {result.bagsCount} <span class="text-sm font-sans text-[var(--text)]">меш.</span>
              <span class="text-xs font-mono font-normal text-amber-700 dark:text-amber-300 ml-1.5">
                ({result.dryMixTotalKg >= 1000 ? `${(result.dryMixTotalKg / 1000).toFixed(2)} тн` : `${result.dryMixTotalKg} кг`})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(!isMobileDrawerOpen)}
            class="btn-primary text-xs py-2 px-3.5 min-h-[44px] flex items-center gap-1.5 font-bold flex-shrink-0 cursor-pointer shadow-lg"
          >
            <span>{isMobileDrawerOpen ? 'Свернуть' : 'Подробнее'}</span>
            <svg class={`w-4 h-4 transition-transform ${isMobileDrawerOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" />
            </svg>
          </button>
        </div>
      )}

      {/* Mobile Drawer Sheet */}
      {result && isMobileDrawerOpen && (
        <div class="fixed inset-0 z-50 [@media(min-width:900px)]:hidden flex flex-col justify-end">
          <div
            class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div class="relative z-10 bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 space-y-5 shadow-2xl text-[var(--text)]">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h3 class="text-sm font-bold uppercase tracking-wider text-[var(--text)]">
                  Спецификация стяжки пола
                </h3>
                <span class="text-[11px] text-[var(--text-muted)]">
                  Площадь: {result.areaM2} м² • Толщина: {result.thicknessMm} мм • Мешков: {result.bagsCount} шт
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                class="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] rounded-lg p-2"
                aria-label="Закрыть расклад"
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
