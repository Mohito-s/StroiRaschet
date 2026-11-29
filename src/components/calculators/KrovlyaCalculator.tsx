import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateKrovlya,
  type RoofType
} from '../../lib/calc/krovlya';
import { ROOFING_MATERIALS_SP17 } from '../../data/engineeringNorms';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

export function KrovlyaCalculator() {
  const [roofType, setRoofType] = useState<RoofType>(() => {
    const r = getUrlString('type', 'gable') as RoofType;
    return ['shed', 'gable', 'hip', 'mansard'].includes(r) ? r : 'gable';
  });
  const [materialId, setMaterialId] = useState(() => {
    const m = getUrlString('mat', 'metallocherepica');
    return ROOFING_MATERIALS_SP17[m] ? m : 'metallocherepica';
  });
  const [buildingLength, setBuildingLength] = useState(() => getUrlString('len', '10.0'));
  const [buildingWidth, setBuildingWidth] = useState(() => getUrlString('w', '10.0'));
  const [slopeAngle, setSlopeAngle] = useState(() => getUrlString('angle', '30'));
  const [overhang, setOverhang] = useState(() => getUrlString('ovh', '0.5'));
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 7));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      type: roofType !== 'gable' ? roofType : undefined,
      mat: materialId !== 'metallocherepica' ? materialId : undefined,
      len: buildingLength !== '10.0' ? buildingLength : undefined,
      w: buildingWidth !== '10.0' ? buildingWidth : undefined,
      angle: slopeAngle !== '30' ? slopeAngle : undefined,
      ovh: overhang !== '0.5' ? overhang : undefined,
      margin: margin !== 7 ? margin : undefined
    });
  }, [roofType, materialId, buildingLength, buildingWidth, slopeAngle, overhang, margin]);

  const result = useMemo(() => {
    const l = parseFloat(buildingLength.replace(',', '.')) || 0;
    const w = parseFloat(buildingWidth.replace(',', '.')) || 0;
    const angle = parseFloat(slopeAngle.replace(',', '.')) || 0;
    const ov = parseFloat(overhang.replace(',', '.')) || 0;

    if (l <= 0 || w <= 0 || angle <= 0) return null;

    return calculateKrovlya({
      roofType,
      materialId,
      buildingLengthM: l,
      buildingWidthM: w,
      slopeAngleDeg: angle,
      eavesOverhangM: ov,
      marginPercent: margin
    });
  }, [roofType, materialId, buildingLength, buildingWidth, slopeAngle, overhang, margin]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните геометрические размеры здания и угол наклона ската для расчета.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Warning if slope is insufficient per SP 17.13330 */}
        {!result.isSlopeValid && (
          <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Недопустимый уклон по СП 17.13330.2017:
            </span>
            <p>
              Для материала «{result.material.name}» минимальный уклон составляет <strong>{result.minSlopeDeg}°</strong>. Текущий угол {result.slopeAngleDeg}° создаёт критический риск протечек талой воды в замковые стыки. Увеличьте угол или выберите фальцевую кровлю (от 7°).
            </p>
          </div>
        )}

        {/* Main Highlights */}
        <div class="grid grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Площадь к закупке
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--accent)] tracking-tight">
              {result.billAreaM2}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">м²</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              С запасом {result.marginPercent}%
            </span>
          </div>

          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Чистая площадь
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-amber-700 dark:text-amber-400 tracking-tight">
              {result.totalRoofAreaM2}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">м²</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              Скат: {result.slopeLengthM} м {result.ridgeLengthM > 0 ? `• Конёк: ${result.ridgeLengthM} м` : ''}
            </span>
          </div>
        </div>

        {/* Secondary Badges */}
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Гидро-ветрозащита</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.membraneRollsCount75m2} рул.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">{result.membraneAreaM2} м² (рулон 75м²)</span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">
              {result.isContinuousSheathing ? 'Настил ОСП-3' : 'Обрешётка 25×100'}
            </span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">
              {result.isContinuousSheathing
                ? `${result.ospSheetsCount} лист.`
                : `${result.battensVolumeM3} м³`}
            </span>
            <span class="text-[9px] text-[var(--text-muted)] block">
              {result.isContinuousSheathing ? 'листы 2.5×1.25 м' : `${result.battensMeters} пог. м`}
            </span>
          </div>

          <div class="p-3 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs col-span-2 sm:col-span-1">
            <span class="text-[10px] text-[var(--text-muted)] uppercase block">Кровельный крепёж</span>
            <span class="font-mono font-bold text-sm text-[var(--text)]">{result.fastenersBoxes250} кор.</span>
            <span class="text-[9px] text-[var(--text-muted)] block">~{result.fastenersPcs} саморезов</span>
          </div>
        </div>

        {/* Itemized Specification Table */}
        <div class="border border-[var(--border)] rounded-2xl overflow-hidden text-xs">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-[var(--surface-hover)] text-[var(--text-muted)] border-b border-[var(--border)]">
                <th class="px-3.5 py-2.5 font-semibold">Элемент кровельного пирога</th>
                <th class="px-3.5 py-2.5 font-semibold">Кол-во</th>
                <th class="px-3.5 py-2.5 font-semibold">Ед.</th>
                <th class="px-3.5 py-2.5 font-semibold">Примечание</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)] text-[var(--text)]">
              <tr>
                <td class="px-3.5 py-2 font-medium">Кровельное покрытие ({result.material.name})</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.billAreaM2}
                </td>
                <td class="px-3.5 py-2">м²</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Запас {result.marginPercent}%</td>
              </tr>
              {result.isContinuousSheathing && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Сплошной настил: влагостойкая ОСП-3 (9–12 мм)</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.ospSheetsCount}
                  </td>
                  <td class="px-3.5 py-2">лист.</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">Формат 2500×1250 мм</td>
                </tr>
              )}
              <tr>
                <td class="px-3.5 py-2 font-medium">Доска обрешётки 25×100 мм (шаг 350 мм)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.battensVolumeM3}
                </td>
                <td class="px-3.5 py-2">м³</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">~{result.battensMeters} пог. м</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Брусок контробрешётки 50×50 мм (вентзазор)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.counterBattensMeters}
                </td>
                <td class="px-3.5 py-2">пог. м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Вдоль стропил</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Диффузионная ветро-влагозащитная мембрана</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.membraneRollsCount75m2}
                </td>
                <td class="px-3.5 py-2">рул.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">75 м² в рулоне</td>
              </tr>
              {result.ridgePlatesCount > 0 && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Планка конька фигурного (длина 2.0 м)</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.ridgePlatesCount}
                  </td>
                  <td class="px-3.5 py-2">шт.</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">Нахлест 10 см</td>
                </tr>
              )}
              <tr>
                <td class="px-3.5 py-2 font-medium">Карнизная планка / капельник конденсата (2.0 м)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.eavesPlatesCount}
                </td>
                <td class="px-3.5 py-2">шт.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">По длине карнизов</td>
              </tr>
              {result.gablePlatesCount > 0 && (
                <tr>
                  <td class="px-3.5 py-2 font-medium">Торцевая (ветровая) планка фронтона (2.0 м)</td>
                  <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {result.gablePlatesCount}
                  </td>
                  <td class="px-3.5 py-2">шт.</td>
                  <td class="px-3.5 py-2 text-[var(--text-muted)]">Фронтонные свесы</td>
                </tr>
              )}
              <tr>
                <td class="px-3.5 py-2 font-medium">Водосточные желоба (длина карнизов)</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.gutterLengthM}
                </td>
                <td class="px-3.5 py-2">м</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">Линия стока</td>
              </tr>
              <tr>
                <td class="px-3.5 py-2 font-medium">Саморезы кровельные с EPDM-шайбой</td>
                <td class="px-3.5 py-2 font-mono font-semibold text-amber-700 dark:text-amber-300">
                  {result.fastenersBoxes250}
                </td>
                <td class="px-3.5 py-2">кор.</td>
                <td class="px-3.5 py-2 text-[var(--text-muted)]">~{result.fastenersPcs} шт (по 250 шт)</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Normative Advice Note */}
        <div class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
          <span class="font-semibold text-amber-700 dark:text-amber-400 block">
            💡 Требования СП 17.13330.2017 («Кровли»):
          </span>
          <p>
            Обязательно устройство вентилируемого зазора не менее 50 мм между утеплителем и кровельным настилом при помощи бруска контробрешетки. Капельник конденсата отводит подкровельную влагу мимо лобовой доски в водосток.
          </p>
        </div>

        {/* Actions */}
        <CalculationActions
          calcSlug="kalkulyator-krovli"
          calcName="Расчёт площади и материалов кровли"
          defaultTitle={`Кровля ${result.material.name} (${result.billAreaM2} м²)`}
          summaryText={`Кровля ${result.roofType === 'gable' ? 'двускатная' : result.roofType === 'hip' ? 'вальмовая' : 'односкатная'} ${result.slopeAngleDeg}°, покрытие ${result.material.name}: площадь ${result.billAreaM2} м² (чистая ${result.totalRoofAreaM2} м²), скат ${result.slopeLengthM} м, гидрозащита ${result.membraneRollsCount75m2} рул., обрешетка ~${result.battensVolumeM3} м³, планки конька ${result.ridgePlatesCount} шт, карниз ${result.eavesPlatesCount} шт. Расчёт по СП 17.13330 на stroyraschet.ru`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid pb-20 [@media(min-width:900px)]:pb-0 max-w-full">
      <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-6 lg:gap-8 items-start max-w-full">
        {/* Left Column: Form Inputs */}
        <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
          {/* Roof Type Selector */}
          <div>
            <SegmentedControl
              label="Форма (тип) кровли"
              value={roofType}
              onChange={(val) => setRoofType(val as RoofType)}
              options={[
                { value: 'gable', label: 'Двускатная', sublabel: 'Классическая' },
                { value: 'shed', label: 'Односкатная', sublabel: 'Пристройки / барнхаус' },
                { value: 'hip', label: 'Вальмовая', sublabel: 'Четырехскатная' }
              ]}
            />
          </div>

          {/* Material Selector */}
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
              Тип кровельного покрытия (СП 17.13330)
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-full">
              {Object.values(ROOFING_MATERIALS_SP17).map((mat) => {
                const active = materialId === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => setMaterialId(mat.id)}
                    class={`p-3 rounded-2xl border text-left transition-all min-h-[44px] flex flex-col justify-between cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--text)] shadow-lg'
                        : 'bg-[var(--surface-hover)] border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <div>
                      <span class="text-xs font-bold block mb-1 text-[var(--text)]">{mat.name}</span>
                      <span class="text-[11px] font-mono text-amber-700 dark:text-amber-300 block font-semibold">
                        Уклон: от {mat.minSlopeDeg}°
                      </span>
                    </div>
                    <span class="text-[10px] text-[var(--text-muted)] mt-1.5 block">
                      Отход: ~{mat.wastePercentGable}% (вальма: ~{mat.wastePercentHip}%)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Building Dimensions */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              label="Длина здания (вдоль конька)"
              value={buildingLength}
              onChange={setBuildingLength}
              unit="м"
              placeholder="10.0"
              hint="Длина по внешним стенам"
              step="0.5"
              presets={[
                { label: '8 м', value: '8.0' },
                { label: '10 м', value: '10.0' },
                { label: '12 м', value: '12.0' }
              ]}
            />
            <NumericInput
              label="Ширина здания (пролёт)"
              value={buildingWidth}
              onChange={setBuildingWidth}
              unit="м"
              placeholder="10.0"
              hint="Ширина торцевой стены"
              step="0.5"
              presets={[
                { label: '6 м', value: '6.0' },
                { label: '8 м', value: '8.0' },
                { label: '10 м', value: '10.0' }
              ]}
            />
          </div>

          {/* Slope Angle and Overhang */}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              label="Угол наклона ската"
              value={slopeAngle}
              onChange={setSlopeAngle}
              unit="°"
              placeholder="30"
              hint="Градусы наклона к горизонту"
              min={5}
              max={65}
              step={1}
              presets={[
                { label: '20°', value: '20' },
                { label: '30° (оптимум)', value: '30' },
                { label: '35°', value: '35' },
                { label: '45°', value: '45' }
              ]}
            />
            <NumericInput
              label="Свес карниза"
              value={overhang}
              onChange={setOverhang}
              unit="м"
              placeholder="0.5"
              hint="Вылет за границы стен"
              min={0.2}
              max={1.5}
              step={0.1}
              presets={[
                { label: '0.4 м', value: '0.4' },
                { label: '0.5 м (норма)', value: '0.5' },
                { label: '0.6 м', value: '0.6' }
              ]}
            />
          </div>

          {/* Margin Slider */}
          <div class="pt-4 border-t border-[var(--border)]">
            <MarginSlider
              value={margin}
              onChange={setMargin}
              label="Запас на подрезку и нахлёсты"
              sublabel="СП 17 рекомендует 5–7% (для вальмовой кровли 10–15%)"
              presets={[
                { value: 0, label: '0%', hint: 'Без запаса' },
                { value: 5, label: '5%', hint: 'Простая двускатная' },
                { value: 7, label: '7%', hint: 'Стандарт (СП)' },
                { value: 10, label: '10%', hint: 'Эркеры / кукушки' },
                { value: 15, label: '15%', hint: 'Сложная вальма' }
              ]}
            />
          </div>
        </div>

        {/* Right Column: Result Panel (5 cols on desktop, sticky top-20) */}
        <div id="calculator-result" class="calculator-result-card min-w-0 max-w-full [@media(min-width:900px)]:col-span-5 [@media(min-width:900px)]:sticky [@media(min-width:900px)]:top-20 space-y-4">
          <div class="glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-2xl">
            <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4 pb-2 border-b border-[var(--border)] flex items-center justify-between">
              <span>Спецификация кровли</span>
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
              Кровли к заказу (запас {margin}%)
            </span>
            <div class="text-xl sm:text-2xl font-black font-mono text-[var(--accent)] truncate leading-none mt-0.5">
              {result.billAreaM2} <span class="text-sm font-sans text-[var(--text)]">м²</span>
              <span class="text-xs font-mono font-normal text-amber-700 dark:text-amber-300 ml-1.5">
                (скат {result.slopeLengthM} м)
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
                  Спецификация кровельных материалов
                </h3>
                <span class="text-[11px] text-[var(--text-muted)]">
                  Покрытие: {result.billAreaM2} м² • Мембрана: {result.membraneRollsCount75m2} рул.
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
