import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import {
  VALIDATION_LIMITS,
  type AutoReplyRuleRecord,
  type MatchType,
} from '../shared/validation';

interface AutoReplyViewProps {
  rules: AutoReplyRuleRecord[];
  onCreate: (input: { keyword: string; matchType: MatchType; replyMessage: string }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AutoReplyView({ rules, onCreate, onToggle, onDelete }: AutoReplyViewProps) {
  const [keyword, setKeyword] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('contains');
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const cleanKeyword = keyword.trim();
    const cleanReply = replyMessage.trim();
    if (!cleanKeyword || cleanKeyword.length > VALIDATION_LIMITS.KEYWORD_MAX) {
      setError(`Keyword must be between 1 and ${VALIDATION_LIMITS.KEYWORD_MAX} characters.`);
      return;
    }
    if (!cleanReply || cleanReply.length > VALIDATION_LIMITS.MESSAGE_MAX) {
      setError(`Reply must be between 1 and ${VALIDATION_LIMITS.MESSAGE_MAX} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({ keyword: cleanKeyword, matchType, replyMessage: cleanReply });
      setKeyword('');
      setReplyMessage('');
      setNotice('Auto-reply rule created and enabled.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save auto-reply rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(rule: AutoReplyRuleRecord) {
    setBusyId(rule.id);
    setError('');
    try {
      await onToggle(rule.id, !rule.enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update rule.');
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
      setError(err instanceof Error ? err.message : 'Unable to delete rule.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">Create keyword auto-reply</h2>
          <p className="text-sm text-slate-600">
            When an incoming message matches your keyword, RelayDesk waits 2–4 seconds showing “typing…” before replying.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-1.5">
              <label htmlFor="reply-keyword" className="block text-sm font-medium text-slate-700">
                Trigger keyword
              </label>
              <input
                id="reply-keyword"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.KEYWORD_MAX}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g. price, hours, booking"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <span className="block text-sm font-medium text-slate-700">Match type</span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg min-h-[44px]">
                <button
                  type="button"
                  onClick={() => setMatchType('contains')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    matchType === 'contains'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Contains
                </button>
                <button
                  type="button"
                  onClick={() => setMatchType('exact')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    matchType === 'exact'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Exact
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="reply-body" className="font-medium text-slate-700">
                Reply message
              </label>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {replyMessage.length} / {VALIDATION_LIMITS.MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id="reply-body"
              required
              rows={3}
              maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="Thanks for reaching out! Our hours are Mon–Fri, 9am–6pm."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none resize-y"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Add Auto-Reply Rule'}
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
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Saved auto-reply rules</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{rules.length} total</span>
        </div>

        {rules.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900">No auto-reply rules yet</p>
            <p className="text-sm text-slate-500">
              Add a keyword above to automatically respond to common questions.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 font-mono">
                      {rule.keyword}
                    </span>
                    <span className="text-xs text-slate-500">
                      · {rule.matchType === 'exact' ? 'Exact match' : 'Contains'} ·{' '}
                      <span className="tabular-nums font-mono">{rule.triggerCount}</span> sent
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {rule.replyMessage}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle auto-reply for ${rule.keyword}`}
                    disabled={busyId === rule.id}
                    onClick={() => handleToggle(rule)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                      rule.enabled ? 'bg-emerald-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-xs font-medium text-slate-600 w-7">
                    {rule.enabled ? 'ON' : 'OFF'}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === rule.id}
                    onClick={() => handleDelete(rule.id)}
                    aria-label={`Delete rule ${rule.keyword}`}
                    className="p-2 text-slate-500 hover:text-red-700 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
