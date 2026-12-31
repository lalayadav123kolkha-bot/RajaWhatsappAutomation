import { useState, type FormEvent } from 'react';
import { Check, Copy, HelpCircle, Loader2, X } from 'lucide-react';
import { api } from '../lib/api';
import type { Language, Translations } from '../i18n/translations';
import { formatFriendlyError } from '../shared/errorMessages';
import {
  formatPairingCode,
  normalizePhoneDigits,
  type SessionSnapshot,
} from '../shared/validation';

interface PairingCardProps {
  session: SessionSnapshot;
  lang?: Language;
  t: Translations;
  isModal?: boolean;
  title?: string;
  onClose?: () => void;
  onOpenHelp: () => void;
  onSessionRefresh: () => Promise<void>;
  onPersistSessionState: (next: SessionSnapshot) => Promise<void>;
}

export function PairingCard({
  session,
  lang = 'en',
  t,
  isModal = false,
  title,
  onClose,
  onOpenHelp,
  onSessionRefresh,
  onPersistSessionState,
}: PairingCardProps) {
  const [phoneInput, setPhoneInput] = useState(isModal ? '' : session.phoneNumber || '');
  const [pairing, setPairing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleGenerateCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    const digits = normalizePhoneDigits(phoneInput);
    if (digits.length < 7 || digits.length > 15) {
      setError(t.invalidPhoneError);
      return;
    }

    setPairing(true);
    try {
      const result = await api.requestPairingCode(`+${digits}`);
      const next: SessionSnapshot = {
        ...session,
        status: result.status,
        phoneNumber: `+${digits}`,
        pairingCode: result.formattedCode || formatPairingCode(result.pairingCode),
        lastError: '',
      };
      await onPersistSessionState(next);
      await onSessionRefresh();
      setNotice(
        result.status === 'connected' ? t.alreadyConnectedMsg : t.enterWithin60s,
      );
    } catch (err) {
      setError(formatFriendlyError(err, lang, t.unablePairingError));
    } finally {
      setPairing(false);
    }
  }

  async function handleCopyCode() {
    if (!session.pairingCode) return;
    try {
      await navigator.clipboard.writeText(session.pairingCode.replace('-', ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError(t.copyFailedError);
    }
  }

  return (
    <section
      className={`w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-6 ${
        isModal ? 'shadow-2xl' : 'shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {title || (isModal ? t.connectNewHeading : t.connectHeading)}
            </h1>
            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.helpButton}</span>
            </button>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.connectSub}
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeMenu}
            className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <form onSubmit={handleGenerateCode} className="space-y-3.5">
        <div className="space-y-1.5">
          <label
            htmlFor={isModal ? 'modal-pair-phone' : 'pair-phone'}
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {t.phoneLabel}
          </label>
          <input
            id={isModal ? 'modal-pair-phone' : 'pair-phone'}
            type="tel"
            inputMode="tel"
            required
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="+919876543210"
            className="w-full min-h-[46px] px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.phoneExample}
          </p>
        </div>

        <button
          type="submit"
          disabled={pairing}
          className="w-full min-h-[46px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          {pairing && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{pairing ? t.generating : t.getPairingCode}</span>
        </button>
      </form>

      {session.pairingCode && session.status !== 'connected' && (
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="space-y-0.5">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.pairingCodeLabel}
              </div>
              <div className="text-2xl sm:text-3xl font-mono font-semibold tracking-[0.14em] text-slate-900 dark:text-slate-100 tabular-nums">
                {session.pairingCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[42px] px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{t.copyCode}</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.enterWithin60s}
          </p>
        </div>
      )}

      {!session.pairingCode && session.status === 'connecting' && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5 text-sm text-amber-700 dark:text-amber-400">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{t.finalizingLink}</span>
        </div>
      )}

      {session.lastError && !error && (
        <div className="text-sm text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3.5 py-2.5 leading-relaxed">
          {formatFriendlyError(session.lastError, lang)}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-xl px-3.5 py-2.5 leading-relaxed"
        >
          {error}
        </div>
      )}

      {notice && !session.pairingCode && (
        <div className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3.5 py-2.5 leading-relaxed">
          {notice}
        </div>
      )}
    </section>
  );
}
