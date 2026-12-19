import { useState, useEffect } from 'preact/hooks';
import { saveCalculation } from '../../lib/storage/myHouse';
import { flushUrlParams, getShareableUrl } from '../../lib/calc/urlSync';
import { exportSingleCalculatorPdf, extractCalculatorRowsFromDom } from '../../lib/export/pdfBuilder';

export interface CalculationActionsProps {
  calcSlug: string;
  calcName: string;
  defaultTitle: string;
  summaryText: string;
  formattedShareUrl?: string;
  onCopySuccess?: () => void;
}

export function CalculationActions({
  calcSlug,
  calcName,
  defaultTitle,
  summaryText,
  formattedShareUrl,
  onCopySuccess
}: CalculationActionsProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveTitle, setSaveTitle] = useState(defaultTitle);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [pdfState, setPdfState] = useState<'idle' | 'busy' | 'done'>('idle');

  // Sync defaultTitle when user updates calculation parameters and save dialog is closed
  useEffect(() => {
    if (!isSaving) {
      setSaveTitle(defaultTitle);
    }
  }, [defaultTitle, isSaving]);

  const handleSave = () => {
    if (!saveTitle.trim()) return;

    flushUrlParams();
    const currentUrl = formattedShareUrl || getShareableUrl() || (typeof window !== 'undefined' ? window.location.href : '');

    saveCalculation({
      title: saveTitle.trim(),
      calcSlug,
      calcName,
      summary: summaryText,
      url: currentUrl
    });

    setSavedSuccess(true);
    setIsSaving(false);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleShareClick = async () => {
    flushUrlParams();
    const url = formattedShareUrl || getShareableUrl() || (typeof window !== 'undefined' ? window.location.href : '');
    if (!url) return;

    // 1. Копируем в буфер обмена
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopiedShare(true);
        if (onCopySuccess) onCopySuccess();
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {
      // Игнорируем ошибку буфера
    }

    // 2. Если поддерживается нативный Web Share API (мобильные устройства)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: defaultTitle,
          text: `${calcName}: ${summaryText}`,
          url
        });
      } catch {
        // Отмена диалога шаринга пользователем — нормальное поведение
      }
    }
  };

  const handleDownloadPdf = async () => {
    if (pdfState === 'busy') return;
    setPdfState('busy');
    try {
      flushUrlParams();
      const shareUrl =
        formattedShareUrl || getShareableUrl() || (typeof window !== 'undefined' ? window.location.href : '');
      const rows = extractCalculatorRowsFromDom();
      await exportSingleCalculatorPdf({
        title: saveTitle.trim() || defaultTitle,
        subtitle: calcName,
        summary: summaryText,
        rows,
        shareUrl
      });
      setPdfState('done');
      setTimeout(() => setPdfState('idle'), 2500);
    } catch {
      setPdfState('idle');
      window.print();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div class="space-y-3 pt-3 border-t border-[var(--border)] max-w-full no-print">
      <div class="flex flex-wrap items-center gap-2 max-w-full">
        {/* Save to "Мой дом" */}
        <button
          type="button"
          onClick={() => setIsSaving(!isSaving)}
          class="btn-primary text-xs py-2 px-3 min-h-[44px] flex items-center justify-center gap-2 cursor-pointer font-semibold flex-1 min-w-[130px] sm:flex-initial"
          title="Сохранить результат в локальную смету «Мой дом»"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
          </svg>
          <span class="truncate">{savedSuccess ? '✓ В «Мой дом»' : 'Сохранить в «Мой дом»'}</span>
        </button>

        {/* Share link with URL params */}
        <button
          type="button"
          onClick={handleShareClick}
          class="btn-secondary text-xs py-2 px-3 min-h-[44px] flex items-center justify-center gap-2 cursor-pointer font-medium flex-1 min-w-[130px] sm:flex-initial"
          title="Скопировать ссылку с текущими параметрами расчёта"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
          </svg>
          <span class="truncate">{copiedShare ? '✓ Скопировано' : 'Поделиться'}</span>
        </button>

        {/* Programmatic PDF Download (works on Desktop, Mobile & Telegram/MAX Mini App) */}
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={pdfState === 'busy'}
          class="btn-secondary text-xs py-2 px-3 min-h-[44px] flex items-center justify-center gap-2 cursor-pointer font-semibold flex-1 min-w-[125px] sm:flex-initial"
          title="Сформировать и скачать реальный файл .pdf (формат A4)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <path d="M12 18v-6"/>
            <path d="m9 15 3 3 3-3"/>
          </svg>
          <span class="truncate">
            {pdfState === 'busy' ? 'Создаю PDF...' : pdfState === 'done' ? '✓ PDF готов' : 'Скачать PDF'}
          </span>
        </button>

        {/* Clean A4 Print */}
        <button
          type="button"
          onClick={handlePrint}
          class="btn-secondary text-xs py-2 px-3 min-h-[44px] flex items-center justify-center gap-2 cursor-pointer font-medium flex-1 min-w-[110px] sm:flex-initial"
          title="Распечатать чистый лист формата A4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="6 9 6 2 18 2 18 9"/>
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
            <rect width="12" height="8" x="6" y="14"/>
          </svg>
          <span class="truncate">Печать</span>
        </button>
      </div>

      {/* Save prompt popup inline */}
      {isSaving && (
        <div class="p-3.5 rounded-xl bg-[var(--surface-hover)] border border-[var(--border)] flex flex-col sm:flex-row items-center gap-2.5 animate-fade-in text-xs max-w-full">
          <span class="text-[var(--text-muted)] shrink-0 font-medium">Название сметы:</span>
          <input
            id="save-estimate-title-input"
            name="saveTitle"
            aria-label="Название сохраняемой сметы"
            type="text"
            value={saveTitle}
            onInput={(e) => setSaveTitle((e.target as HTMLInputElement).value)}
            placeholder="Например: Фундамент гаража 8х10"
            class="flex-grow w-full sm:w-auto px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none min-h-[44px] text-base"
          />
          <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleSave}
              class="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--btn-text)] font-semibold hover:brightness-110 cursor-pointer"
            >
              Сохранить
            </button>
            <button
              type="button"
              onClick={() => setIsSaving(false)}
              class="px-3 py-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              Отмена
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
