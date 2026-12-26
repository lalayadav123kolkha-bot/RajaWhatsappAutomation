import { useState, type FormEvent } from 'react';
import { Check, Copy, Loader2, LogOut, Send, ShieldCheck } from 'lucide-react';
import { api, type ActivityEvent } from '../lib/api';
import {
  formatPairingCode,
  normalizePhoneDigits,
  type SessionSnapshot,
} from '../shared/validation';

interface ConnectionViewProps {
  session: SessionSnapshot;
  recentEvents: ActivityEvent[];
  pendingCount: number;
  activeReplyCount: number;
  activeForwardCount: number;
  onSessionRefresh: () => Promise<void>;
  onPersistSessionState: (next: SessionSnapshot) => Promise<void>;
}

const STATUS_LABEL: Record<SessionSnapshot['status'], string> = {
  disconnected: 'Disconnected',
  connecting: 'Connecting...',
  connected: 'Connected',
};

const STATUS_COLOR: Record<SessionSnapshot['status'], string> = {
  disconnected: 'text-slate-700',
  connecting: 'text-amber-700',
  connected: 'text-emerald-700',
};

const DOT_COLOR: Record<SessionSnapshot['status'], string> = {
  disconnected: 'bg-slate-400',
  connecting: 'bg-amber-500',
  connected: 'bg-emerald-600',
};

