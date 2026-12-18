import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  calculateLestnica
} from '../../lib/calc/lestnica';
import { NumericInput } from './common/NumericInput';
import { SegmentedControl } from './common/SegmentedControl';
import { CalculationActions } from './CalculationActions';
import { getUrlString, syncUrlParams } from '../../lib/calc/urlSync';

export function LestnicaCalculator() {
  const [height, setHeight] = useState(() => getUrlString('h', '2800'));
  const [openingLength, setOpeningLength] = useState(() => getUrlString('open_l', '3000'));
  const [floorThickness, setFloorThickness] = useState(() => getUrlString('floor_t', '250'));
  const [stairWidth, setStairWidth] = useState(() => getUrlString('w', '900'));
  const [overhang, setOverhang] = useState(() => getUrlString('ovh', '30'));
  const [desiredStepH, setDesiredStepH] = useState(() => getUrlString('step_h', '175'));
  const [hasOpeningCheck, setHasOpeningCheck] = useState<'yes' | 'no'>(() => {
    const c = getUrlString('chk_open', 'yes');
    return c === 'no' ? 'no' : 'yes';
  });
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Sync state to URL params via history.replaceState (Pillar 3: 1-click share)
  useEffect(() => {
    syncUrlParams({
      h: height !== '2800' ? height : undefined,
      open_l: hasOpeningCheck === 'yes' && openingLength !== '3000' ? openingLength : undefined,
      floor_t: floorThickness !== '250' ? floorThickness : undefined,
      w: stairWidth !== '900' ? stairWidth : undefined,
      ovh: overhang !== '30' ? overhang : undefined,
      step_h: desiredStepH !== '175' ? desiredStepH : undefined,
      chk_open: hasOpeningCheck !== 'yes' ? hasOpeningCheck : undefined
    });
  }, [height, openingLength, floorThickness, stairWidth, overhang, desiredStepH, hasOpeningCheck]);

  const result = useMemo(() => {
    const h = parseFloat(height.replace(',', '.')) || 0;
    const openLen = hasOpeningCheck === 'yes' ? (parseFloat(openingLength.replace(',', '.')) || undefined) : undefined;
    const floorT = parseFloat(floorThickness.replace(',', '.')) || 250;
    const width = parseFloat(stairWidth.replace(',', '.')) || 900;
    const parsedOvh = parseFloat(overhang.replace(',', '.'));
    const ovh = Number.isNaN(parsedOvh) ? 30 : Math.max(0, parsedOvh);
    const targetH = parseFloat(desiredStepH.replace(',', '.')) || 175;

    if (h <= 0) return null;

    return calculateLestnica({
      heightMm: h,
      openingLengthMm: openLen,
      floorThicknessMm: floorT,
      stairWidthMm: width,
      overhangMm: ovh,
      desiredStepHeightMm: targetH
    });
  }, [height, openingLength, floorThickness, stairWidth, overhang, desiredStepH, hasOpeningCheck]);

  const renderResultsContent = () => {
    if (!result) {
      return (
        <div class="py-12 text-center text-[var(--text-muted)] text-sm">
          Заполните высоту между этажами для расчета параметров лестницы.
        </div>
      );
    }

    return (
      <div class="space-y-6">
        {/* Warnings */}
        {result.hasClearanceWarning && result.headClearanceMm !== undefined && (
          <div class="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Опасность удара головой (СП 55.13330 п. 6.8):
            </span>
            <p>
              Просвет между ступенью и кромкой перекрытия составляет всего <strong>{result.headClearanceMm} мм</strong> (норма не менее <strong>2000 мм</strong>). Спускающийся человек будет задевать головой потолок. Рекомендуется увеличить длину проема в перекрытии минимум на {Math.round(result.minClearanceAllowedMm - result.headClearanceMm)} мм или сделать лестницу с площадкой/поворотом.
            </p>
          </div>
        )}

        {result.angleStatus === 'steep' && (
          <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-400 space-y-1">
            <span class="font-bold flex items-center gap-1.5 text-sm">
              ⚠️ Крутой уклон марша ({result.angleDeg}°):
            </span>
            <p>
              Угол более 40° затрудняет спуск детям и пожилым людям. По СП 55.13330 комфортный диапазон для жилья — от 30° до 38°.
            </p>
          </div>
        )}

        {/* Main Highlights */}
        <div class="grid grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Количество подъемов
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--accent)] tracking-tight">
              {result.risesCount}{' '}
              <span class="text-sm font-sans font-semibold text-[var(--text)]">шагов</span>
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              {result.stepsCount} ступеней + пол 2-го эт.
            </span>
          </div>

          <div class="p-4 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)]">
            <span class="text-[11px] uppercase font-bold tracking-wider text-[var(--text-muted)] block mb-1">
              Размер ступени (h × s)
            </span>
            <div class="text-2xl sm:text-3xl font-black font-mono text-[var(--text)] tracking-tight">
              {result.stepHeightMm}{' '}
              <span class="text-sm font-sans font-normal text-[var(--text-muted)]">×</span>{' '}
              {result.treadDepthMm}
            </div>
            <span class="text-[10px] text-[var(--text-muted)] mt-1 block">
              со свесом {result.fullStepDepthMm} мм
            </span>
          </div>
        </div>

        {/* Ergonomic Indicators */}
        <div class="space-y-2">
          <span class="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)] block">
            Проверка норм эргономики и безопасности
          </span>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <div>
              <span class="text-[var(--text-muted)] block">Формула Блонделя (2h + s):</span>
              <span class="text-[10px] text-[var(--text-muted)]">Норма: 600–640 мм (длина среднего шага)</span>
            </div>
            <span class={`font-mono font-bold ${result.isBlondelValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
              {result.blondelValue} мм {result.isBlondelValid ? '✓ Оптимум' : '(!)'}
            </span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <div>
              <span class="text-[var(--text-muted)] block">Угол наклона марша:</span>
              <span class="text-[10px] text-[var(--text-muted)]">СП 55.13330: комфортно 30°–38°</span>
            </div>
            <span class={`font-mono font-bold ${result.isAngleComfortable ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
              {result.angleDeg}° ({result.angleStatus === 'ideal' ? 'Идеальный' : result.angleStatus === 'comfortable' ? 'Комфортный' : 'Крутой'})
            </span>
          </div>

          {result.headClearanceMm !== undefined && (
            <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
              <div>
                <span class="text-[var(--text-muted)] block">Просвет над головой:</span>
                <span class="text-[10px] text-[var(--text-muted)]">СП 55.13330 п. 6.8: мин. 2000 мм</span>
              </div>
              <span class={`font-mono font-bold ${!result.hasClearanceWarning ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                {result.headClearanceMm} мм {!result.hasClearanceWarning ? '✓ Безопасно' : '✗ Опасно'}
              </span>
            </div>
          )}
        </div>

        {/* Detailed Bill of Materials */}
        <div class="space-y-2.5">
          <span class="text-xs uppercase font-bold tracking-wider text-[var(--text-muted)] block">
            Спецификация пиломатериалов
          </span>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Длина лестницы по полу (проекция):</span>
            <span class="font-mono font-bold text-[var(--text)]">{(result.stairLengthMm / 1000).toFixed(2)} м ({result.stairLengthMm} мм)</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Длина косоура / тетивы:</span>
            <span class="font-mono font-bold text-[var(--accent)]">{(result.stringerLengthMm / 1000).toFixed(2)} м ({result.stringersCount} шт.)</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Ступени ({result.stepThicknessMm}×{result.fullStepDepthMm}×{result.stairWidthMm} мм):</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.stepsCountTotal} шт.</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Подступенки ({result.stepHeightMm}×{result.stairWidthMm} мм):</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.risersCountTotal} шт.</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Поручень / перила (с запасом 10%):</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.handrailLengthM} пог. м</span>
          </div>

          <div class="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs sm:text-sm">
            <span class="text-[var(--text-muted)]">Балясины ограждения:</span>
            <span class="font-mono font-bold text-[var(--text)]">{result.balustersCount} шт.</span>
          </div>
        </div>

        {/* Calculation Actions */}
        <CalculationActions
          calcSlug="kalkulyator-lestnicy"
          calcName="Калькулятор параметров межэтажной лестницы"
          defaultTitle="Параметры межэтажной лестницы"
          summaryText={`${result.risesCount} шагов (${result.stepHeightMm}×${result.treadDepthMm} мм), угол ${result.angleDeg}°, длина марша ${(result.stairLengthMm / 1000).toFixed(2)} м`}
        />
      </div>
    );
  };

  return (
    <div class="grid grid-cols-1 [@media(min-width:900px)]:grid-cols-12 gap-8 items-start">
      {/* Left Column: Input Controls */}
      <div class="calculator-inputs no-print min-w-0 max-w-full [@media(min-width:900px)]:col-span-7 glass-card rounded-3xl p-5 sm:p-7 border border-[var(--border)] shadow-xl space-y-6">
        <div>
          <NumericInput
            id="stair-height"
            label="Высота между чистыми полами 1-го и 2-го этажей"
            unit="мм"
            value={height}
            onChange={setHeight}
            min={1000}
            max={5000}
            step={10}
            hint="Замер от финишного покрытия 1 этажа до финишного покрытия 2 этажа"
            presets={[
              { label: '2600 мм', value: '2600' },
              { label: '2700 мм', value: '2700' },
              { label: '2800 мм', value: '2800' },
              { label: '3000 мм', value: '3000' },
              { label: '3200 мм', value: '3200' }
            ]}
          />
        </div>

        <div>
          <span class="text-xs uppercase font-extrabold tracking-wider text-[var(--accent)] mb-2 block">
            Проверка проема перекрытия (потолка)
          </span>
          <SegmentedControl
            label="Учитывать проем в потолке?"
            value={hasOpeningCheck}
            onChange={(val) => setHasOpeningCheck(val)}
            options={[
              { value: 'yes', label: 'Да, есть перекрытие' },
              { value: 'no', label: 'Нет (второй свет / открытая)' }
            ]}
          />
        </div>

        {hasOpeningCheck === 'yes' && (
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumericInput
              id="stair-opening"
              label="Длина проема в потолке"
              unit="мм"
              value={openingLength}
              onChange={setOpeningLength}
              min={1200}
              max={6000}
              step={50}
              presets={[
                { label: '2200 мм', value: '2200' },
                { label: '2600 мм', value: '2600' },
                { label: '3000 мм', value: '3000' },
                { label: '3500 мм', value: '3500' }
              ]}
            />
            <NumericInput
              id="stair-floor-thick"
              label="Толщина перекрытия"
              unit="мм"
              value={floorThickness}
              onChange={setFloorThickness}
              min={100}
              max={600}
              step={10}
              presets={[
                { label: '200 мм', value: '200' },
                { label: '250 мм', value: '250' },
                { label: '300 мм', value: '300' }
              ]}
            />
          </div>
        )}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumericInput
            id="stair-width"
            label="Ширина лестничного марша"
            unit="мм"
            value={stairWidth}
            onChange={setStairWidth}
            min={700}
            max={2000}
            step={50}
            hint="По СП 55.13330 норма — не менее 900 мм"
            presets={[
              { label: '800 мм', value: '800' },
              { label: '900 мм', value: '900' },
              { label: '1000 мм', value: '1000' },
              { label: '1200 мм', value: '1200' }
            ]}
          />
          <NumericInput
            id="stair-overhang"
            label="Выступ (свес) ступени"
            unit="мм"
            value={overhang}
            onChange={setOverhang}
            min={0}
            max={50}
            step={5}
            hint="Свес ступени над подступенком"
            presets={[
              { label: '0 мм', value: '0' },
              { label: '20 мм', value: '20' },
              { label: '30 мм', value: '30' },
              { label: '40 мм', value: '40' }
            ]}
          />
        </div>

        <div>
          <NumericInput
            id="stair-target-h"
            label="Желаемая высота одного шага"
            unit="мм"
            value={desiredStepH}
            onChange={setDesiredStepH}
            min={140}
            max={220}
            step={5}
            hint="Оптимальная высота подъема по эргономике — 160–180 мм"
            presets={[
              { label: '160 мм', value: '160' },
              { label: '170 мм', value: '170' },
              { label: '175 мм', value: '175' },
              { label: '180 мм', value: '180' }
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
                Сводная спецификация лестницы
              </span>
              <h3 class="text-lg font-bold text-[var(--text)]">Параметры марша по СП 55</h3>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text-muted)]">
              Формула Блонделя
            </span>
          </div>

          {renderResultsContent()}
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div class="fixed bottom-0 inset-x-0 z-40 [@media(min-width:900px)]:hidden bg-[var(--surface)] backdrop-blur-xl border-t border-[var(--border)] px-4 py-3 flex items-center justify-between gap-3 shadow-2xl">
        <div class="min-w-0">
          <span class="text-[10px] uppercase font-bold text-[var(--text-muted)] block truncate">
            {result ? `${result.risesCount} шагов • угол ${result.angleDeg}°` : 'Заполните параметры'}
          </span>
          <div class="text-base font-black font-mono text-[var(--accent)] truncate">
            {result ? `${result.stepHeightMm} × ${result.treadDepthMm} мм` : '—'}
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
              <h3 class="text-base font-bold text-[var(--text)]">Результаты расчёта лестницы</h3>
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
