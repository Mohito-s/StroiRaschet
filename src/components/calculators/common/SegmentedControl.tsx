export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
  icon?: string;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  label?: string;
}

/**
 * Адаптивный тач-селектор типов/вкладок
 * На мобильных автоматически адаптирует сетку, гарантирует touch target min 44px
 * и предотвращает случайные скролл-срывы благодаря touch-action: manipulation.
 */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
}: SegmentedControlProps<T>) {
  const colsClass =
    options.length === 2
      ? 'grid-cols-2'
      : options.length === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : options.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div class="space-y-2">
      {label && (
        <label class="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </label>
      )}
      <div
        class={`grid ${colsClass} gap-2 p-1.5 rounded-2xl bg-[var(--surface-hover)] border border-[var(--border)] w-full`}
        role="tablist"
      >
        {options.map((option) => {
          const isActive = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(option.value)}
              class={`w-full py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all min-h-[44px] flex flex-col items-center justify-center cursor-pointer select-none text-center active:scale-[0.98] ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--btn-text)] shadow-lg font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)]'
              }`}
              style={{ touchAction: 'manipulation' }}
            >
              <span>{option.label}</span>
              {option.sublabel && (
                <span
                  class={`text-[10px] mt-0.5 ${
                    isActive ? 'opacity-90' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {option.sublabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
