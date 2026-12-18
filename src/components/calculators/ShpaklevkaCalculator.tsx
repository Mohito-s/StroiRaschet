import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateShpaklevka,
  type PuttyMixtureType,
  type PuttySurfaceType
} from '../../lib/calc/shpaklevka';
import { PUTTY_QUALITY_STANDARDS, type PuttyQualityLevel } from '../../data/engineeringNorms';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

export function ShpaklevkaCalculator() {
  const [qualityLevel, setQualityLevel] = useState<PuttyQualityLevel>(() => {
    const q = getUrlString('q', 'Q3') as PuttyQualityLevel;
    return ['Q1', 'Q2', 'Q3', 'Q4'].includes(q) ? q : 'Q3';
  });

  const [mixtureType, setMixtureType] = useState<PuttyMixtureType>(() => {
    const m = getUrlString('mix', 'gypsum_dry') as PuttyMixtureType;
    return ['gypsum_dry', 'polymer_paste', 'polymer_dry', 'cement_dry'].includes(m) ? m : 'gypsum_dry';
  });

  const [surfaceType, setSurfaceType] = useState<PuttySurfaceType>(() => {
    const s = getUrlString('surf', 'plaster') as PuttySurfaceType;
    return ['plaster', 'gkl', 'concrete'].includes(s) ? s : 'plaster';
  });

  const [areaMode, setAreaMode] = useState<'area' | 'room'>(() => {
    const m = getUrlString('mode', 'area');
    return m === 'room' ? 'room' : 'area';
  });

  const [directArea, setDirectArea] = useState(() => getUrlString('area', '45.0'));
  const [perimeter, setPerimeter] = useState(() => getUrlString('perim', '16.0'));
  const [wallHeight, setWallHeight] = useState(() => getUrlString('h', '2.7'));
  const [openingsArea, setOpeningsArea] = useState(() => getUrlString('openings', '4.2'));
  const [thickness, setThickness] = useState(() => getUrlString('thick', '1.5'));
  const [packageWeight, setPackageWeight] = useState(() => getUrlString('pkg', '25'));
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 5));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const handleQualityChange = (lvl: PuttyQualityLevel) => {
    setQualityLevel(lvl);
    const defaultThick = PUTTY_QUALITY_STANDARDS[lvl].recommendedThicknessMm;
    setThickness(defaultThick.toString());
  };

  const handleMixtureChange = (val: PuttyMixtureType) => {
    setMixtureType(val);
    if (val === 'polymer_paste' && (packageWeight === '25' || packageWeight === '20')) {
      setPackageWeight('18');
    } else if (val === 'polymer_dry' && (packageWeight === '25' || packageWeight === '18')) {
      setPackageWeight('20');
    } else if ((val === 'gypsum_dry' || val === 'cement_dry') && (packageWeight === '18' || packageWeight === '20')) {
      setPackageWeight('25');
    }
  };

  // Синхронизация с URL через history.replaceState
  useEffect(() => {
    syncUrlParams({
      q: qualityLevel !== 'Q3' ? qualityLevel : undefined,
      mix: mixtureType !== 'gypsum_dry' ? mixtureType : undefined,
      surf: surfaceType !== 'plaster' ? surfaceType : undefined,
      mode: areaMode !== 'area' ? areaMode : undefined,
      area: areaMode === 'area' && directArea !== '45.0' ? directArea : undefined,
      perim: areaMode === 'room' ? perimeter : undefined,
      h: wallHeight !== '2.7' ? wallHeight : undefined,
      openings: areaMode === 'room' && openingsArea !== '4.2' ? openingsArea : undefined,
      thick: thickness !== '1.5' ? thickness : undefined,
      pkg: packageWeight !== '25' ? packageWeight : undefined,
      margin: margin !== 5 ? margin : undefined
    });
  }, [qualityLevel, mixtureType, surfaceType, areaMode, directArea, perimeter, wallHeight, openingsArea, thickness, packageWeight, margin]);

  // Вычисляемая площадь шпаклевания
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
    const pkg = parseFloat(packageWeight.replace(',', '.')) || 0;
    if (computedArea <= 0 || t <= 0) return null;

    return calculateShpaklevka({
      areaM2: computedArea,
      qualityLevel,
      mixtureType,
      surfaceType,
      thicknessMm: t,
      packageWeightKg: pkg > 0 ? pkg : undefined,
      marginPercent: margin
    });
  }, [computedArea, thickness, qualityLevel, mixtureType, surfaceType, packageWeight, margin]);

  const currentStandard = PUTTY_QUALITY_STANDARDS[qualityLevel];

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните площадь стен и толщину слоя для расчета шпаклевки.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Информационный бейдж стандарта качества */}
        <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-bold text-sm text-[var(--accent)] flex items-center gap-1.5">
              🎯 Стандарт {currentStandard.name}
            </span>
            <span class="px-2 py-0.5 rounded-md font-mono text-[11px] bg-[var(--accent)]/10 text-[var(--accent)] font-semibold">
              СП 71.13330
            </span>
          </div>
          <p class="text-[var(--text-muted)] leading-relaxed">
            {currentStandard.description}
          </p>
          <div class="pt-1 flex items-center gap-2 text-[11px] text-[var(--text)]">
            <span class="font-medium text-[var(--text-muted)]">Назначение:</span>
            <span class="font-semibold">{currentStandard.targetFinish}</span>
          </div>
        </div>

        {/* Главная карточка: Общий объем смеси и количество упаковок */}
        <div class="p-5 rounded-2xl bg-[var(--surface-hover)]/60 border border-[var(--border)] space-y-4">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Основной материал: {result.packageUnit === 'вёд.' ? 'Готовая полимерная паста' : 'Сухая смесь'}
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <div class="text-3xl font-extrabold text-[var(--accent)] tracking-tight">
                {result.packagesCount} <span class="text-base font-medium text-[var(--text-muted)]">{result.packageUnit}</span>
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-0.5">
                по {result.packageWeightKg} кг ({result.packageUnit === 'вёд.' ? 'ведро' : 'мешок'})
              </div>
            </div>
            <div>
              <div class="text-3xl font-extrabold text-[var(--text)] tracking-tight">
                {result.totalWeightKg} <span class="text-base font-medium text-[var(--text-muted)]">кг</span>
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-0.5">
                с запасом {result.marginPercent}%
              </div>
            </div>
          </div>
          {result.waterLiters > 0 && (
            <div class="pt-2 border-t border-[var(--border)]/60 flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Вода для затворения смеси:</span>
              <span class="font-bold text-[var(--text)]">~{result.waterLiters} л</span>
            </div>
          )}
        </div>

        {/* Спецификация сопутствующих материалов */}
        <div class="space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Расходные материалы и подготовка
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Грунтовка */}
            <div class="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-start justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Грунтовка глубокого проникновения</div>
                <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {currentStandard.primerLayers} {currentStandard.primerLayers === 1 ? 'слой' : 'слоя'} (~0.15 л/м²)
                </div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--accent)]">{result.primerLiters} л</div>
                <div class="text-[10px] text-[var(--text-muted)]">
                  {result.primerCanisters} кан. (10л)
                </div>
              </div>
            </div>

            {/* Шлифовка */}
            <div class="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-start justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Абразивные сетки / круги</div>
                <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Зерно: <span class="font-medium text-[var(--text)]">{result.sandingGrit}</span>
                </div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--text)]">{result.sandingSheets} шт.</div>
                <div class="text-[10px] text-[var(--text-muted)]">на шлифовку</div>
              </div>
            </div>

            {/* Лента для швов ГКЛ (если выбрана обшивка ГКЛ) */}
            {result.surfaceType === 'gkl' && (
              <div class="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-start justify-between sm:col-span-2">
                <div>
                  <div class="text-xs font-semibold text-[var(--text)]">Армирующая лента для швов ГКЛ</div>
                  <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Бумажная перфорированная или серпянка (~1.8 м/м²)
                  </div>
                </div>
                <div class="text-right">
                  <div class="font-bold text-sm text-[var(--accent)]">{result.jointTapeMeters} м.п.</div>
                  <div class="text-[10px] text-[var(--text-muted)]">
                    {result.jointTapeRolls50m} {(() => {
                      const n = result.jointTapeRolls50m % 100;
                      const n1 = n % 10;
                      if (n >= 11 && n <= 14) return 'рулонов';
                      if (n1 === 1) return 'рулон';
                      if (n1 >= 2 && n1 <= 4) return 'рулона';
                      return 'рулонов';
                    })()} (по 50м)
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Технологические примечания */}
        <div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-2 text-xs">
          <div class="font-semibold text-[var(--text)] flex items-center gap-1.5">
            📋 Рекомендации технолога:
          </div>
          <ul class="space-y-1 text-[var(--text-muted)] list-disc pl-4">
            {result.notes.map((note, idx) => (
              <li key={idx} class="leading-relaxed">{note}</li>
            ))}
          </ul>
        </div>

        {/* Кнопки действий: Сохранить в Мой дом, Поделиться ссылкой, Печать PDF */}
        <CalculationActions
          calcSlug="kalkulyator-shpaklevki"
          calcName="Шпаклёвка стен и потолков"
          defaultTitle={`Шпаклёвка стен (${result.areaM2} м², ${result.qualityLevel})`}
          summaryText={`Шпаклёвка стен: ${result.packagesCount} ${result.packageUnit} (${result.totalWeightKg} кг, стандарт ${result.qualityLevel}) на площадь ${result.areaM2} м².`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Левая колонка: Форма параметров */}
      <div class="calculator-inputs no-print lg:col-span-7 space-y-6">
        {/* Блок 1: Уровень качества отделки Q1 - Q4 */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-[var(--text)]">1. Уровень подготовки поверхности</h3>
            <span class="text-xs text-[var(--text-muted)] font-mono">Q1 – Q4</span>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['Q1', 'Q2', 'Q3', 'Q4'] as PuttyQualityLevel[]).map((lvl) => {
              const std = PUTTY_QUALITY_STANDARDS[lvl];
              const isSelected = qualityLevel === lvl;
              return (
                <button
                  type="button"
                  key={lvl}
                  onClick={() => handleQualityChange(lvl)}
                  class={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)] shadow-sm'
                      : 'border-[var(--border)] bg-[var(--surface-hover)]/30 text-[var(--text-muted)] hover:border-[var(--text-muted)]/50 hover:text-[var(--text)]'
                  }`}
                >
                  <div class="text-base font-bold">{lvl}</div>
                  <div class="text-[11px] font-medium leading-tight mt-0.5 line-clamp-1">{std.name.split('—')[1]}</div>
                  <div class="text-[9px] text-[var(--text-muted)] mt-1">{std.recommendedThicknessMm} мм</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Блок 2: Материал и основание */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h3 class="text-sm font-bold text-[var(--text)]">2. Тип смеси и основание стены</h3>

          <div class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                Тип шпаклевочного состава:
              </label>
              <SegmentedControl
                options={[
                  { value: 'gypsum_dry', label: 'Сухая гипсовая' },
                  { value: 'polymer_paste', label: 'Готовая паста (ведро)' },
                  { value: 'polymer_dry', label: 'Сухая полимерная' },
                  { value: 'cement_dry', label: 'Влагостойкая (цемент)' }
                ]}
                value={mixtureType}
                onChange={(val) => handleMixtureChange(val as PuttyMixtureType)}
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                Основание под шпаклевание:
              </label>
              <SegmentedControl
                options={[
                  { value: 'plaster', label: 'Штукатурка' },
                  { value: 'gkl', label: 'Гипсокартон (ГКЛ)' },
                  { value: 'concrete', label: 'Бетон / плита' }
                ]}
                value={surfaceType}
                onChange={(val) => setSurfaceType(val as PuttySurfaceType)}
              />
            </div>
          </div>
        </div>

        {/* Блок 3: Геометрия и площадь */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-[var(--text)]">3. Площадь шпаклевания</h3>
            <div class="flex items-center gap-1 bg-[var(--surface-hover)] p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setAreaMode('area')}
                class={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  areaMode === 'area'
                    ? 'bg-[var(--accent)] text-[var(--btn-text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Вся площадь (м²)
              </button>
              <button
                type="button"
                onClick={() => setAreaMode('room')}
                class={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  areaMode === 'room'
                    ? 'bg-[var(--accent)] text-[var(--btn-text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                По периметру стен
              </button>
            </div>
          </div>

          {areaMode === 'area' ? (
            <NumericInput
              id="shpaklevka-direct-area"
              label="Чистая площадь под шпаклевание"
              value={directArea}
              onChange={setDirectArea}
              min={1}
              max={1000}
              step={1}
              unit="м²"
              hint="Суммарная площадь стен или потолков за вычетом окон и дверных проемов."
              presets={[
                { label: 'Комната (30 м²)', value: 30 },
                { label: 'Квартира 1-к (80 м²)', value: 80 },
                { label: 'Квартира 2-к (140 м²)', value: 140 }
              ]}
            />
          ) : (
            <div class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumericInput
                  id="shpaklevka-perimeter"
                  label="Периметр стен комнат"
                  value={perimeter}
                  onChange={setPerimeter}
                  min={4}
                  max={200}
                  step={0.5}
                  unit="м"
                  hint="Сумма длин всех стен по периметру пола"
                  presets={[
                    { label: '14 м (3×4)', value: 14 },
                    { label: '18 м (4×5)', value: 18 },
                    { label: '35 м (квартира)', value: 35 }
                  ]}
                />
                <NumericInput
                  id="shpaklevka-height"
                  label="Высота потолков"
                  value={wallHeight}
                  onChange={setWallHeight}
                  min={1.8}
                  max={6.0}
                  step={0.05}
                  unit="м"
                  presets={[
                    { label: '2.5 м (хрущ.)', value: 2.5 },
                    { label: '2.7 м (стандарт)', value: 2.7 },
                    { label: '3.0 м (новостр.)', value: 3.0 }
                  ]}
                />
              </div>
              <NumericInput
                id="shpaklevka-openings"
                label="Площадь окон и дверей (вычитается)"
                value={openingsArea}
                onChange={setOpeningsArea}
                min={0}
                max={50}
                step={0.1}
                unit="м²"
                hint="Дверной проем ~1.6 м², окно ~2.0–2.5 м²"
                presets={[
                  { label: '1 окно + 1 дверь (3.8 м²)', value: 3.8 },
                  { label: '2 окна + 1 дверь (5.8 м²)', value: 5.8 }
                ]}
              />
              <div class="p-3 rounded-xl bg-[var(--surface-hover)] text-xs flex justify-between items-center text-[var(--text-muted)]">
                <span>Итоговая площадь под шпаклевание:</span>
                <span class="font-bold text-sm text-[var(--text)]">{computedArea} м²</span>
              </div>
            </div>
          )}
        </div>

        {/* Блок 4: Толщина и фасовка */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h3 class="text-sm font-bold text-[var(--text)]">4. Толщина слоя и упаковка</h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="shpaklevka-thickness"
              label="Средняя толщина слоя"
              value={thickness}
              onChange={setThickness}
              min={0.5}
              max={5.0}
              step={0.1}
              unit="мм"
              hint="Норма: Q1/Q2 = 1.0 мм, Q3 = 1.5 мм, Q4 = 2.0 мм"
              presets={[
                { label: '0.8 мм', value: 0.8 },
                { label: '1.2 мм', value: 1.2 },
                { label: '1.5 мм', value: 1.5 },
                { label: '2.0 мм', value: 2.0 }
              ]}
            />
            <NumericInput
              id="shpaklevka-package"
              label={`Фасовка (${mixtureType === 'polymer_paste' ? 'ведра' : 'мешка'})`}
              value={packageWeight}
              onChange={setPackageWeight}
              min={5}
              max={50}
              step={1}
              unit="кг"
              presets={
                mixtureType === 'polymer_paste'
                  ? [
                      { label: '15 кг', value: 15 },
                      { label: '18 кг (Sheetrock)', value: 18 },
                      { label: '28 кг (Danogips)', value: 28 }
                    ]
                  : [
                      { label: '20 кг (Vetonit)', value: 20 },
                      { label: '25 кг (Knauf/Волма)', value: 25 },
                      { label: '30 кг', value: 30 }
                    ]
              }
            />
          </div>

          <MarginSlider
            value={margin}
            onChange={setMargin}
            sublabel="Технологический запас на шлифовку, потери в емкости и подрезку."
          />
        </div>
      </div>

      {/* Правая колонка: Десктопные результаты */}
      <div id="calculator-result" class="calculator-result-card hidden lg:block lg:col-span-5 sticky top-24">
        <div class="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl space-y-6">
          <div class="flex items-center justify-between border-b border-[var(--border)] pb-4">
            <div>
              <h3 class="text-base font-bold text-[var(--text)]">Расчёт материалов</h3>
              <p class="text-xs text-[var(--text-muted)] mt-0.5">по нормам СП 71.13330.2017</p>
            </div>
            <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse no-print" title="Расчет активен" />
          </div>

          {renderResultsContent()}
        </div>
      </div>

      {/* Мобильная нижняя плашка с вызовом шторки */}
      <div class="no-print lg:hidden fixed bottom-16 inset-x-0 z-30 p-3 bg-[var(--surface)]/90 backdrop-blur-md border-t border-[var(--border)] shadow-lg">
        <div class="max-w-md mx-auto flex items-center justify-between gap-3">
          <div>
            <div class="text-[10px] uppercase font-semibold text-[var(--text-muted)]">Итого смеси:</div>
            <div class="text-base font-extrabold text-[var(--accent)]">
              {result ? `${result.packagesCount} ${result.packageUnit} (${result.totalWeightKg} кг)` : '—'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            class="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--btn-text)] text-xs font-bold shadow-md active:scale-95 transition-transform cursor-pointer"
          >
            Смета и детали
          </button>
        </div>
      </div>

      {/* Мобильная шторка деталей расчета */}
      {isMobileDrawerOpen && (
        <div class="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col justify-end">
          <div
            class="absolute inset-0"
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-label="Закрыть"
          />
          <div class="relative bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto space-y-6 shadow-2xl">
            <div class="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 class="text-base font-bold text-[var(--text)]">Смета шпаклёвки</h3>
                <p class="text-xs text-[var(--text-muted)]">СП 71.13330.2017 / Q1–Q4</p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                class="w-8 h-8 rounded-full bg-[var(--surface-hover)] text-[var(--text)] font-bold flex items-center justify-center cursor-pointer text-xs"
                aria-label="Закрыть шторку"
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