export function ConnectionView({
  session,
  recentEvents,
  pendingCount,
  activeReplyCount,
  activeForwardCount,
  onSessionRefresh,
  onPersistSessionState,
}: ConnectionViewProps) {
  const [phoneInput, setPhoneInput] = useState(session.phoneNumber || '');
  const [pairing, setPairing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Quick single-recipient verification message form
  const [testPhone, setTestPhone] = useState('');
  const [testText, setTestText] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  async function handleGenerateCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    const digits = normalizePhoneDigits(phoneInput);
    if (digits.length < 7 || digits.length > 15) {
      setError('Enter your WhatsApp phone number including country code (7 to 15 digits).');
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
        result.status === 'connected'
          ? 'Your WhatsApp session is already connected.'
          : '8-digit pairing code generated. Enter it inside WhatsApp → Linked Devices.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate pairing code.');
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
      setError('Copy failed. Highlight the code and copy manually.');
    }
  }

  async function handleDisconnect() {
    setError('');
    setNotice('');
    setDisconnecting(true);
    try {
      const { session: next } = await api.disconnectSession();
      await onPersistSessionState(next);
      await onSessionRefresh();
      setConfirmDisconnect(false);
      setNotice('Disconnected and deleted your WhatsApp session data from the server.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect session.');
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleSendTest(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    const digits = normalizePhoneDigits(testPhone);
    if (digits.length < 7 || digits.length > 15) {
      setError('Enter a single valid recipient phone number with country code.');
      return;
    }
    if (!testText.trim()) {
      setError('Enter a message to send.');
      return;
    }
    setSendingTest(true);
    try {
      await api.sendTestMessage(`+${digits}`, testText.trim());
      setTestText('');
      await onSessionRefresh();
      setNotice('Test message sent with human-like typing delay.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send test message.');
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Compact overview metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-white p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">WhatsApp status</div>
          <div className={`flex items-center gap-2 text-lg font-semibold ${STATUS_COLOR[session.status]}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLOR[session.status]}`} aria-hidden="true" />
            <span>{STATUS_LABEL[session.status]}</span>
          </div>
        </div>
        <div className="bg-white p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Rate window</div>
          <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {session.messagesThisMinute} / {session.rateLimitPerMinute}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">per min</span>
          </div>
        </div>
        <div className="bg-white p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Pending schedules</div>
          <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Active rules</div>
          <div className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {activeReplyCount + activeForwardCount}
            <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
              {activeReplyCount} reply · {activeForwardCount} fwd
            </span>
          </div>
        </div>
      </div>

      {/* Main pairing card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">
              Link WhatsApp via 8-digit pairing code
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              No QR camera scan required. Enter the WhatsApp number you want to automate, including country code.
            </p>
          </div>

          <form onSubmit={handleGenerateCode} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="pair-phone" className="block text-sm font-medium text-slate-700">
                WhatsApp phone number
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="pair-phone"
                  type="tel"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+1 555 123 4567"
                  className="flex-1 min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
                />
                <button
                  type="submit"
                  disabled={pairing}
                  className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {pairing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{pairing ? 'Generating...' : 'Get Pairing Code'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Include your country code without spaces or extra symbols, e.g. +919876543210 or +15551234567.
              </p>
            </div>
          </form>

          {session.pairingCode && session.status !== 'connected' && (
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-5">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-slate-500">Your 8-digit pairing code</div>
                  <div className="text-3xl font-mono font-semibold tracking-[0.14em] text-slate-900 tabular-nums">
                    {session.pairingCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="min-h-[44px] px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>

              <ol className="text-sm text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
                <li>Open WhatsApp on your phone and go to Settings → Linked Devices.</li>
                <li>Tap Link a Device, then select “Link with phone number instead”.</li>
                <li>Enter the 8-digit code within ~60 seconds. If your phone shows “Couldn’t connect”, generate a fresh code instead of reusing an old one.</li>
              </ol>
            </div>
          )}

          {!session.pairingCode && session.status === 'connecting' && (
            <div className="pt-4 border-t border-slate-200 flex items-center gap-2.5 text-sm text-amber-800">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Finalizing WhatsApp link—please keep this page open for a few seconds.</span>
            </div>
          )}

          {session.status === 'connected' && (
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-slate-900">
                    Linked to {session.phoneNumber || 'your WhatsApp device'}
                  </div>
                  <p className="text-xs text-slate-600">
                    {session.lastConnectedAtIso
                      ? `Connected at ${new Date(session.lastConnectedAtIso).toLocaleString()}`
                      : 'Active session ready for scheduled messages, auto-replies, and forwarding.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSendTest} className="pt-3 border-t border-slate-100 space-y-3">
                <div className="text-sm font-medium text-slate-900">Send a single test message</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="Recipient phone (+1555...)"
                    className="min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
                  />
                  <input
                    type="text"
                    value={testText}
                    onChange={(e) => setTestText(e.target.value)}
                    placeholder="Hello from RelayDesk"
                    maxLength={1500}
                    className="min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sendingTest}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingTest ? 'Typing & sending...' : 'Send Test'}</span>
                </button>
              </form>
            </div>
          )}

          {session.lastError && !error && (
            <div className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
              {session.lastError}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 leading-relaxed"
            >
              {error}
            </div>
          )}

          {notice && (
            <div className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
              {notice}
            </div>
          )}

          {/* Disconnect & Delete Session control */}
          <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-medium text-slate-900">Privacy &amp; session control</div>
              <p className="text-xs text-slate-500">
                Log out immediately and wipe your local WhatsApp auth keys from this server.
              </p>
            </div>
            {confirmDisconnect ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(false)}
                  disabled={disconnecting}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={disconnecting}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  {disconnecting ? 'Deleting...' : 'Confirm Wipe'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDisconnect(true)}
                className="min-h-[40px] px-4 py-2 text-sm font-medium text-red-700 bg-white hover:bg-red-50 border border-red-200 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Disconnect &amp; Delete Session</span>
              </button>
            )}
          </div>
        </section>

        {/* Recent activity & anti-ban rules summary */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Built-in anti-ban safeguards</h3>
            <ul className="space-y-3 text-sm text-slate-600 leading-relaxed">
              <li className="pb-3 border-b border-slate-100">
                <span className="font-medium text-slate-900 block">Single-recipient only</span>
                No CSV imports, broadcast lists, or multi-contact selection allowed anywhere.
              </li>
              <li className="pb-3 border-b border-slate-100">
                <span className="font-medium text-slate-900 block">
                  {session.rateLimitPerMinute} messages/minute cap
                </span>
                Enforced server-side per user across schedules, auto-replies, and forwards.
              </li>
              <li>
                <span className="font-medium text-slate-900 block">Human typing simulation</span>
                Triggers composing presence with a random 2–4 second pause before sending.
              </li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Recent activity</h3>
            {recentEvents.length === 0 ? (
              <p className="text-sm text-slate-500">
                No automation events recorded yet. Generate a pairing code to get started.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentEvents.slice(0, 6).map((evt) => (
                  <div key={evt.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5">
                    <p className="text-sm text-slate-800 leading-snug">{evt.summary}</p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      {new Date(evt.timestampIso).toLocaleTimeString()} · {evt.kind.replace('_', ' ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
