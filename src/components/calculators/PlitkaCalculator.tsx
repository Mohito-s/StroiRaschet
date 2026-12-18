import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculatePlitka,
  type SurfaceType,
  type LayoutPattern
} from '../../lib/calc/plitka';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

const TILE_PRESETS = [
  { label: '300×300', l: 300, w: 300, t: 8, perBox: 15 },
  { label: '200×600', l: 600, w: 200, t: 9, perBox: 10 },
  { label: '300×600', l: 600, w: 300, t: 9, perBox: 8 },
  { label: '600×600', l: 600, w: 600, t: 9, perBox: 4 },
  { label: '600×1200', l: 1200, w: 600, t: 10, perBox: 2 },
  { label: '800×800', l: 800, w: 800, t: 10, perBox: 2 }
];

export function PlitkaCalculator() {
  const [surfaceType, setSurfaceType] = useState<SurfaceType>(() => {
    const s = getUrlString('surf', 'floor') as SurfaceType;
    return ['floor', 'walls', 'both'].includes(s) ? s : 'floor';
  });
  const [pattern, setPattern] = useState<LayoutPattern>(() => {
    const p = getUrlString('pat', 'straight') as LayoutPattern;
    return ['straight', 'diagonal', 'offset'].includes(p) ? p : 'straight';
  });

  // Floor
  const [floorLength, setFloorLength] = useState(() => getUrlString('fl_l', '4.0'));
  const [floorWidth, setFloorWidth] = useState(() => getUrlString('fl_w', '3.0'));

  // Walls
  const [roomPerimeter, setRoomPerimeter] = useState(() => getUrlString('perim', '14.0'));
  const [wallHeight, setWallHeight] = useState(() => getUrlString('h', '2.7'));
  const [doorWidth, setDoorWidth] = useState(() => getUrlString('d_w', '0.8'));
  const [doorHeight, setDoorHeight] = useState(() => getUrlString('d_h', '2.0'));

  // Tile dimensions
  const [tileLength, setTileLength] = useState(() => getUrlString('t_l', '600'));
  const [tileWidth, setTileWidth] = useState(() => getUrlString('t_w', '600'));
  const [tileThickness, setTileThickness] = useState(() => getUrlString('t_t', '9'));
  const [tilesPerBox, setTilesPerBox] = useState(() => getUrlString('box', '4'));

  // Materials
  const [trowelNotch, setTrowelNotch] = useState<4 | 6 | 8 | 10 | 12>(() => {
    const n = getUrlNumber('notch', 10);
    return [4, 6, 8, 10, 12].includes(n) ? (n as any) : 10;
  });
  const [jointWidth, setJointWidth] = useState(() => getUrlString('joint', '2.0'));
  const [groutType, setGroutType] = useState<'cement' | 'epoxy'>(() => {
    const g = getUrlString('grout', 'cement');
    return g === 'epoxy' ? 'epoxy' : 'cement';
  });
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 7));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      surf: surfaceType !== 'floor' ? surfaceType : undefined,
      pat: pattern !== 'straight' ? pattern : undefined,
      fl_l: (surfaceType === 'floor' || surfaceType === 'both') && floorLength !== '4.0' ? floorLength : undefined,
      fl_w: (surfaceType === 'floor' || surfaceType === 'both') && floorWidth !== '3.0' ? floorWidth : undefined,
      perim: surfaceType === 'walls' || surfaceType === 'both' ? roomPerimeter : undefined,
      h: (surfaceType === 'walls' || surfaceType === 'both') && wallHeight !== '2.7' ? wallHeight : undefined,
      d_w: (surfaceType === 'walls' || surfaceType === 'both') && doorWidth !== '0.8' ? doorWidth : undefined,
      d_h: (surfaceType === 'walls' || surfaceType === 'both') && doorHeight !== '2.0' ? doorHeight : undefined,
      t_l: tileLength !== '600' ? tileLength : undefined,
      t_w: tileWidth !== '600' ? tileWidth : undefined,
      t_t: tileThickness !== '9' ? tileThickness : undefined,
      box: tilesPerBox !== '4' ? tilesPerBox : undefined,
      notch: trowelNotch !== 10 ? trowelNotch : undefined,
      joint: jointWidth !== '2.0' ? jointWidth : undefined,
      grout: groutType !== 'cement' ? groutType : undefined,
      margin: margin !== 7 ? margin : undefined
    });
  }, [surfaceType, pattern, floorLength, floorWidth, roomPerimeter, wallHeight, doorWidth, doorHeight, tileLength, tileWidth, tileThickness, tilesPerBox, trowelNotch, jointWidth, groutType, margin]);

  const selectTilePreset = (p: typeof TILE_PRESETS[0]) => {
    setTileLength(String(p.l));
    setTileWidth(String(p.w));
    setTileThickness(String(p.t));
    setTilesPerBox(String(p.perBox));
    // Рекомендуемый шпатель
    const maxD = Math.max(p.l, p.w);
    if (maxD <= 300) setTrowelNotch(6);
    else if (maxD <= 600) setTrowelNotch(8);
    else setTrowelNotch(10);
  };

  const result = useMemo(() => {
    const tl = parseFloat(tileLength) || 0;
    const tw = parseFloat(tileWidth) || 0;
    const tt = parseFloat(tileThickness) || 8;
    const box = parseInt(tilesPerBox, 10) || undefined;
    const jw = parseFloat(jointWidth.replace(',', '.')) || 2.0;

    const fl = parseFloat(floorLength.replace(',', '.')) || 0;
    const fw = parseFloat(floorWidth.replace(',', '.')) || 0;

    const rp = parseFloat(roomPerimeter.replace(',', '.')) || 0;
    const wh = parseFloat(wallHeight.replace(',', '.')) || 0;
    const dw = parseFloat(doorWidth.replace(',', '.')) || 0;
    const dh = parseFloat(doorHeight.replace(',', '.')) || 0;

    if (tl <= 0 || tw <= 0) return null;

    return calculatePlitka({
      surfaceType,
      floorLengthM: fl,
      floorWidthM: fw,
      roomPerimeterM: rp,
      wallHeightM: wh,
      openings: [{ widthM: dw, heightM: dh, count: 1 }],
      tileLengthMm: tl,
      tileWidthMm: tw,
      tileThicknessMm: tt,
      tilesPerBox: box,
      pattern,
      marginPercent: margin,
      trowelNotchMm: trowelNotch,
      jointWidthMm: jw,
      groutType
    });
  }, [
    surfaceType,
    pattern,
    floorLength,
    floorWidth,
    roomPerimeter,
    wallHeight,
    doorWidth,
    doorHeight,
    tileLength,
    tileWidth,
    tileThickness,
    tilesPerBox,
    trowelNotch,
    jointWidth,
    groutType,
    margin
  ]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните размеры помещения и формат плитки для расчета.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Main Highlights */}
        <div class="grid grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Плитки к заказу
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--accent)] tracking-tight">
              {result.tileCountTotal}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">шт.</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              {result.boxesCount ? `${result.boxesCount} упаковок` : `Чистое: ${result.tileCountRaw} шт.`}
            </span>
          </div>

          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Площадь закупки
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-amber-700 dark:text-amber-400 tracking-tight">
              {result.billAreaM2}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">м²</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              Чистая площадь: {result.netAreaM2} м² (+{result.marginPercent}%)
            </span>
          </div>
        </div>

        {/* Secondary Badges */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Плиточный клей</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.adhesive.bags25kg} меш.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">~{result.adhesive.totalKg} кг (зуб {result.adhesive.trowelNotchMm} мм)</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">
              {result.grout.type === 'epoxy' ? 'Эпоксидная затирка' : 'Цементная затирка'}
            </span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.grout.buckets2kg} вёд.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">~{result.grout.totalKg} кг (шов {result.grout.jointWidthMm} мм)</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs col-span-2 sm:col-span-1">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Система СВП</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.svp.clipsCount} заж.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">клиньев: ~{result.svp.wedgesCount} шт</span>
          </div>
        </div>

        {/* Itemized Specification Table */}
        <div class="border border-[var(--border)] rounded-2xl overflow-hidden text-xs">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-[var(--surface-hover)] text-[var(--text-muted)] border-b border-[var(--border)]">
                <th class="px-3.5 py-2.5 font-semibold">Материал для облицовки</th>
                <th class="px-3.5 py-2.5 font-semibold">Кол-во</th>
                <th class="px-3.5 py-2.5 font-semibold">Ед.</th>
                <th class="px-3.5 py-2.5 font-semibold">Норматив</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)] text-[var(--text)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Плитка к закупке (запас {result.marginPercent}%)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.billAreaM2}
                </td>
                <td class="px-3.5 py-2">м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">{result.tileCountTotal} шт.</td>
              </tr>
              {result.boxesCount && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Количество упаковок плитки</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.boxesCount}
                  </td>
                  <td class="px-3.5 py-2">упак.</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">по {result.tilesPerBox} шт.</td>
                </tr>
              )}
              <tr>
                <td class="px-3.5 py-2 font-medium">Клей плиточный (мешки 25 кг)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.adhesive.bags25kg}
                </td>
                <td class="px-3.5 py-2">меш.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">{result.adhesive.totalKg} кг (зуб {result.adhesive.trowelNotchMm} мм)</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Затирка швов ({result.grout.type === 'epoxy' ? 'эпоксидная' : 'цементная'})</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.grout.totalKg}
                </td>
                <td class="px-3.5 py-2">кг</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">~{result.grout.buckets2kg} ведер по 2 кг</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">СВП: одноразовые зажимы (клипсы)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.svp.clipsCount}
                </td>
                <td class="px-3.5 py-2">шт.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Для идеальной плоскости</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">СВП: многоразовые клинья (оборотный фонд)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.svp.wedgesCount}
                </td>
                <td class="px-3.5 py-2">шт.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Многоразовые</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Normative Advice Note */}
        <div class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
          <span class="font-semibold text-amber-700 dark:text-amber-400 block">
            💡 Рекомендации СП 71.13330.2017:
          </span>
          <p>
            Для керамогранита формата от 60×60 см обязательно применение клея класса не ниже C2TE и метод двойного нанесения (на основание гребенкой 10–12 мм и «на сдир» тонким слоем на плитку) для обеспечения 100% заполнения без пустот.
          </p>
        </div>

        {/* Actions */}
        <CalculationActions
          calcSlug="kalkulyator-plitki"
          calcName="Расчёт плитки и керамогранита"
          defaultTitle={`Плитка ${tileLength}×${tileWidth} мм (${result.billAreaM2} м²)`}
          summaryText={`Плитка ${tileLength}×${tileWidth} мм (${pattern === 'diagonal' ? 'диагональ' : 'прямая'}): площадь ${result.billAreaM2} м² (${result.tileCountTotal} шт, ${result.boxesCount ?? '-'} пачек), клей: ${result.adhesive.bags25kg} меш. (зуб ${trowelNotch} мм), затирка: ${result.grout.totalKg} кг, СВП: ${result.svp.clipsCount} зажимов. Расчёт по СП 71.13330 на stroyraschet.ru`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid pb-20 [@media(min-width:900px)]:pb-0 max-w-full">
      <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-6 lg:gap-8 items-start max-w-full">
        {/* Left Column: Form Inputs */}
        <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
          {/* Surface Selector */}
          <div>
            <SegmentedControl
              label="Область облицовки"
              value={surfaceType}
              onChange={(val) => setSurfaceType(val as SurfaceType)}
              options={[
                { value: 'floor', label: 'Только пол', sublabel: 'Горизонталь' },
                { value: 'walls', label: 'Только стены', sublabel: 'Вертикаль' },
                { value: 'both', label: 'Пол + Стены', sublabel: 'Комплекс' }
              ]}
            />
          </div>

          {/* Quick Tile Presets */}
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Популярные форматы плитки и керамогранита
            </label>
            <div class="flex flex-wrap gap-2 max-w-full">
              {TILE_PRESETS.map((p) => {
                const active = tileLength === String(p.l) && tileWidth === String(p.w);
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => selectTilePreset(p)}
                    class={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all min-h-[38px] cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--btn-text)] border-[var(--accent)] shadow-sm'
                        : 'bg-[var(--surface-hover)] border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {p.label} мм
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floor Dimensions */}
          {(surfaceType === 'floor' || surfaceType === 'both') && (
            <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] space-y-3">
              <span class="text-xs font-semibold text-[var(--text)] block">Размеры пола</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericInput
                  label="Длина пола"
                  value={floorLength}
                  onChange={setFloorLength}
                  unit="м"
                  placeholder="4.0"
                  step="0.1"
                />
                <NumericInput
                  label="Ширина пола"
                  value={floorWidth}
                  onChange={setFloorWidth}
                  unit="м"
                  placeholder="3.0"
                  step="0.1"
                />
              </div>
            </div>
          )}

          {/* Walls Dimensions */}
          {(surfaceType === 'walls' || surfaceType === 'both') && (
            <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] space-y-3">
              <span class="text-xs font-semibold text-[var(--text)] block">Размеры стен</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <NumericInput
                  label="Периметр стен"
                  value={roomPerimeter}
                  onChange={setRoomPerimeter}
                  unit="м"
                  placeholder="14.0"
                  hint="Сумма длин всех стен"
                  step="0.5"
                />
                <NumericInput
                  label="Высота облицовки"
                  value={wallHeight}
                  onChange={setWallHeight}
                  unit="м"
                  placeholder="2.7"
                  step="0.1"
                />
                <NumericInput
                  label="Ширина двери / проёма"
                  value={doorWidth}
                  onChange={setDoorWidth}
                  unit="м"
                  placeholder="0.8"
                  step="0.1"
                />
                <NumericInput
                  label="Высота двери"
                  value={doorHeight}
                  onChange={setDoorHeight}
                  unit="м"
                  placeholder="2.0"
                  step="0.1"
                />
              </div>
            </div>
          )}

          {/* Tile Format Inputs */}
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <NumericInput
              label="Длина плитки"
              value={tileLength}
              onChange={setTileLength}
              unit="мм"
              placeholder="600"
            />
            <NumericInput
              label="Ширина"
              value={tileWidth}
              onChange={setTileWidth}
              unit="мм"
              placeholder="600"
            />
            <NumericInput
              label="Толщина"
              value={tileThickness}
              onChange={setTileThickness}
              unit="мм"
              placeholder="9"
            />
            <NumericInput
              label="В пачке"
              value={tilesPerBox}
              onChange={setTilesPerBox}
              unit="шт"
              placeholder="4"
            />
          </div>

          {/* Layout Pattern Selector */}
          <div>
            <SegmentedControl
              label="Способ раскладки плитки"
              value={pattern}
              onChange={(val) => {
                setPattern(val as LayoutPattern);
                if (val === 'diagonal') setMargin(12);
                else if (val === 'offset') setMargin(10);
                else setMargin(7);
              }}
              options={[
                { value: 'straight', label: 'Прямая (шов в шов)', sublabel: 'Запас 7%' },
                { value: 'offset', label: 'Со смещением (вразбежку)', sublabel: 'Запас 10%' },
                { value: 'diagonal', label: 'По диагонали (45°)', sublabel: 'Запас 12–15%' }
              ]}
            />
          </div>

          {/* Trowel Notch & Joint Width */}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--text)] mb-1.5">
                Зуб шпателя (гребёнка)
              </label>
              <select
                value={trowelNotch}
                onChange={(e) => setTrowelNotch(Number((e.target as HTMLSelectElement).value) as any)}
                class="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none transition-colors text-sm min-h-[44px] cursor-pointer"
              >
                <option value={6}>6 мм (плитка до 20х20) — ~3.0 кг/м²</option>
                <option value={8}>8 мм (плитка до 30х30) — ~4.0 кг/м²</option>
                <option value={10}>10 мм (плитка до 60х60) — ~5.0 кг/м²</option>
                <option value={12}>12 мм (крупноформат 60х120) — ~6.0 кг/м²</option>
              </select>
            </div>

            <NumericInput
              label="Ширина шва"
              value={jointWidth}
              onChange={setJointWidth}
              unit="мм"
              placeholder="2.0"
              step="0.5"
              min={1.0}
              max={10.0}
            />

            <div>
              <label class="block text-xs font-semibold text-[var(--text)] mb-1.5">
                Тип затирочной смеси
              </label>
              <select
                value={groutType}
                onChange={(e) => setGroutType((e.target as HTMLSelectElement).value as any)}
                class="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none transition-colors text-sm min-h-[44px] cursor-pointer"
              >
                <option value="cement">Цементная затирка (1.65 кг/дм³)</option>
                <option value="epoxy">Эпоксидная водостойкая (1.55 кг/дм³)</option>
              </select>
            </div>
          </div>

          {/* Margin Slider */}
          <div class="pt-4 border-t border-[var(--border)]">
            <MarginSlider
              value={margin}
              onChange={setMargin}
              label="Запас на подрезку и бой"
              sublabel="Прямая укладка: 7% • Диагональ: 12–15%"
              presets={[
                { value: 0, label: '0%', hint: 'Без запаса' },
                { value: 5, label: '5%', hint: 'Минимум' },
                { value: 7, label: '7%', hint: 'Прямая (норма)' },
                { value: 10, label: '10%', hint: 'Вразбежку' },
                { value: 12, label: '12%', hint: 'Диагональ' }
              ]}
            />
          </div>
        </div>

        {/* Right Column: Result Panel */}
        <div id="calculator-result" class="calculator-result-card min-w-0 max-w-full [@media(min-width:900px)]:col-span-5 [@media(min-width:900px)]:sticky [@media(min-width:900px)]:top-20 space-y-4">
          <div class="glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-2xl">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4 pb-2 border-b border-[var(--border)] flex items-center justify-between">
              <span>Спецификация плитки</span>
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
              Плитки к заказу (запас {margin}%)
            </span>
            <div class="text-xl sm:text-2xl font-black font-mono text-[var(--accent)] truncate leading-none mt-0.5">
              {result.tileCountTotal} <span class="text-sm font-sans text-[var(--text)]">шт.</span>
              <span class="text-xs font-mono font-normal text-amber-700 dark:text-amber-300 ml-1.5">
                ({result.billAreaM2} м²)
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
                  Спецификация плитки и клея
                </h3>
                <span class="text-[11px] text-[var(--text-muted)]">
                  Площадь: {result.billAreaM2} м² • Плитка: {result.tileCountTotal} шт. ({result.boxesCount ?? '-'} пач.)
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
