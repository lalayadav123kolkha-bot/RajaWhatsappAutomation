import { useEffect, useState } from 'react';
import {
  HelpCircle,
  Info,
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { SessionSnapshot } from '../shared/validation';
import type { ThemeMode } from '../hooks/useTheme';
import type { Language, Translations } from '../i18n/translations';
import { POLICIES, type InfoModalKey, type LegalModalKey } from './SiteFooter';

interface MenuDrawerProps {
  open: boolean;
  session: SessionSnapshot;
  theme: ThemeMode;
  lang: Language;
  t: Translations;
  userEmail: string;
  isGuest?: boolean;
  disconnecting: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
  onSelectLanguage: (lang: Language) => void;
  onOpenHelp: () => void;
  onOpenInfo?: (key: InfoModalKey) => void;
  onSignIn?: () => void;
  onConnectOtherNumber: () => Promise<void>;
  onDisconnectAndDelete: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function MenuDrawer({
  open,
  session,
  theme,
  lang,
  t,
  userEmail,
  isGuest = false,
  disconnecting,
  onClose,
  onToggleTheme,
  onSelectLanguage,
  onOpenHelp,
  onOpenInfo,
  onSignIn,
  onConnectOtherNumber,
  onDisconnectAndDelete,
  onLogout,
}: MenuDrawerProps) {
  const [confirmAction, setConfirmAction] = useState<'none' | 'replace' | 'delete'>('none');

  useEffect(() => {
    if (!open) {
      setConfirmAction('none');
      return;
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const isConnected = session.status === 'connected';
  const statusLabel =
    session.status === 'connected'
      ? t.statusConnected
      : session.status === 'connecting'
        ? t.statusConnecting
        : t.statusDisconnected;

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Slide-out panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.menuTitle}
        className={`absolute top-0 right-0 h-full w-full max-w-[320px] bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer header */}
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.menuTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeMenu}
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* WhatsApp connection summary */}
          <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isConnected
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                    : session.status === 'connecting'
                      ? 'bg-amber-500'
                      : 'bg-slate-400'
                }`}
                aria-hidden="true"
              />
              <span
                className={`text-xs font-semibold ${
                  isConnected
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : session.status === 'connecting'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <div className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums truncate">
              {session.phoneNumber || t.notLinked}
            </div>
            {isConnected && (
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {session.messagesThisMinute} / {session.rateLimitPerMinute} {t.rateUsed}
              </div>
            )}
          </div>

          {/* Session actions */}
          {isConnected && (
            <div className="space-y-2">
              <button
                type="button"
                disabled={disconnecting}
                onClick={() => setConfirmAction(confirmAction === 'replace' ? 'none' : 'replace')}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition-colors flex items-center gap-3 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <span>{t.connectOtherNumber}</span>
              </button>

              {confirmAction === 'replace' && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl space-y-2.5">
                  <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                    {t.connectOtherConfirm}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction('none')}
                      className="flex-1 min-h-[36px] text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={disconnecting}
                      onClick={async () => {
                        await onConnectOtherNumber();
                        setConfirmAction('none');
                        onClose();
                      }}
                      className="flex-1 min-h-[36px] text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg cursor-pointer"
                    >
                      {disconnecting ? t.wiping : t.confirm}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={disconnecting}
                onClick={() => setConfirmAction(confirmAction === 'delete' ? 'none' : 'delete')}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl transition-colors flex items-center gap-3 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>{t.disconnectDelete}</span>
              </button>

              {confirmAction === 'delete' && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-xl space-y-2.5">
                  <p className="text-xs text-red-800 dark:text-red-300 leading-relaxed">
                    {t.disconnectConfirm}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmAction('none')}
                      className="flex-1 min-h-[36px] text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={disconnecting}
                      onClick={async () => {
                        await onDisconnectAndDelete();
                        setConfirmAction('none');
                        onClose();
                      }}
                      className="flex-1 min-h-[36px] text-xs font-medium bg-red-700 hover:bg-red-800 text-white rounded-lg cursor-pointer"
                    >
                      {disconnecting ? t.wiping : t.confirm}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Preferences: Theme & Language */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            {/* Dark / Light theme switch */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                {theme === 'dark' ? (
                  <Moon className="w-4 h-4 text-slate-400" />
                ) : (
                  <Sun className="w-4 h-4 text-slate-500" />
                )}
                <span>{t.appearance}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={theme === 'dark'}
                onClick={onToggleTheme}
                className="min-h-[36px] px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? t.darkMode : t.lightMode}
              </button>
            </div>

            {/* Language Selector */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Languages className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span>{t.language}</span>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => onSelectLanguage('en')}
                  className={`flex-1 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLanguage('hi')}
                  className={`flex-1 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    lang === 'hi'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  हिंदी
                </button>
              </div>
            </div>
          </div>

          {/* Help guide trigger */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHelp();
            }}
            className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl transition-colors flex items-center gap-3 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span>{t.howToConnect}</span>
          </button>

          {/* About Us & Legal Policies inside Side Menu */}
          {onOpenInfo && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInfo('about');
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl transition-colors flex items-center gap-3 cursor-pointer"
              >
                <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>{POLICIES[lang].aboutLabel}</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5 px-0.5">
                {(['privacy', 'terms', 'disclaimer', 'contact'] as LegalModalKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenInfo(key);
                    }}
                    className="py-1.5 px-2 text-left text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer truncate"
                  >
                    {POLICIES[lang].labels[key]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Drawer footer: Account & Logout / Guest Sign In */}
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {isGuest ? t.guestAccountLabel : userEmail}
          </div>
          {isGuest && !isConnected && onSignIn && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignIn();
              }}
              className="w-full min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.guestConnectBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              onClose();
              await onLogout();
            }}
            className="w-full min-h-[42px] px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isGuest ? t.guestExitBtn : t.logout}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
