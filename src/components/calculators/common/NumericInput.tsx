import { useId } from 'preact/hooks';

export interface NumericInputPreset {
  label: string;
  value: number | string;
}

export interface NumericInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  name?: string;
  placeholder?: string;
  unit?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: string | number;
  presets?: NumericInputPreset[];
  showSteppers?: boolean;
}

/**
 * Числовое поле ввода с поддержкой инкремента/декремента (+/-), быстрых чипсов-пресетов (1-tap)
 * и гарантией открытия удобной цифровой клавиатуры на смартфонах (inputMode="decimal").
 */
export function NumericInput({
  label,
  value,
  onChange,
  id,
  name,
  placeholder,
  unit,
  hint,
  min,
  max,
  step,
  presets,
  showSteppers = true
}: NumericInputProps) {
  const autoId = useId();
  const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9а-яё]/gi, '-')}-${autoId}`;
  const inputName = name || inputId;

  const handleStep = (direction: 1 | -1) => {
    const current = parseFloat(value.replace(',', '.')) || 0;
    const stepVal = step !== undefined ? parseFloat(String(step)) : 1;
    let next = current + direction * stepVal;

    if (min !== undefined && next < min) next = min;
    if (max !== undefined && next > max) next = max;

    const stepDecimals = String(stepVal).split('.')[1]?.length || 0;
    const formatted = stepDecimals > 0 ? next.toFixed(stepDecimals) : String(Math.round(next));
    onChange(formatted);
  };

  return (
    <div class="min-w-0">
      <div class="flex justify-between items-center mb-1.5 gap-1">
        <label for={inputId} class="block text-xs font-medium text-[var(--text)] cursor-pointer truncate">
          {label}
        </label>
        {unit && (
          <span class="text-[11px] font-mono font-semibold text-[var(--accent)] shrink-0" aria-label={`Единица измерения: ${unit}`}>
            {unit}
          </span>
        )}
      </div>

      <div class="relative flex items-center gap-1.5">
        {showSteppers && (
          <button
            type="button"
            onClick={() => handleStep(-1)}
            disabled={min !== undefined && (parseFloat(value.replace(',', '.')) || 0) <= min}
            class="w-9 sm:w-10 h-10 sm:h-11 shrink-0 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] hover:border-[var(--accent)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-base font-bold text-[var(--text)] flex items-center justify-center transition-all select-none cursor-pointer"
            aria-label={`Уменьшить ${label}`}
            tabIndex={-1}
          >
            −
          </button>
        )}

        <div class="relative flex-grow min-w-0">
          <input
            id={inputId}
            name={inputName}
            aria-label={`${label}${unit ? `, ${unit}` : ''}`}
            type="text"
            inputMode="decimal"
            value={value}
            onInput={(e) => onChange((e.target as HTMLInputElement).value)}
            min={min}
            max={max}
            step={step !== undefined ? String(step) : undefined}
            placeholder={placeholder}
            class={`w-full px-2 sm:px-3 py-2 sm:py-2.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none transition-colors text-sm sm:text-base font-mono min-h-[40px] sm:min-h-[44px] ${
              showSteppers ? 'text-center' : 'pr-8'
            }`}
          />
          {value && !showSteppers && (
            <button
              type="button"
              onClick={() => onChange('')}
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] p-1.5 rounded-md text-xs opacity-60 hover:opacity-100 transition-opacity min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer"
              aria-label={`Очистить поле ${label}`}
              title="Очистить"
              tabIndex={-1}
            >
              ✕
            </button>
          )}
        </div>

        {showSteppers && (
          <button
            type="button"
            onClick={() => handleStep(1)}
            disabled={max !== undefined && (parseFloat(value.replace(',', '.')) || 0) >= max}
            class="w-9 sm:w-10 h-10 sm:h-11 shrink-0 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] hover:border-[var(--accent)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-base font-bold text-[var(--text)] flex items-center justify-center transition-all select-none cursor-pointer"
            aria-label={`Увеличить ${label}`}
            tabIndex={-1}
          >
            +
          </button>
        )}
      </div>

      {presets && presets.length > 0 && (
        <div class="flex flex-wrap gap-1.5 mt-2 overflow-x-auto no-scrollbar touch-pan-x">
          {presets.map((p) => {
            const isSelected = String(value) === String(p.value);
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange(String(p.value))}
                class={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer min-h-[28px] ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)] font-semibold'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--text-muted)]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}

      {hint && (
        <span class="text-[11px] text-[var(--text-muted)] mt-1.5 block">
          {hint}
        </span>
      )}
    </div>
  );
}
