import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { ArrowRight, KeyRound, Clock, MessageSquare, Forward } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export function AuthScreen() {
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
        setInfo('Account created. Check your inbox and verify your email to unlock dashboard writes.');
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Authentication failed.';
      if (raw.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not enabled yet. Enable it in Firebase Console → Authentication → Sign-in method, or continue with Google.',
        );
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
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900 flex flex-col lg:flex-row">
      {/* Left editorial overview column */}
      <div className="lg:w-[54%] bg-[#0f172a] text-white px-8 py-12 lg:px-16 lg:py-16 flex flex-col justify-between">
        <div>
          <span className="text-lg font-semibold tracking-tight text-white">RelayDesk</span>
        </div>

        <div className="my-12 lg:my-0 max-w-xl space-y-8">
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.12] text-balance text-white">
              Calm, anti-ban WhatsApp automation for every user.
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-[54ch]">
              Link your WhatsApp number in seconds using an 8-digit pairing code—no QR scanning required. Manage private schedules, keyword replies, and forwarding rules from one clean dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>8-digit pairing code</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Enter your number, copy the code, and disconnect with full session wipe anytime.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Single-message scheduler</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                One recipient per schedule, strictly capped at 5 messages/min with 2–4s typing delays.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Keyword auto-reply</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Exact or contains matching with instant ON/OFF toggles synced to Firestore.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Forward className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Rule-based forwarding</span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Route incoming updates from a phone or group JID directly to another destination.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Private per-account workspace · No bulk messaging · Human-paced sending
        </p>
      </div>

      {/* Right authentication panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in to your dashboard
            </h2>
            <p className="text-sm text-slate-600">
              Your WhatsApp session, schedules, and automation rules stay strictly isolated to your account.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg" role="tablist">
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
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            {mode === 'google' ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Use your Google account for instant verified access to Firestore storage and WhatsApp pairing.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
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
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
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
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {loading
                    ? 'Please wait...'
                    : isRegister
                      ? 'Create Account'
                      : 'Sign In with Email'}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister((prev) => !prev);
                      setError('');
                    }}
                    className="text-emerald-800 hover:underline font-medium cursor-pointer"
                  >
                    {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
                  </button>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
                  Note: Email/Password requires enabling the provider in Firebase Console under Authentication → Sign-in method. Google Sign-In works immediately.
                </p>
              </form>
            )}

            {error && (
              <div
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 leading-relaxed"
              >
                {error}
              </div>
            )}

            {info && (
              <div className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {info}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
