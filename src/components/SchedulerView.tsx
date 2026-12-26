import { useMemo, useState, type FormEvent } from 'react';
import { Trash2, XCircle } from 'lucide-react';
import {
  normalizePhoneForStorage,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type ScheduledMessageRecord,
  type ScheduledStatus,
} from '../shared/validation';

interface SchedulerViewProps {
  messages: ScheduledMessageRecord[];
  isConnected: boolean;
  onCreate: (input: { recipientPhone: string; message: string; scheduledForIso: string }) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_FILTERS: Array<'all' | ScheduledStatus> = ['all', 'pending', 'sent', 'failed', 'cancelled'];

const STATUS_TEXT_COLOR: Record<ScheduledStatus, string> = {
  pending: 'text-amber-700',
  sent: 'text-emerald-700',
  failed: 'text-red-700',
  cancelled: 'text-slate-500',
};

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 5 * 60_000);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function SchedulerView({
  messages,
  isConnected,
  onCreate,
  onCancel,
  onDelete,
}: SchedulerViewProps) {
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledLocal, setScheduledLocal] = useState(defaultDateTimeLocal);
  const [filter, setFilter] = useState<'all' | ScheduledStatus>('all');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => Date.parse(b.scheduledForIso) - Date.parse(a.scheduledForIso),
    );
    if (filter === 'all') return sorted;
    return sorted.filter((m) => m.status === filter);
  }, [messages, filter]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const normalized = normalizePhoneForStorage(phone);
    if (!VALIDATION_PATTERNS.PHONE_E164.test(normalized)) {
      setError('Enter one valid recipient phone number with country code (e.g. +15551234567).');
      return;
    }

    const trimmedMsg = message.trim();
    if (!trimmedMsg || trimmedMsg.length > VALIDATION_LIMITS.MESSAGE_MAX) {
      setError(`Message must be between 1 and ${VALIDATION_LIMITS.MESSAGE_MAX} characters.`);
      return;
    }

    const parsedDate = new Date(scheduledLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Select a valid date and time.');
      return;
    }
    if (parsedDate.getTime() < Date.now() - 30_000) {
      setError('Choose a scheduled time in the future.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        recipientPhone: normalized,
        message: trimmedMsg,
        scheduledForIso: parsedDate.toISOString(),
      });
      setPhone('');
      setMessage('');
      setScheduledLocal(defaultDateTimeLocal());
      setNotice('Scheduled message saved to Firestore.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save scheduled message.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    setError('');
    try {
      await onCancel(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel message.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError('');
    try {
      await onDelete(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete message.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">Schedule a single message</h2>
          <p className="text-sm text-slate-600">
            One recipient per task. No bulk CSV uploads or broadcast lists are permitted.
            {!isConnected && ' Connect WhatsApp first so due messages can deliver automatically.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="sched-phone" className="block text-sm font-medium text-slate-700">
                Recipient phone number
              </label>
              <input
                id="sched-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+15551234567"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="sched-time" className="block text-sm font-medium text-slate-700">
                Date &amp; time
              </label>
              <input
                id="sched-time"
                type="datetime-local"
                required
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sched-message" className="font-medium text-slate-700">
                Message text
              </label>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {message.length} / {VALIDATION_LIMITS.MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id="sched-message"
              required
              rows={3}
              maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your scheduled reminder or follow-up message..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none resize-y"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">
              Anti-ban pace · Max 5 automated messages/min · 2–4s typing indicator before send
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting ? 'Scheduling...' : 'Schedule Message'}
            </button>
          </div>
        </form>

        {error && (
          <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}
        {notice && (
          <div className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
            {notice}
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">Scheduled queue</h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {STATUS_FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize cursor-pointer ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900">No scheduled messages</p>
            <p className="text-sm text-slate-500">
              {filter === 'all'
                ? 'Schedule a single reminder above and it will appear here.'
                : `No messages currently marked as ${filter}.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Recipient</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-xs text-slate-900 whitespace-nowrap tabular-nums">
                      {item.recipientPhone}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-slate-800 truncate">{item.message}</p>
                      {item.lastError && (
                        <p className="text-xs text-red-700 mt-0.5 truncate">{item.lastError}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {new Date(item.scheduledForIso).toLocaleString()}
                    </td>
                    <td className={`py-3.5 px-4 text-xs font-semibold capitalize whitespace-nowrap ${STATUS_TEXT_COLOR[item.status]}`}>
                      {item.status}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {item.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleCancel(item.id)}
                            aria-label="Cancel scheduled message"
                            className="p-2 text-slate-500 hover:text-amber-700 rounded-md transition-colors cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item.id)}
                          aria-label="Delete scheduled message"
                          className="p-2 text-slate-500 hover:text-red-700 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
