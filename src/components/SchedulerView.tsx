import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Trash2, UserCheck, XCircle } from 'lucide-react';
import type { Translations } from '../i18n/translations';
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
  ownPhoneNumber: string;
  t: Translations;
  onCreate: (input: { recipientPhone: string; message: string; scheduledForIso: string }) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_FILTERS: Array<'all' | ScheduledStatus> = ['all', 'pending', 'sent', 'failed', 'cancelled'];

const STATUS_TEXT_COLOR: Record<ScheduledStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  sent: 'text-emerald-700 dark:text-emerald-400',
  failed: 'text-red-700 dark:text-red-400',
  cancelled: 'text-slate-500 dark:text-slate-400',
};

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 5 * 60_000);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function getRecipientValidationError(raw: string, t: Translations): string {
  if (!raw) return '';
  if (/[,;\n\r\t]/.test(raw)) return t.errNoCommas;
  if (/\s/.test(raw)) return t.errNoSpaces;
  if ((raw.match(/\+/g) || []).length > 1 || (raw.includes('+') && !raw.startsWith('+'))) {
    return t.errSinglePlus;
  }
  if (/[^0-9+]/.test(raw)) return t.errDigitsOnly;
  return '';
}

export function SchedulerView({
  messages,
  isConnected,
  ownPhoneNumber,
  t,
  onCreate,
  onCancel,
  onDelete,
}: SchedulerViewProps) {
  const [phone, setPhone] = useState('');
  const [sendToSelf, setSendToSelf] = useState(false);
  const [message, setMessage] = useState('');
  const [scheduledLocal, setScheduledLocal] = useState(defaultDateTimeLocal);
  const [filter, setFilter] = useState<'all' | ScheduledStatus>('all');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canSendToSelf = isConnected && Boolean(ownPhoneNumber);

  useEffect(() => {
    if (sendToSelf && canSendToSelf) {
      setPhone(ownPhoneNumber.replace(/\s+/g, ''));
    } else if (sendToSelf && !canSendToSelf) {
      setSendToSelf(false);
    }
  }, [sendToSelf, canSendToSelf, ownPhoneNumber]);

  const inlineRecipientError = useMemo(
    () => (sendToSelf ? '' : getRecipientValidationError(phone, t)),
    [phone, sendToSelf, t],
  );

  const filtered = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => Date.parse(b.scheduledForIso) - Date.parse(a.scheduledForIso),
    );
    if (filter === 'all') return sorted;
    return sorted.filter((m) => m.status === filter);
  }, [messages, filter]);

  const filterLabels: Record<'all' | ScheduledStatus, string> = {
    all: t.filterAll,
    pending: t.filterPending,
    sent: t.filterSent,
    failed: t.filterFailed,
    cancelled: t.filterCancelled,
  };

  function handleToggleSelf() {
    setError('');
    if (!canSendToSelf) return;
    if (!sendToSelf) {
      setSendToSelf(true);
      setPhone(ownPhoneNumber.replace(/\s+/g, ''));
    } else {
      setSendToSelf(false);
      setPhone('');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const rawCandidate = sendToSelf ? ownPhoneNumber.replace(/\s+/g, '') : phone;
    const formatErr = getRecipientValidationError(rawCandidate, t);
    if (formatErr) {
      setError(formatErr);
      return;
    }

    const normalized = normalizePhoneForStorage(rawCandidate);
    if (!VALIDATION_PATTERNS.PHONE_E164.test(normalized)) {
      setError(t.errInvalidPhone);
      return;
    }

    const trimmedMsg = message.trim();
    if (!trimmedMsg || trimmedMsg.length > VALIDATION_LIMITS.MESSAGE_MAX) {
      setError(t.errMessageLength);
      return;
    }

    const parsedDate = new Date(scheduledLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError(t.errInvalidDate);
      return;
    }
    if (parsedDate.getTime() < Date.now() - 30_000) {
      setError(t.errFutureDate);
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        recipientPhone: normalized,
        message: trimmedMsg,
        scheduledForIso: parsedDate.toISOString(),
      });
      if (!sendToSelf) setPhone('');
      setMessage('');
      setScheduledLocal(defaultDateTimeLocal());
      setNotice(sendToSelf ? t.selfSaved : t.schedSaved);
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
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.schedHeading}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.schedSub}
            </p>
          </div>
          <button
            type="button"
            disabled={!canSendToSelf}
            onClick={handleToggleSelf}
            title={t.sendToMyselfHint}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              sendToSelf
                ? 'bg-emerald-700 dark:bg-emerald-600 border-emerald-700 dark:border-emerald-600 text-white'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{sendToSelf ? t.sendingToMyself : t.sendToMyself}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="sched-phone"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.recipientLabel}
              </label>
              <input
                id="sched-phone"
                type="tel"
                inputMode="tel"
                required
                readOnly={sendToSelf}
                value={phone}
                onChange={(e) => {
                  setSendToSelf(false);
                  setPhone(e.target.value);
                  if (error) setError('');
                }}
                placeholder="+919876543210"
                aria-invalid={Boolean(inlineRecipientError)}
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono rounded-lg border outline-none transition-colors ${
                  sendToSelf
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    : inlineRecipientError
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border-red-500'
                      : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 focus:border-emerald-600 dark:focus:border-emerald-500'
                }`}
              />
              {inlineRecipientError ? (
                <p className="text-xs text-red-600 dark:text-red-400 leading-snug">
                  {inlineRecipientError}
                </p>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {t.recipientHelper}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="sched-time"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.dateTimeLabel}
              </label>
              <input
                id="sched-time"
                type="datetime-local"
                required
                value={scheduledLocal}
                onChange={(e) => setScheduledLocal(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="sched-message"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {t.messageTextLabel}
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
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
              placeholder={sendToSelf ? t.selfPlaceholder : t.messagePlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.antiBanNote}</p>
            <button
              type="submit"
              disabled={submitting || Boolean(inlineRecipientError)}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting ? t.schedulingBtn : t.scheduleBtn}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5"
          >
            {error}
          </div>
        )}
        {notice && (
          <div className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5">
            {notice}
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.queueHeading}
          </h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
            {STATUS_FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {filterLabels[key]}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.emptySchedTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {filter === 'all' ? t.emptySchedAll : t.emptySchedFiltered}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5 sm:px-6">{t.colRecipient}</th>
                  <th className="py-3 px-4">{t.colMessage}</th>
                  <th className="py-3 px-4">{t.colDue}</th>
                  <th className="py-3 px-4">{t.colStatus}</th>
                  <th className="py-3 px-5 sm:px-6 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((item) => {
                  const isSelf =
                    ownPhoneNumber && item.recipientPhone === ownPhoneNumber.replace(/\s+/g, '');
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 sm:px-6 font-mono text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap tabular-nums">
                        {item.recipientPhone}
                        {isSelf && (
                          <span className="ml-1.5 font-sans text-xs text-emerald-700 dark:text-emerald-400">
                            · {t.youLabel}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <p className="text-slate-800 dark:text-slate-200 truncate">{item.message}</p>
                        {item.lastError && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 truncate">
                            {item.lastError}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {new Date(item.scheduledForIso).toLocaleString()}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${STATUS_TEXT_COLOR[item.status]}`}
                      >
                        {filterLabels[item.status]}
                      </td>
                      <td className="py-3.5 px-5 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {item.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleCancel(item.id)}
                              aria-label="Cancel scheduled message"
                              className="p-2 text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 rounded-md transition-colors cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDelete(item.id)}
                            aria-label="Delete scheduled message"
                            className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
