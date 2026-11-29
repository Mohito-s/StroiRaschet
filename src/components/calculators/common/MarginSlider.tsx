import { useId } from 'preact/hooks';

export interface MarginPreset {
  value: number;
  label: string;
  hint?: string;
}

export interface MarginSliderProps {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  sublabel?: string;
  presets?: MarginPreset[];
}

const DEFAULT_PRESETS: MarginPreset[] = [
  { value: 0, label: '0%', hint: 'Чистый расчёт' },
  { value: 3, label: '3%', hint: 'Фанера / гладкая опалубка' },
  { value: 5, label: '5%', hint: 'Стандарт (ГОСТ)' },
  { value: 10, label: '10%', hint: 'В грунт / неровности' },
  { value: 15, label: '15%', hint: 'Сложный грунт' },
];

/**
 * Мобильно-адаптивный ползунок запаса материалов с интерактивными тач-чипсами
 * Поддерживает как плавное перетаскивание на тачскрине (touch-action: pan-x),
 * так и мгновенный выбор в 1 тап пальцем.
 */
export function MarginSlider({
  value,
  onChange,
  id,
  name,
  min = 0,
  max = 15,
  step = 1,
  label = 'Технологический запас',
  sublabel = 'Усадка смеси и технологические допуски',
  presets = DEFAULT_PRESETS,
}: MarginSliderProps) {
  const autoId = useId();
  const sliderId = id || `slider-${label.toLowerCase().replace(/[^a-z0-9а-яё]/gi, '-')}-${autoId}`;
  const sliderName = name || sliderId;

  return (
    <div class="space-y-3">
      {/* Header with live value badge */}
      <div class="flex justify-between items-center flex-wrap gap-2">
        <label for={sliderId} class="text-xs sm:text-sm font-semibold text-[var(--text)] flex items-center gap-2 cursor-pointer">
          <span>{label}:</span>
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold font-mono bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
            +{value}%
          </span>
        </label>
        {sublabel && (
          <span class="text-[11px] text-[var(--text-muted)] truncate max-w-full">
            {sublabel}
          </span>
        )}
      </div>

      {/* Touch-optimized Range Input */}
      <div class="relative py-1">
        <input
          id={sliderId}
          name={sliderName}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onInput={(e) => onChange(Number((e.target as HTMLInputElement).value))}
          onChange={(e) => onChange(Number((e.target as HTMLInputElement).value))}
          class="w-full cursor-pointer accent-[var(--accent)] focus:outline-none"
          style={{ touchAction: 'none' }}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
        />
      </div>

      {/* Quick Tap Chips for Mobile & Desktop (1-tap selection) */}
      <div class="grid grid-cols-5 gap-1.5 sm:gap-2">
        {presets.map((preset) => {
          const isActive = value === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onChange(preset.value);
              }}
              title={preset.hint || `${preset.value}%`}
              class={`py-2 px-1 sm:px-2 rounded-xl text-xs font-semibold transition-all min-h-[44px] flex flex-col items-center justify-center cursor-pointer select-none active:scale-95 border ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--bg)] font-bold border-[var(--accent)] shadow-md shadow-[var(--accent-glow)]'
                  : 'bg-[var(--surface-hover)] text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]/40'
              }`}
              style={{ touchAction: 'manipulation' }}
            >
              <span class="text-xs sm:text-sm font-mono leading-none">{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
