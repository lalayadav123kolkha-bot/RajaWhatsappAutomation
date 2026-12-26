import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowRight, Clock, Forward, KeyRound, MessageSquare, Moon, Sun } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { ThemeMode } from '../hooks/useTheme';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function AuthScreen({ theme, onToggleTheme }: AuthScreenProps) {
  const [mode, setMode] = useState<'google' | 'email'>('google');
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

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
      <div className="lg:w-[52%] bg-[#0f172a] dark:bg-[#060a14] text-white px-6 py-10 sm:px-10 lg:px-16 lg:py-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold tracking-tight text-white">RelayDesk</span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="lg:hidden min-h-[38px] min-w-[38px] rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="my-10 lg:my-0 max-w-xl space-y-7">
          <div className="space-y-3.5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.12] text-balance text-white">
              Quiet, safe WhatsApp automation.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-[52ch]">
              Pair with an 8-digit code in seconds, schedule single reminders, auto-reply by keyword, and forward messages cleanly from any device.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>8-digit pairing code</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Link quickly without scanning QR codes.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Single-message scheduler</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Schedule reminders to yourself or one contact safely.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Keyword auto-reply</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Exact or contains matching with instant toggles.
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Forward className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Auto-forwarding</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Route incoming updates from a contact or group JID.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Private account workspace · Bulk messaging disabled
        </p>
      </div>

      {/* Right sign-in panel */}
      <div className="flex-1 flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-12">
        <div className="hidden lg:flex justify-end">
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
                    {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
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
        </div>

        <div className="hidden lg:block" />
      </div>
    </div>
  );
}
