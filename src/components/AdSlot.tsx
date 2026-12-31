import { useEffect, useRef } from 'react';
import type { Language } from '../i18n/translations';

interface AdSlotProps {
  placement: 'top' | 'bottom';
  lang?: Language;
  className?: string;
}

/**
 * Clean, responsive Monetag banner slot container.
 * Uses a real DOM comment node placeholder so ads can be inserted safely without
 * overlapping pairing codes or primary action buttons.
 */
export function AdSlot({ placement, lang = 'en', className = '' }: AdSlotProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || el.childNodes.length > 0) return;
    el.appendChild(document.createComment(' PASTE MONETAG BANNER TAG HERE '));
  }, []);

  return (
    <aside
      aria-label={lang === 'hi' ? 'विज्ञापन' : 'Advertisement'}
      data-ad-placement={placement}
      className={`w-full max-w-4xl mx-auto ${className}`}
    >
      <div className="rounded-xl border border-dashed border-slate-300/90 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/50 px-3 py-2.5 flex flex-col items-center justify-center gap-1.5 min-h-[88px] overflow-hidden">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500 select-none">
          {lang === 'hi' ? 'विज्ञापन' : 'Advertisement'}
        </span>
        {/* PASTE MONETAG BANNER TAG HERE */}
        <div
          ref={containerRef}
          data-ad-slot={`monetag-${placement}-banner`}
          className="w-full min-h-[50px] flex items-center justify-center overflow-hidden"
        />
      </div>
    </aside>
  );
}
