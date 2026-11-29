import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateGazobeton,
  type GazobetonDensity,
  type GazobetonMortarType
} from '../../lib/calc/gazobeton';
import { AERATED_BLOCK_SIZES } from '../../data/engineeringNorms';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

export function GazobetonCalculator() {
  const [wallLength, setWallLength] = useState(() => getUrlString('len', '40'));
  const [wallHeight, setWallHeight] = useState(() => getUrlString('h', '3.0'));
  const [blockSizeId, setBlockSizeId] = useState(() => {
    const id = getUrlString('block', '600x250x375');
    return AERATED_BLOCK_SIZES.some((b) => b.id === id) ? id : '600x250x375';
  });
  const [density, setDensity] = useState<GazobetonDensity>(() => {
    const d = getUrlString('density', 'D400') as GazobetonDensity;
    return ['D300', 'D400', 'D500', 'D600'].includes(d) ? d : 'D400';
  });
  const [mortarType, setMortarType] = useState<GazobetonMortarType>(() => {
    const m = getUrlString('mortar', 'mineral_glue') as GazobetonMortarType;
    return ['mineral_glue', 'polyurethane_foam', 'cement_mortar'].includes(m) ? m : 'mineral_glue';
  });
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 5));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Openings
  const [winWidth, setWinWidth] = useState(() => getUrlString('w_w', '1.5'));
  const [winHeight, setWinHeight] = useState(() => getUrlString('w_h', '1.4'));
  const [winCount, setWinCount] = useState(() => getUrlString('w_cnt', '4'));

  const [doorWidth, setDoorWidth] = useState(() => getUrlString('d_w', '1.0'));
  const [doorHeight, setDoorHeight] = useState(() => getUrlString('d_h', '2.1'));
  const [doorCount, setDoorCount] = useState(() => getUrlString('d_cnt', '1'));

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      len: wallLength !== '40' ? wallLength : undefined,
      h: wallHeight !== '3.0' ? wallHeight : undefined,
      block: blockSizeId !== '600x250x375' ? blockSizeId : undefined,
      density: density !== 'D400' ? density : undefined,
      mortar: mortarType !== 'mineral_glue' ? mortarType : undefined,
      margin: margin !== 5 ? margin : undefined,
      w_cnt: winCount !== '4' ? winCount : undefined,
      w_w: winWidth !== '1.5' ? winWidth : undefined,
      w_h: winHeight !== '1.4' ? winHeight : undefined,
      d_cnt: doorCount !== '1' ? doorCount : undefined,
      d_w: doorWidth !== '1.0' ? doorWidth : undefined,
      d_h: doorHeight !== '2.1' ? doorHeight : undefined
    });
  }, [wallLength, wallHeight, blockSizeId, density, mortarType, margin, winWidth, winHeight, winCount, doorWidth, doorHeight, doorCount]);

  const result = useMemo(() => {
    const l = parseFloat(wallLength.replace(',', '.')) || 0;
    const h = parseFloat(wallHeight.replace(',', '.')) || 0;
    if (l <= 0 || h <= 0) return null;

    const ww = parseFloat(winWidth.replace(',', '.')) || 0;
    const wh = parseFloat(winHeight.replace(',', '.')) || 0;
    const wc = parseInt(winCount, 10) || 0;

    const dw = parseFloat(doorWidth.replace(',', '.')) || 0;
    const dh = parseFloat(doorHeight.replace(',', '.')) || 0;
    const dc = parseInt(doorCount, 10) || 0;

    return calculateGazobeton({
      wallLengthM: l,
      wallHeightM: h,
      blockSizeId,
      density,
      mortarType,
      windows: [{ widthM: ww, heightM: wh, count: wc }],
      doors: [{ widthM: dw, heightM: dh, count: dc }],
      marginPercent: margin,
      palletVolumeM3: 1.44
    });
  }, [wallLength, wallHeight, blockSizeId, density, mortarType, margin, winWidth, winHeight, winCount, doorWidth, doorHeight, doorCount]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните длину и высоту стен для расчета потребности в блоках.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Main Highlights */}
        <div class="grid grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Блоков к заказу
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--accent)] tracking-tight">
              {result.totalBlocksCount.toLocaleString('ru-RU')}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">шт.</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              С запасом {result.marginPercent}%
            </span>
          </div>

          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Объём блоков
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-amber-700 dark:text-amber-400 tracking-tight">
              {result.totalVolumeM3}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">м³</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              Чистый объем: {result.netVolumeM3} м³
            </span>
          </div>
        </div>

        {/* Secondary Badges */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Поддонов</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.palletsCount} шт</span>
            <span class="text-[9px] text-[var(--text-muted)] block">по ~1.44 м³</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">
              {result.mortar.type === 'polyurethane_foam' ? 'Клей-пена' : 'Клей для блоков'}
            </span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">
              {result.mortar.type === 'polyurethane_foam'
                ? `${result.mortar.foamCylindersCount} бал.`
                : `${result.mortar.mineralGlueBags25kg} меш.`}
            </span>
            <span class="text-[9px] text-[var(--text-muted)] block">
              {result.mortar.type === 'polyurethane_foam' ? 'по 750-1000 мл' : `${result.mortar.mineralGlueKg} кг`}
            </span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs col-span-2 sm:col-span-1">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Вес отгрузки</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">~{result.totalShippingWeightTons} тн</span>
            <span class="text-[9px] text-[var(--text-muted)] block">влажность ~35%</span>
          </div>
        </div>

        {/* Itemized Specification Table */}
        <div class="border border-[var(--border)] rounded-2xl overflow-hidden text-xs">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-[var(--surface-hover)] text-[var(--text-muted)] border-b border-[var(--border)]">
                <th class="px-3.5 py-2.5 font-semibold">Позиция спецификации</th>
                <th class="px-3.5 py-2.5 font-semibold">Кол-во</th>
                <th class="px-3.5 py-2.5 font-semibold">Ед.</th>
                <th class="px-3.5 py-2.5 font-semibold">Стандарт</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)] text-[var(--text)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Газоблок {result.blockSize.name}</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.totalBlocksCount}
                </td>
                <td class="px-3.5 py-2">шт.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">ГОСТ 31360-2007</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Общий объем кладки с запасом</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.totalVolumeM3}
                </td>
                <td class="px-3.5 py-2">м³</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Запас {result.marginPercent}%</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Количество заводских поддонов</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.palletsCount}
                </td>
                <td class="px-3.5 py-2">подд.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">1.44 м³/паллет</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">
                  {result.mortar.type === 'polyurethane_foam' ? 'Клей-пена полиуретановая' : 'Клей тонкошовный (мешки 25 кг)'}
                </td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.mortar.type === 'polyurethane_foam'
                    ? result.mortar.foamCylindersCount
                    : result.mortar.mineralGlueBags25kg}
                </td>
                <td class="px-3.5 py-2">{result.mortar.type === 'polyurethane_foam' ? 'бал.' : 'меш.'}</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">ГОСТ 31357-2007</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Арматура ⌀8 мм А500С для штроб</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.reinforcement.rodsCount8mm}
                </td>
                <td class="px-3.5 py-2">м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">СТО НААГ / СП 15</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Вес арматуры ⌀8 мм</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.reinforcement.rodsWeightKg}
                </td>
                <td class="px-3.5 py-2">кг</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">0.395 кг/м</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Площадь вычтенных проёмов</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.openingsAreaM2}
                </td>
                <td class="px-3.5 py-2">м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Окна + двери</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Normative Advice Note */}
        <div class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
          <span class="font-semibold text-amber-700 dark:text-amber-400 block">
            💡 Инженерные требования СТО НААГ 3.1-2013:
          </span>
          <p>
            Обязательно армируются: 1-й ряд кладки на фундаменте, каждый 4-й ряд по высоте, подоконные зоны (на 50 см шире проема в каждую сторону) и зоны опирания перемычек. Толщина клеевого шва — строго 2–3 мм.
          </p>
        </div>

        {/* Actions */}
        <CalculationActions
          calcSlug="kalkulyator-gazobetona"
          calcName="Расчёт газобетонных блоков"
          defaultTitle={`Газобетон ${result.density} (${result.totalBlocksCount} шт, ${result.totalVolumeM3} м³)`}
          summaryText={`Газобетонные блоки ${result.blockSize.name}, плотность ${result.density}: ${result.totalBlocksCount} шт (${result.totalVolumeM3} м³, ${result.palletsCount} поддонов), клей: ${result.mortar.type === 'polyurethane_foam' ? `${result.mortar.foamCylindersCount} бал.` : `${result.mortar.mineralGlueBags25kg} меш.`}, арматура d8: ${result.reinforcement.rodsCount8mm} м (${result.reinforcement.rodsWeightKg} кг). Расчёт по ГОСТ 31360-2007 на stroyraschet.ru`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid pb-20 [@media(min-width:900px)]:pb-0 max-w-full">
      <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-6 lg:gap-8 items-start max-w-full">
        {/* Left Column: Form Inputs */}
        <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
          {/* Block Format Selector */}
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
              Типоразмер блока по ГОСТ 31360-2007
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-full">
              {AERATED_BLOCK_SIZES.map((b) => {
                const active = blockSizeId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBlockSizeId(b.id)}
                    class={`p-3 rounded-2xl border text-left transition-all min-h-[44px] flex flex-col justify-between cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--text)] shadow-lg'
                        : 'bg-[var(--surface-hover)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <div>
                      <span class="text-xs font-bold block mb-1 text-[var(--text)]">{b.name}</span>
                      <span class="text-[11px] font-mono text-amber-700 dark:text-amber-300 block font-semibold">
                        {b.lengthMm}×{b.heightMm}×{b.widthMm} мм
                      </span>
                    </div>
                    <span class="text-[10px] text-[var(--text-muted)] mt-1.5 block">
                      ~{b.blocksPerM3.toFixed(1)} шт / м³
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wall Dimensions */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              label="Общая длина (периметр) стен"
              value={wallLength}
              onChange={setWallLength}
              unit="м"
              placeholder="40"
              hint="Сумма длин всех стен дома"
              presets={[
                { label: '30 м', value: '30' },
                { label: '40 м (10х10)', value: '40' },
                { label: '48 м (12х12)', value: '48' }
              ]}
            />
            <NumericInput
              label="Высота стен"
              value={wallHeight}
              onChange={setWallHeight}
              unit="м"
              placeholder="3.0"
              hint="Высота этажа до перекрытия"
              step="0.1"
              presets={[
                { label: '2.5 м', value: '2.5' },
                { label: '2.8 м', value: '2.8' },
                { label: '3.0 м', value: '3.0' }
              ]}
            />
          </div>

          {/* Density Selector */}
          <div>
            <SegmentedControl
              label="Марка плотности ячеистого бетона"
              value={density}
              onChange={(val) => setDensity(val as GazobetonDensity)}
              options={[
                { value: 'D300', label: 'D300', sublabel: 'Супер-тёплый' },
                { value: 'D400', label: 'D400', sublabel: 'Оптимум 1–2 эт.' },
                { value: 'D500', label: 'D500', sublabel: 'Несущий 2–3 эт.' },
                { value: 'D600', label: 'D600', sublabel: 'Вентфасады' }
              ]}
            />
          </div>

          {/* Mortar Type Selector */}
          <div>
            <SegmentedControl
              label="Тип кладочного раствора"
              value={mortarType}
              onChange={(val) => setMortarType(val as GazobetonMortarType)}
              options={[
                { value: 'mineral_glue', label: 'Тонкошовный клей (2–3 мм)', sublabel: 'Сухая цементная смесь' },
                { value: 'polyurethane_foam', label: 'Клей-пена (PU)', sublabel: 'Без мостиков холода' }
              ]}
            />
          </div>

          {/* Openings Form */}
          <div class="pt-4 border-t border-[var(--border)] space-y-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Вычет оконных и дверных проёмов
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] space-y-3">
                <span class="text-xs font-semibold text-[var(--text)] block">Оконные проёмы</span>
                <div class="grid grid-cols-1 gap-2.5">
                  <NumericInput
                    label="Ширина окна"
                    value={winWidth}
                    onChange={setWinWidth}
                    unit="м"
                    placeholder="1.5"
                    step="0.1"
                    min={0.1}
                  />
                  <NumericInput
                    label="Высота окна"
                    value={winHeight}
                    onChange={setWinHeight}
                    unit="м"
                    placeholder="1.4"
                    step="0.1"
                    min={0.1}
                  />
                  <NumericInput
                    label="Количество окон"
                    value={winCount}
                    onChange={setWinCount}
                    unit="шт"
                    placeholder="4"
                    step="1"
                    min={0}
                  />
                </div>
              </div>

              <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] space-y-3">
                <span class="text-xs font-semibold text-[var(--text)] block">Дверные проёмы</span>
                <div class="grid grid-cols-1 gap-2.5">
                  <NumericInput
                    label="Ширина двери"
                    value={doorWidth}
                    onChange={setDoorWidth}
                    unit="м"
                    placeholder="1.0"
                    step="0.1"
                    min={0.1}
                  />
                  <NumericInput
                    label="Высота двери"
                    value={doorHeight}
                    onChange={setDoorHeight}
                    unit="м"
                    placeholder="2.1"
                    step="0.1"
                    min={0.1}
                  />
                  <NumericInput
                    label="Количество дверей"
                    value={doorCount}
                    onChange={setDoorCount}
                    unit="шт"
                    placeholder="1"
                    step="1"
                    min={0}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Margin Slider */}
          <div class="pt-4 border-t border-[var(--border)]">
            <MarginSlider
              value={margin}
              onChange={setMargin}
              label="Запас на бой и подрезку"
              sublabel="ГОСТ рекомендует 5% (сложные фронтоны — до 7%)"
              presets={[
                { value: 0, label: '0%', hint: 'Без запаса' },
                { value: 3, label: '3%', hint: 'Простая геометрия' },
                { value: 5, label: '5%', hint: 'Стандарт (ГОСТ)' },
                { value: 7, label: '7%', hint: 'Фронтоны / эркер' },
                { value: 10, label: '10%', hint: 'Сложный проект' }
              ]}
            />
          </div>
        </div>

        {/* Right Column: Result Panel (5 cols on desktop, sticky top-20) */}
        <div id="calculator-result" class="calculator-result-card min-w-0 max-w-full [@media(min-width:900px)]:col-span-5 [@media(min-width:900px)]:sticky [@media(min-width:900px)]:top-20 space-y-4">
          <div class="glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-2xl">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4 pb-2 border-b border-[var(--border)] flex items-center justify-between">
              <span>Спецификация газоблоков</span>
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
              Блоков к заказу (запас {margin}%)
            </span>
            <div class="text-xl sm:text-2xl font-black font-mono text-[var(--accent)] truncate leading-none mt-0.5">
              {result.totalBlocksCount} <span class="text-sm font-sans text-[var(--text)]">шт.</span>
              <span class="text-xs font-mono font-normal text-amber-700 dark:text-amber-300 ml-1.5">
                ({result.totalVolumeM3} м³)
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

      {/* Mobile Drawer Sheet for Detailed Breakdown */}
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
                  Спецификация газобетона
                </h3>
                <span class="text-[11px] text-[var(--text-muted)]">
                  Блоки: {result.totalBlocksCount} шт. • {result.totalVolumeM3} м³ ({result.palletsCount} подд.)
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
