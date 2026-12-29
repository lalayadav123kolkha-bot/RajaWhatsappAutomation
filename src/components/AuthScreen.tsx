import { useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Forward,
  HelpCircle,
  KeyRound,
  MailCheck,
  MessageSquare,
  Moon,
  ShieldAlert,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { ThemeMode } from '../hooks/useTheme';
import type { Language, Translations } from '../i18n/translations';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  lang: Language;
  onToggleLanguage: () => void;
  t: Translations;
  initialMode?: 'google' | 'email';
  onContinueAsGuest: () => void;
}

export function AuthScreen({
  theme,
  onToggleTheme,
  lang,
  onToggleLanguage,
  t,
  initialMode = 'google',
  onContinueAsGuest,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'google' | 'email'>(initialMode);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (!helpOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHelpOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [helpOpen]);

  async function handleGoogleSignIn() {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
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

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setInfo('Account created. Check your inbox and verify your email to save automation rules.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      if (raw.includes('operation-not-allowed')) {
        setError('Email/Password sign-in is currently unavailable. Please continue with Google.');
      } else if (raw.includes('invalid-credential') || raw.includes('wrong-password')) {
        setError('Incorrect email or password.');
      } else if (raw.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else {
        setError(raw);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Editorial overview side */}
      <section
        id="features"
        aria-label="RelayDesk WhatsApp automation features"
        className="lg:w-[52%] bg-[#0f172a] dark:bg-[#060a14] text-white px-6 py-10 sm:px-10 lg:px-16 lg:py-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80"
      >
        <header className="flex items-center justify-between gap-3">
          <a
            href="/"
            className="text-lg font-semibold tracking-tight text-white hover:text-emerald-300 transition-colors"
          >
            RelayDesk
          </a>
          <nav aria-label="Quick links" className="hidden sm:flex items-center gap-4 text-xs font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#sign-in" className="hover:text-emerald-300 transition-colors">
              Sign in
            </a>
          </nav>
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={t.language}
              title={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
              className="min-h-[38px] px-3 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              {t.langToggleShort}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <div className="my-10 lg:my-0 max-w-xl space-y-7">
          <div className="space-y-3.5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.12] text-balance text-white">
              Quiet, safe WhatsApp automation.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-[54ch]">
              Connect with an 8-digit pairing code, schedule messages for contacts and groups, set up Contains, Exact, or All-Message auto-replies with optional Gemini AI, and auto-forward updates to up to 5 chats from any device.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-slate-800">
            <article className="space-y-1">
              <h3 className="flex items-center gap-2 text-sm font-medium text-white">
                <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>8-digit pairing code</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Link WhatsApp quickly using a phone number code—no QR scan needed.
              </p>
            </article>
            <article className="space-y-1">
              <h3 className="flex items-center gap-2 text-sm font-medium text-white">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Contact &amp; group scheduler</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Schedule reminders to one phone number or any WhatsApp group safely.
              </p>
            </article>
            <article className="space-y-1">
              <h3 className="flex items-center gap-2 text-sm font-medium text-white">
                <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Auto-reply &amp; AI fallback</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Match Contains, Exact, or All Messages—plus emoji reactions and Gemini AI.
              </p>
            </article>
            <article className="space-y-1">
              <h3 className="flex items-center gap-2 text-sm font-medium text-white">
                <Forward className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Multi-target auto-forwarding</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Route incoming chats or group messages to up to 5 target contacts or groups.
              </p>
            </article>
          </div>
        </div>

        <footer className="text-xs text-slate-400">
          Private account workspace · Anti-ban rate limits · Bulk messaging disabled
        </footer>
      </section>

      {/* Right sign-in panel */}
      <main
        id="sign-in"
        className="flex-1 flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-12"
      >
        <div className="hidden lg:flex justify-end gap-2">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.language}
            title={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
            className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            {t.langToggleShort}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-auto space-y-6 py-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Sign in
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Access your private WhatsApp automation workspace.
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'google'}
              onClick={() => {
                setMode('google');
                setError('');
                setInfo('');
              }}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'google'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Google Sign-In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'email'}
              onClick={() => {
                setMode('email');
                setError('');
                setInfo('');
              }}
              className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'email'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            {mode === 'google' ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Continue with Google for instant verified access to your dashboard.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isRegister ? 'Sign Up' : 'Sign In'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.emailHelpBtn}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {loading
                    ? 'Please wait...'
                    : isRegister
                      ? 'Create Account'
                      : 'Sign In with Email'}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister((prev) => !prev);
                      setError('');
                    }}
                    className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
                  >
                    {isRegister ? t.authHaveAccount : t.authNeedAccount}
                  </button>
                </div>
              </form>
            )}

            {error && (
              <div
                role="alert"
                className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5 leading-relaxed"
              >
                {error}
              </div>
            )}

            {info && (
              <div className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {info}
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-xs text-slate-400 dark:text-slate-500 bg-[#f6f7f9] dark:bg-[#0b1120] shrink-0">
                or
              </span>
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="w-full min-h-[44px] px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.guestStartBtn}</span>
              <ArrowRight className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            </button>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.guestStartHint}
            </p>
          </div>
        </div>

        <div className="hidden lg:block" />
      </main>

      {/* Email/Password Login Help Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-login-help-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <h3
                  id="email-login-help-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {t.emailHelpTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.emailHelpSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label={t.closeMenu}
                className="min-h-[34px] min-w-[34px] rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/70 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </span>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">1. </span>
                  {t.emailHelpPoint1}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </span>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">2. </span>
                  {t.emailHelpPoint2}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <MailCheck className="w-4 h-4" />
                </span>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">3. </span>
                  {t.emailHelpPoint3}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <p>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">4. </span>
                  {t.emailHelpPoint4}
                </p>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  setMode('google');
                  setError('');
                  setInfo('');
                }}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
              >
                {t.emailHelpSwitchGoogle}
              </button>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="min-h-[40px] px-5 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
