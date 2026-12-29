import { useEffect, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowRight, Cloud, Mail, Smartphone, X } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { Translations } from '../i18n/translations';

export type GuestReminderReason = 'connect_whatsapp' | 'sync_reminder' | 'manual';

interface GuestLoginModalProps {
  open: boolean;
  reason: GuestReminderReason;
  guestItemCount: number;
  t: Translations;
  onClose: () => void;
  onOpenEmailLogin: () => void;
}

export function GuestLoginModal({
  open,
  reason,
  guestItemCount,
  t,
  onClose,
  onOpenEmailLogin,
}: GuestLoginModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      setLoading(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  const title =
    reason === 'connect_whatsapp'
      ? t.guestModalTitleConnect
      : reason === 'sync_reminder'
        ? t.guestModalTitleReminder
        : t.guestModalTitleSave;

  const description =
    reason === 'connect_whatsapp'
      ? t.guestModalDescConnect
      : reason === 'sync_reminder'
        ? `${guestItemCount} ${t.guestModalDescReminder}`
        : t.guestModalDescSave;

  async function handleGoogleSignIn() {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-login-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              {reason === 'connect_whatsapp' ? (
                <Smartphone className="w-4 h-4" />
              ) : (
                <Cloud className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0 space-y-0.5">
              <h3
                id="guest-login-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {guestItemCount > 0 && (
            <div className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
              {t.guestAutoImportNote}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5 leading-relaxed"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{loading ? 'Signing in...' : t.emailHelpSwitchGoogle}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              onClose();
              onOpenEmailLogin();
            }}
            className="w-full min-h-[42px] px-4 py-2 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mail className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{t.guestEmailSignInBtn}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="w-full min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            {t.guestKeepBrowsing}
          </button>
        </div>
      </div>
    </div>
  );
}
