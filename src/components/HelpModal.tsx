import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface HelpModalProps {
  open: boolean;
  t: Translations;
  onClose: () => void;
}

export function HelpModal({ open, t, onClose }: HelpModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="help-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {t.helpTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.helpSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeMenu}
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ol className="space-y-4">
          <li className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.helpStep1Title}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.helpStep1Desc}
            </p>
          </li>
          <li className="pb-4 border-b border-slate-100 dark:border-slate-800 space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.helpStep2Title}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.helpStep2Desc}
            </p>
          </li>
          <li className="space-y-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.helpStep3Title}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t.helpStep3Desc}
            </p>
          </li>
        </ol>

        <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5 leading-relaxed">
          {t.helpTip}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          {t.gotIt}
        </button>
      </div>
    </div>
  );
}
