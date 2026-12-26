import { useState, type FormEvent } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import {
  normalizeJid,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AutoForwardRuleRecord,
} from '../shared/validation';

interface AutoForwardViewProps {
  rules: AutoForwardRuleRecord[];
  onCreate: (input: {
    sourceJid: string;
    sourceLabel: string;
    targetJid: string;
    targetLabel: string;
  }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AutoForwardView({ rules, onCreate, onToggle, onDelete }: AutoForwardViewProps) {
  const [sourceInput, setSourceInput] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const sourceJid = normalizeJid(sourceInput);
    const targetJid = normalizeJid(targetInput);

    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(sourceJid)) {
      setError('Enter a valid Source phone number or Group JID (ending in @s.whatsapp.net or @g.us).');
      return;
    }
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(targetJid)) {
      setError('Enter a valid Target phone number or Group JID (ending in @s.whatsapp.net or @g.us).');
      return;
    }
    if (sourceJid === targetJid) {
      setError('Source and Target must be different to prevent forwarding loops.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        sourceJid,
        sourceLabel: sourceLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
        targetJid,
        targetLabel: targetLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
      });
      setSourceInput('');
      setSourceLabel('');
      setTargetInput('');
      setTargetLabel('');
      setNotice('Auto-forward rule saved and active.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save auto-forward rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(rule: AutoForwardRuleRecord) {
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
          <h2 className="text-lg font-semibold text-slate-900">Create auto-forward rule</h2>
          <p className="text-sm text-slate-600">
            Enter plain phone numbers with country code (auto-converted to <span className="font-mono text-xs">@s.whatsapp.net</span>) or full Group JIDs ending in <span className="font-mono text-xs">@g.us</span>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fwd-source" className="block text-sm font-medium text-slate-700">
                Source number or Group JID
              </label>
              <input
                id="fwd-source"
                type="text"
                required
                value={sourceInput}
                onChange={(e) => setSourceInput(e.target.value)}
                placeholder="15551234567 or 1203630...@g.us"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fwd-source-label" className="block text-sm font-medium text-slate-700">
                Source label (optional)
              </label>
              <input
                id="fwd-source-label"
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g. Support Inbox"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fwd-target" className="block text-sm font-medium text-slate-700">
                Target number or Group JID
              </label>
              <input
                id="fwd-target"
                type="text"
                required
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="15559876543 or 1203630...@g.us"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fwd-target-label" className="block text-sm font-medium text-slate-700">
                Target label (optional)
              </label>
              <input
                id="fwd-target-label"
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={targetLabel}
                onChange={(e) => setTargetLabel(e.target.value)}
                placeholder="e.g. Team Ops Group"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-emerald-700 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Add Forwarding Rule'}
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
          <h3 className="text-base font-semibold text-slate-900">Active forwarding routes</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">{rules.length} total</span>
        </div>

        {rules.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900">No auto-forward rules yet</p>
            <p className="text-sm text-slate-500">
              Route incoming updates from any contact or group to a single target chat.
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
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-900">
                    <span className="font-semibold">
                      {rule.sourceLabel || rule.sourceJid.split('@')[0]}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold">
                      {rule.targetLabel || rule.targetJid.split('@')[0]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono break-all">
                    {rule.sourceJid} → {rule.targetJid} ·{' '}
                    <span className="tabular-nums">{rule.forwardCount}</span> forwarded
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle forwarding from ${rule.sourceJid}`}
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
                    aria-label={`Delete forwarding rule ${rule.sourceJid}`}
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
