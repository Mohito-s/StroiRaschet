import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateGipsokarton,
  type DrywallStructureType,
  type DrywallLayers,
  type DrywallSheetSize,
  type StudSpacingMm
} from '../../lib/calc/gipsokarton';
import { NumericInput } from './common/NumericInput';
import { MarginSlider } from './common/MarginSlider';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, getUrlNumber, syncUrlParams } from '../../lib/calc/urlSync';

export function GipsokartonCalculator() {
  const [structureType, setStructureType] = useState<DrywallStructureType>(() => {
    const s = getUrlString('type', 'partition') as DrywallStructureType;
    return ['partition', 'wall_lining', 'ceiling'].includes(s) ? s : 'partition';
  });

  const [length, setLength] = useState(() => getUrlString('l', '5.0'));
  const [heightOrWidth, setHeightOrWidth] = useState(() => getUrlString('h', '2.7'));
  const [openingsArea, setOpeningsArea] = useState(() => getUrlString('openings', '0.0'));
  const [layers, setLayers] = useState<DrywallLayers>(() => (getUrlNumber('layers', 1) === 2 ? 2 : 1));
  const [studSpacing, setStudSpacing] = useState<StudSpacingMm>(() => (getUrlNumber('step', 600) === 400 ? 400 : 600));
  const [sheetSize, setSheetSize] = useState<DrywallSheetSize>(() => {
    const sz = getUrlString('size', '2500x1200') as DrywallSheetSize;
    return ['2500x1200', '3000x1200'].includes(sz) ? sz : '2500x1200';
  });
  const [withInsulation, setWithInsulation] = useState(() => getUrlNumber('ins', 1) === 1);
  const [margin, setMargin] = useState(() => getUrlNumber('margin', 7));
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Синхронизация состояния с URL-параметрами через history.replaceState
  useEffect(() => {
    syncUrlParams({
      type: structureType !== 'partition' ? structureType : undefined,
      l: length !== '5.0' ? length : undefined,
      h: heightOrWidth !== '2.7' ? heightOrWidth : undefined,
      openings: openingsArea !== '0.0' ? openingsArea : undefined,
      layers: layers !== 1 ? layers : undefined,
      step: studSpacing !== 600 ? studSpacing : undefined,
      size: sheetSize !== '2500x1200' ? sheetSize : undefined,
      ins: withInsulation ? undefined : 0,
      margin: margin !== 7 ? margin : undefined
    });
  }, [structureType, length, heightOrWidth, openingsArea, layers, studSpacing, sheetSize, withInsulation, margin]);

  const result = useMemo(() => {
    const l = parseFloat(length.replace(',', '.')) || 0;
    const h = parseFloat(heightOrWidth.replace(',', '.')) || 0;
    const op = parseFloat(openingsArea.replace(',', '.')) || 0;

    if (l <= 0 || h <= 0) return null;

    return calculateGipsokarton({
      structureType,
      lengthM: l,
      heightOrWidthM: h,
      openingsAreaM2: structureType === 'ceiling' ? 0 : op,
      layers,
      studSpacingMm: studSpacing,
      sheetSize,
      withInsulation: structureType === 'partition' ? withInsulation : false,
      marginPercent: margin
    });
  }, [structureType, length, heightOrWidth, openingsArea, layers, studSpacing, sheetSize, withInsulation, margin]);

  const structureNames: Record<DrywallStructureType, { title: string; knauf: string; desc: string }> = {
    partition: {
      title: 'Межкомнатная перегородка',
      knauf: 'КНАУФ С 111 / С 112',
      desc: 'Каркас зашивается листами с обеих сторон, внутри прокладывается шумоизоляция.'
    },
    wall_lining: {
      title: 'Облицовка стены (фальшстена)',
      knauf: 'КНАУФ С 623',
      desc: 'Каркас на прямых подвесах для идеального выравнивания неровных стен.'
    },
    ceiling: {
      title: 'Подвесной потолок',
      knauf: 'КНАУФ П 113',
      desc: 'Одноуровневый металлический каркас на подвесах и крабах под зашивку в 1 слой.'
    }
  };

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните длину и высоту конструкции для расчета гипсокартона и профилей.
        </div>
      );
    }

    const currentInfo = structureNames[result.structureType];

    return (
      <div class="space-y-6">
        {/* Информационный бейдж системы */}
        <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] text-xs space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="font-bold text-sm text-[var(--accent)] flex items-center gap-1.5">
              🧱 {currentInfo.title}
            </span>
            <span class="px-2 py-0.5 rounded-md font-mono text-[11px] bg-[var(--accent)]/10 text-[var(--accent)] font-semibold">
              {currentInfo.knauf}
            </span>
          </div>
          <p class="text-[var(--text-muted)] leading-relaxed">{currentInfo.desc}</p>
          <div class="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
            <span>Площадь конструкции: <b class="text-[var(--text)]">{result.netAreaM2} м²</b></span>
            <span>Обшивка ({result.layers} {result.layers === 1 ? 'слой' : 'слоя'}): <b class="text-[var(--text)]">{result.claddingAreaM2} м²</b></span>
          </div>
        </div>

        {/* Главная карточка: Листы ГКЛ и основные профили */}
        <div class="p-5 rounded-2xl bg-[var(--surface-hover)]/60 border border-[var(--border)] space-y-4">
          <div class="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Основные материалы с запасом {result.marginPercent}%
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <div class="text-3xl font-extrabold text-[var(--accent)] tracking-tight">
                {result.sheetsCount} <span class="text-base font-medium text-[var(--text-muted)]">листов</span>
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-0.5">
                ГКЛ {result.sheetSize === '3000x1200' ? '3.0 × 1.2 м' : '2.5 × 1.2 м'}
              </div>
            </div>
            <div>
              <div class="text-3xl font-extrabold text-[var(--text)] tracking-tight">
                {result.studProfilesCount + result.guideProfilesCount} <span class="text-base font-medium text-[var(--text-muted)]">проф.</span>
              </div>
              <div class="text-xs text-[var(--text-muted)] mt-0.5">
                хлыстов по 3.0 м (ПС + ПН)
              </div>
            </div>
          </div>
        </div>

        {/* Спецификация 1: Металлокаркас */}
        <div class="space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            1. Металлокаркас (профили 3.0 м и соединители)
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Направляющий профиль (ПН/UD)</div>
                <div class="text-[10px] text-[var(--text-muted)]">{result.guideProfilesMeters} пог. м по контуру</div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--accent)]">{result.guideProfilesCount} шт.</div>
                <div class="text-[10px] text-[var(--text-muted)]">по 3 м</div>
              </div>
            </div>

            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">
                  {result.structureType === 'ceiling' ? 'Потолочный профиль (ПП/CD)' : 'Стоечный профиль (ПС/CW)'}
                </div>
                <div class="text-[10px] text-[var(--text-muted)]">шаг {result.studSpacingMm} мм ({result.studProfilesMeters} м)</div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--accent)]">{result.studProfilesCount} шт.</div>
                <div class="text-[10px] text-[var(--text-muted)]">по 3 м</div>
              </div>
            </div>

            {result.hangersCount > 0 && (
              <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
                <div>
                  <div class="text-xs font-semibold text-[var(--text)]">Прямые подвесы с тягами</div>
                  <div class="text-[10px] text-[var(--text-muted)]">для крепления к потолку/стене</div>
                </div>
                <div class="text-right">
                  <div class="font-bold text-sm text-[var(--text)]">{result.hangersCount} шт.</div>
                </div>
              </div>
            )}

            {result.connectorsCrabsCount > 0 && (
              <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
                <div>
                  <div class="text-xs font-semibold text-[var(--text)]">Соединители «крабы»</div>
                  <div class="text-[10px] text-[var(--text-muted)]">крестовые узлы потолка</div>
                </div>
                <div class="text-right">
                  <div class="font-bold text-sm text-[var(--text)]">{result.connectorsCrabsCount} шт.</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Спецификация 2: Крепёж */}
        <div class="space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            2. Крепёж и метизы
          </h4>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <div class="text-[11px] text-[var(--text-muted)]">Саморезы TN 25 (1-й слой)</div>
              <div class="font-bold text-sm text-[var(--text)] mt-1">{result.screwsTN25Count} шт.</div>
              <div class="text-[10px] text-[var(--text-muted)]">~{Math.ceil(result.screwsTN25Count / 500)} уп. (по 500)</div>
            </div>

            {result.layers === 2 && (
              <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <div class="text-[11px] text-[var(--text-muted)]">Саморезы TN 35 (2-й слой)</div>
                <div class="font-bold text-sm text-[var(--accent)] mt-1">{result.screwsTN35Count} шт.</div>
                <div class="text-[10px] text-[var(--text-muted)]">~{Math.ceil(result.screwsTN35Count / 500)} уп. (по 500)</div>
              </div>
            )}

            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <div class="text-[11px] text-[var(--text-muted)]">Саморезы LN («клопы»)</div>
              <div class="font-bold text-sm text-[var(--text)] mt-1">{result.screwsLNCount} шт.</div>
              <div class="text-[10px] text-[var(--text-muted)]">для металла</div>
            </div>

            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <div class="text-[11px] text-[var(--text-muted)]">Дюбель-гвозди 6×40</div>
              <div class="font-bold text-sm text-[var(--text)] mt-1">{result.dowelsCount} шт.</div>
              <div class="text-[10px] text-[var(--text-muted)]">в пол/потолок</div>
            </div>
          </div>
        </div>

        {/* Спецификация 3: Изоляция и стыки */}
        <div class="space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            3. Изоляция и отделка стыков
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Демпферная лента (Диктунгсбанд)</div>
                <div class="text-[10px] text-[var(--text-muted)]">виброизоляция направляющих</div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--accent)]">{result.damperTapeMeters} м.п.</div>
                <div class="text-[10px] text-[var(--text-muted)]">{result.damperTapeRolls30m} рул. (по 30м)</div>
              </div>
            </div>

            {result.insulationAreaM2 > 0 && (
              <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
                <div>
                  <div class="text-xs font-semibold text-[var(--text)]">Звукоизоляция (минвата)</div>
                  <div class="text-[10px] text-[var(--text-muted)]">Knauf Акустик / Rockwool</div>
                </div>
                <div class="text-right">
                  <div class="font-bold text-sm text-[var(--accent)]">{result.insulationAreaM2} м²</div>
                  <div class="text-[10px] text-[var(--text-muted)]">{result.insulationPackagesCount} пач. (по 6м²)</div>
                </div>
              </div>
            )}

            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Лента для швов (серпянка)</div>
                <div class="text-[10px] text-[var(--text-muted)]">армирование стыков листов</div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--text)]">{result.jointTapeMeters} м.п.</div>
                <div class="text-[10px] text-[var(--text-muted)]">{result.jointTapeRolls50m} рул. (по 50м)</div>
              </div>
            </div>

            <div class="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between">
              <div>
                <div class="text-xs font-semibold text-[var(--text)]">Шпаклёвка для швов (Fugen)</div>
                <div class="text-[10px] text-[var(--text-muted)]">заделка швов и саморезов</div>
              </div>
              <div class="text-right">
                <div class="font-bold text-sm text-[var(--text)]">{result.jointPuttyKg} кг</div>
                <div class="text-[10px] text-[var(--text-muted)]">{result.jointPuttyBags25kg} меш. (по 25кг)</div>
              </div>
            </div>
          </div>
        </div>

        {/* Технологические примечания */}
        <div class="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]/50 space-y-1.5 text-xs">
          <div class="font-semibold text-[var(--text)] flex items-center gap-1.5">
            📋 Правила монтажа по СП 163.1325800:
          </div>
          <ul class="space-y-1 text-[var(--text-muted)] list-disc pl-4">
            {result.notes.map((note, idx) => (
              <li key={idx} class="leading-relaxed">{note}</li>
            ))}
          </ul>
        </div>

        {/* Экспорт и действия */}
        <CalculationActions
          calcSlug="kalkulyator-gipsokartona"
          calcName="Гипсокартон и профили"
          defaultTitle={`${currentInfo.title} (${result.netAreaM2} м²)`}
          summaryText={`Гипсокартон: ${result.sheetsCount} листов, ${result.studProfilesCount + result.guideProfilesCount} профилей (3м), ${result.screwsTN25Count} саморезов на площадь ${result.netAreaM2} м².`}
        />
      </div>
    );
  };

  return (
    <div class="calc-grid grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Левая колонка: Форма параметров */}
      <div class="calculator-inputs no-print lg:col-span-7 space-y-6">
        {/* Блок 1: Тип конструкции */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-[var(--text)]">1. Тип гипсокартонной конструкции</h3>
            <span class="text-xs text-[var(--text-muted)] font-mono">СП 163.1325800</span>
          </div>

          <SegmentedControl
            options={[
              { value: 'partition', label: 'Перегородка (2 стороны)' },
              { value: 'wall_lining', label: 'Стена на относе' },
              { value: 'ceiling', label: 'Подвесной потолок' }
            ]}
            value={structureType}
            onChange={(val) => setStructureType(val as DrywallStructureType)}
          />
        </div>

        {/* Блок 2: Размеры конструкции */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h3 class="text-sm font-bold text-[var(--text)]">
            2. Размеры {structureType === 'ceiling' ? 'потолка (длина × ширина)' : 'стены / перегородки (длина × высота)'}
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="drywall-length"
              label={structureType === 'ceiling' ? 'Длина потолка' : 'Длина стены / перегородки'}
              value={length}
              onChange={setLength}
              min={1}
              max={100}
              step={0.1}
              unit="м"
              presets={[
                { label: '3.0 м', value: 3.0 },
                { label: '4.5 м', value: 4.5 },
                { label: '6.0 м', value: 6.0 }
              ]}
            />

            <NumericInput
              id="drywall-height"
              label={structureType === 'ceiling' ? 'Ширина потолка' : 'Высота потолка / стены'}
              value={heightOrWidth}
              onChange={setHeightOrWidth}
              min={1}
              max={20}
              step={0.05}
              unit="м"
              presets={
                structureType === 'ceiling'
                  ? [
                      { label: '2.5 м', value: 2.5 },
                      { label: '3.5 м', value: 3.5 },
                      { label: '4.5 м', value: 4.5 }
                    ]
                  : [
                      { label: '2.5 м', value: 2.5 },
                      { label: '2.7 м', value: 2.7 },
                      { label: '3.0 м', value: 3.0 }
                    ]
              }
            />
          </div>

          {structureType !== 'ceiling' && (
            <NumericInput
              id="drywall-openings"
              label="Площадь дверных и оконных проёмов (вычитается)"
              value={openingsArea}
              onChange={setOpeningsArea}
              min={0}
              max={50}
              step={0.1}
              unit="м²"
              hint="Стандартный дверной проем 80×200 см = 1.6 м²"
              presets={[
                { label: 'Без дверей (0 м²)', value: 0 },
                { label: '1 дверь (1.6 м²)', value: 1.6 },
                { label: '2 двери (3.2 м²)', value: 3.2 }
              ]}
            />
          )}
        </div>

        {/* Блок 3: Конфигурация обшивки и каркаса */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h3 class="text-sm font-bold text-[var(--text)]">3. Конфигурация каркаса и слои обшивки</h3>

          <div class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                Количество слоёв обшивки ГКЛ:
              </label>
              <SegmentedControl
                options={[
                  { value: '1', label: '1 слой ГКЛ (стандарт)' },
                  { value: '2', label: '2 слоя ГКЛ (усиленная шумоизоляция)' }
                ]}
                value={layers.toString()}
                onChange={(val) => setLayers(parseInt(val, 10) as DrywallLayers)}
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                Шаг стоечных профилей:
              </label>
              <SegmentedControl
                options={[
                  { value: '600', label: '600 мм (стандартный КНАУФ)' },
                  { value: '400', label: '400 мм (усиленный / под плитку)' }
                ]}
                value={studSpacing.toString()}
                onChange={(val) => setStudSpacing(parseInt(val, 10) as StudSpacingMm)}
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-[var(--text-muted)] mb-2">
                Размер листа гипсокартона:
              </label>
              <SegmentedControl
                options={[
                  { value: '2500x1200', label: '2500 × 1200 мм (3.0 м²)' },
                  { value: '3000x1200', label: '3000 × 1200 мм (3.6 м²)' }
                ]}
                value={sheetSize}
                onChange={(val) => setSheetSize(val as DrywallSheetSize)}
              />
            </div>

            {structureType === 'partition' && (
              <div class="pt-2 flex items-center justify-between border-t border-[var(--border)]/60">
                <span class="text-xs font-semibold text-[var(--text)]">
                  Минераловатная шумоизоляция внутри перегородки:
                </span>
                <button
                  type="button"
                  onClick={() => setWithInsulation(!withInsulation)}
                  class={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    withInsulation
                      ? 'bg-[var(--accent)] text-[var(--btn-text)] shadow-sm'
                      : 'bg-[var(--surface-hover)] text-[var(--text-muted)] border border-[var(--border)]'
                  }`}
                >
                  {withInsulation ? 'Включено (50 мм)' : 'Без ваты'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Блок 4: Запас на подрезку */}
        <div class="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <h3 class="text-sm font-bold text-[var(--text)]">4. Технологический запас на раскрой</h3>
          <MarginSlider
            value={margin}
            onChange={setMargin}
            sublabel="Запас на обрезки листов ГКЛ и нахлест профилей (рекомендуется 7–10%)."
          />
        </div>
      </div>

      {/* Правая колонка: Десктопные результаты */}
      <div id="calculator-result" class="calculator-result-card hidden lg:block lg:col-span-5 sticky top-24">
        <div class="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-xl space-y-6">
          <div class="flex items-center justify-between border-b border-[var(--border)] pb-4">
            <div>
              <h3 class="text-base font-bold text-[var(--text)]">Спецификация материалов</h3>
              <p class="text-xs text-[var(--text-muted)] mt-0.5">по правилам СП 163.1325800.2014</p>
            </div>
            <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse no-print" title="Расчет активен" />
          </div>

          {renderResultsContent()}
        </div>
      </div>

      {/* Мобильная нижняя плашка */}
      <div class="no-print lg:hidden fixed bottom-16 inset-x-0 z-30 p-3 bg-[var(--surface)]/90 backdrop-blur-md border-t border-[var(--border)] shadow-lg">
        <div class="max-w-md mx-auto flex items-center justify-between gap-3">
          <div>
            <div class="text-[10px] uppercase font-semibold text-[var(--text-muted)]">Итого ГКЛ:</div>
            <div class="text-base font-extrabold text-[var(--accent)]">
              {result ? `${result.sheetsCount} листов (${result.studProfilesCount + result.guideProfilesCount} проф.)` : '—'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            class="px-4 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--btn-text)] text-xs font-bold shadow-md active:scale-95 transition-transform cursor-pointer"
          >
            Смета каркаса
          </button>
        </div>
      </div>

      {/* Мобильная шторка с деталями */}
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
                <h3 class="text-base font-bold text-[var(--text)]">Смета гипсокартона</h3>
                <p class="text-xs text-[var(--text-muted)]">СП 163.1325800 / КНАУФ</p>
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
