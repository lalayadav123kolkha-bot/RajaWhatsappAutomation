import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Clock,
  Forward,
  LogOut,
  MessageSquare,
  Server,
  Smartphone,
} from 'lucide-react';
import {
  auth,
  db,
  formatReadableFirestoreError,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { api, type ActivityEvent } from './lib/api';
import { AuthScreen } from './components/AuthScreen';
import { ConnectionView } from './components/ConnectionView';
import { SchedulerView } from './components/SchedulerView';
import { AutoReplyView } from './components/AutoReplyView';
import { AutoForwardView } from './components/AutoForwardView';
import { DeployGuideView } from './components/DeployGuideView';
import {
  VALIDATION_LIMITS,
  type AutoForwardRuleRecord,
  type AutoReplyRuleRecord,
  type MatchType,
  type ScheduledMessageRecord,
  type SessionSnapshot,
} from './shared/validation';

type TabKey = 'connection' | 'scheduler' | 'replies' | 'forwarding' | 'deploy';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof Smartphone }> = [
  { key: 'connection', label: 'Connection', icon: Smartphone },
  { key: 'scheduler', label: 'Scheduler', icon: Clock },
  { key: 'replies', label: 'Auto-Reply', icon: MessageSquare },
  { key: 'forwarding', label: 'Forwarding', icon: Forward },
  { key: 'deploy', label: 'Render Setup', icon: Server },
];

const INITIAL_SESSION: SessionSnapshot = {
  status: 'disconnected',
  phoneNumber: '',
  pairingCode: '',
  messagesThisMinute: 0,
  rateLimitPerMinute: VALIDATION_LIMITS.RATE_LIMIT_PER_MINUTE,
  lastConnectedAtIso: '',
  lastError: '',
};

const TAB_TITLES: Record<TabKey, string> = {
  connection: 'WhatsApp Connection',
  scheduler: 'Single-Message Scheduler',
  replies: 'Keyword Auto-Reply',
  forwarding: 'Auto-Forwarding',
  deploy: 'Render & Firebase Setup',
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('connection');

  const [session, setSession] = useState<SessionSnapshot>(INITIAL_SESSION);
  const [recentEvents, setRecentEvents] = useState<ActivityEvent[]>([]);
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessageRecord[]>([]);
  const [autoReplies, setAutoReplies] = useState<AutoReplyRuleRecord[]>([]);
  const [autoForwards, setAutoForwards] = useState<AutoForwardRuleRecord[]>([]);
  const [dataError, setDataError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);

  const isPollingRef = useRef(false);
  const uid = user?.uid ?? '';
  const emailVerified = Boolean(user?.emailVerified);

  // Track Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setSession(INITIAL_SESSION);
        setRecentEvents([]);
        setScheduledMessages([]);
        setAutoReplies([]);
        setAutoForwards([]);
        setDataError('');
      }
    });
    return unsubscribe;
  }, []);

  // Ensure owner profile document exists (required by parent exists() gate in firestore.rules)
  useEffect(() => {
    if (!authReady || !user || !emailVerified) return;
    const profileRef = doc(db, 'users', user.uid);
    void (async () => {
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const email = (user.email || 'user@example.com').slice(0, VALIDATION_LIMITS.EMAIL_MAX);
          const displayName = (user.displayName || email.split('@')[0] || 'RelayDesk User').slice(
            0,
            VALIDATION_LIMITS.DISPLAY_NAME_MAX,
          );
          await setDoc(profileRef, {
            uid: user.uid,
            email,
            displayName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        setDataError(formatReadableFirestoreError(err));
      }
    })();
  }, [authReady, user, emailVerified]);

  // Real-time Firestore listeners (strictly scoped by ownerId and bounded with limit)
  useEffect(() => {
    if (!authReady || !uid) return;

    const schedPath = `users/${uid}/scheduledMessages`;
    const schedQuery = query(
      collection(db, schedPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubSched = onSnapshot(
      schedQuery,
      (snap) => {
        const items: ScheduledMessageRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            recipientPhone: String(raw.recipientPhone || ''),
            message: String(raw.message || ''),
            scheduledForIso: String(raw.scheduledForIso || ''),
            status: (raw.status || 'pending') as ScheduledMessageRecord['status'],
            lastError: typeof raw.lastError === 'string' ? raw.lastError : undefined,
            sentAtIso: typeof raw.sentAtIso === 'string' ? raw.sentAtIso : undefined,
          };
        });
        setScheduledMessages(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err));
        handleFirestoreError(err, OperationType.LIST, schedPath);
      },
    );

    const replyPath = `users/${uid}/autoReplies`;
    const replyQuery = query(
      collection(db, replyPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubReplies = onSnapshot(
      replyQuery,
      (snap) => {
        const items: AutoReplyRuleRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            keyword: String(raw.keyword || ''),
            matchType: (raw.matchType || 'contains') as MatchType,
            replyMessage: String(raw.replyMessage || ''),
            enabled: Boolean(raw.enabled),
            triggerCount: typeof raw.triggerCount === 'number' ? raw.triggerCount : 0,
          };
        });
        setAutoReplies(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err));
        handleFirestoreError(err, OperationType.LIST, replyPath);
      },
    );

    const fwdPath = `users/${uid}/autoForwards`;
    const fwdQuery = query(
      collection(db, fwdPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubForwards = onSnapshot(
      fwdQuery,
      (snap) => {
        const items: AutoForwardRuleRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            sourceJid: String(raw.sourceJid || ''),
            sourceLabel: String(raw.sourceLabel || ''),
            targetJid: String(raw.targetJid || ''),
            targetLabel: String(raw.targetLabel || ''),
            enabled: Boolean(raw.enabled),
            forwardCount: typeof raw.forwardCount === 'number' ? raw.forwardCount : 0,
          };
        });
        setAutoForwards(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err));
        handleFirestoreError(err, OperationType.LIST, fwdPath);
      },
    );

    return () => {
      unsubSched();
      unsubReplies();
      unsubForwards();
    };
  }, [authReady, uid]);

  // Keep live Baileys engine in sync with Firestore rules & pending single-recipient jobs
  useEffect(() => {
    if (!authReady || !uid) return;
    const timer = setTimeout(() => {
      void api
        .syncAutomation({
          scheduledMessages,
          autoReplies,
          autoForwards,
        })
        .catch(() => {
          // Transient network hiccup; retried on next change
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [authReady, uid, scheduledMessages, autoReplies, autoForwards]);

  // Persist non-secret WhatsApp connection metadata into Firestore
  const persistSessionState = useCallback(
    async (next: SessionSnapshot) => {
      if (!uid || !emailVerified) return;
      const sessionPath = `users/${uid}/whatsappSession/state`;
      const ref = doc(db, 'users', uid, 'whatsappSession', 'state');
      try {
        await setDoc(ref, {
          ownerId: uid,
          status: next.status,
          phoneNumber: next.phoneNumber.slice(0, 20),
          pairingCode: next.pairingCode.slice(0, 16),
          messagesThisMinute: Math.min(50, Math.max(0, next.messagesThisMinute)),
          lastConnectedAtIso: next.lastConnectedAtIso.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        // Non-blocking metadata mirror
        handleFirestoreError(err, OperationType.WRITE, sessionPath);
      }
    },
    [uid, emailVerified],
  );

  // Poll backend for live pairing status, activity log, and Firestore outcome deltas
  const refreshSession = useCallback(async () => {
    if (!uid || isPollingRef.current) return;
    isPollingRef.current = true;
    try {
      const payload = await api.getStatus();
      setSession(payload.session);
      setRecentEvents(payload.recentEvents);

      if (emailVerified) {
        const ackOutcomeIds: string[] = [];
        for (const outcome of payload.schedulerOutcomes) {
          const msgRef = doc(db, 'users', uid, 'scheduledMessages', outcome.id);
          try {
            const updateBody: Record<string, unknown> = {
              status: outcome.status,
              updatedAt: serverTimestamp(),
            };
            if (outcome.lastError) {
              updateBody.lastError = outcome.lastError.slice(0, VALIDATION_LIMITS.ERROR_MAX);
            }
            if (outcome.sentAtIso) {
              updateBody.sentAtIso = outcome.sentAtIso.slice(0, VALIDATION_LIMITS.ISO_MAX);
            }
            await updateDoc(msgRef, updateBody);
            ackOutcomeIds.push(outcome.id);
          } catch {
            // Already updated or removed
            ackOutcomeIds.push(outcome.id);
          }
        }

        const ackReplyIds: string[] = [];
        for (const delta of payload.replyDeltas) {
          if (delta.count <= 0) continue;
          const ruleRef = doc(db, 'users', uid, 'autoReplies', delta.id);
          try {
            await updateDoc(ruleRef, {
              triggerCount: increment(delta.count),
              updatedAt: serverTimestamp(),
            });
            ackReplyIds.push(delta.id);
          } catch {
            ackReplyIds.push(delta.id);
          }
        }

        const ackForwardIds: string[] = [];
        for (const delta of payload.forwardDeltas) {
          if (delta.count <= 0) continue;
          const fwdRef = doc(db, 'users', uid, 'autoForwards', delta.id);
          try {
            await updateDoc(fwdRef, {
              forwardCount: increment(delta.count),
              updatedAt: serverTimestamp(),
            });
            ackForwardIds.push(delta.id);
          } catch {
            ackForwardIds.push(delta.id);
          }
        }

        if (ackOutcomeIds.length || ackReplyIds.length || ackForwardIds.length) {
          await api.acknowledgeSync({
            outcomeIds: ackOutcomeIds,
            replyIds: ackReplyIds,
            forwardIds: ackForwardIds,
          });
        }
      }
    } catch {
      // Transient backend poll error ignored
    } finally {
      isPollingRef.current = false;
    }
  }, [uid, emailVerified]);

  useEffect(() => {
    if (!authReady || !uid) return;
    void refreshSession();
    const interval = setInterval(() => {
      void refreshSession();
    }, 4000);
    return () => clearInterval(interval);
  }, [authReady, uid, refreshSession]);

  // Firestore CRUD handlers
  async function handleCreateScheduled(input: {
    recipientPhone: string;
    message: string;
    scheduledForIso: string;
  }) {
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages`;
    try {
      await addDoc(collection(db, path), {
        ownerId: uid,
        recipientPhone: input.recipientPhone,
        message: input.message,
        scheduledForIso: input.scheduledForIso,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleCancelScheduled(id: string) {
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'scheduledMessages', id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteScheduled(id: string) {
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'scheduledMessages', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleCreateAutoReply(input: {
    keyword: string;
    matchType: MatchType;
    replyMessage: string;
  }) {
    if (!uid) return;
    const path = `users/${uid}/autoReplies`;
    try {
      await addDoc(collection(db, path), {
        ownerId: uid,
        keyword: input.keyword,
        matchType: input.matchType,
        replyMessage: input.replyMessage,
        enabled: true,
        triggerCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleToggleAutoReply(id: string, enabled: boolean) {
    if (!uid) return;
    const path = `users/${uid}/autoReplies/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'autoReplies', id), {
        enabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteAutoReply(id: string) {
    if (!uid) return;
    const path = `users/${uid}/autoReplies/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'autoReplies', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleCreateAutoForward(input: {
    sourceJid: string;
    sourceLabel: string;
    targetJid: string;
    targetLabel: string;
  }) {
    if (!uid) return;
    const path = `users/${uid}/autoForwards`;
    try {
      await addDoc(collection(db, path), {
        ownerId: uid,
        sourceJid: input.sourceJid,
        sourceLabel: input.sourceLabel,
        targetJid: input.targetJid,
        targetLabel: input.targetLabel,
        enabled: true,
        forwardCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleToggleAutoForward(id: string, enabled: boolean) {
    if (!uid) return;
    const path = `users/${uid}/autoForwards/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'autoForwards', id), {
        enabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteAutoForward(id: string) {
    if (!uid) return;
    const path = `users/${uid}/autoForwards/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'autoForwards', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleResendVerification() {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setVerificationSent(true);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center">
        <div className="text-sm text-slate-500">Loading workspace...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const pendingCount = scheduledMessages.filter((m) => m.status === 'pending').length;
  const activeReplyCount = autoReplies.filter((r) => r.enabled).length;
  const activeForwardCount = autoForwards.filter((f) => f.enabled).length;

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            RelayDesk
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full min-h-[42px] px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-3 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-medium text-slate-900 truncate">
              {user.displayName || 'Account'}
            </div>
            <div className="text-xs text-slate-500 truncate">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              RelayDesk
            </span>
            <span className="hidden lg:inline text-sm text-slate-500 whitespace-nowrap">
              Workspace /
            </span>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-slate-600 whitespace-nowrap">
              {session.status === 'connected'
                ? `Connected · ${session.phoneNumber}`
                : session.status === 'connecting'
                  ? 'Connecting...'
                  : 'Disconnected'}
            </span>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="lg:hidden min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-5xl w-full mx-auto space-y-6">
          {/* Mobile segmented tab navigation (non-sticky to stay within 15% mobile chrome cap) */}
          <nav
            className="lg:hidden flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {!emailVerified && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-amber-900 leading-relaxed">
                Please verify your email address to save scheduled messages and automation rules.
                {verificationSent && ' Verification link sent—check your inbox.'}
              </p>
              <button
                type="button"
                onClick={handleResendVerification}
                className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Resend Verification Email
              </button>
            </div>
          )}

          {dataError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3"
            >
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => setDataError('')}
                className="text-xs font-medium underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'connection' && (
            <ConnectionView
              session={session}
              recentEvents={recentEvents}
              pendingCount={pendingCount}
              activeReplyCount={activeReplyCount}
              activeForwardCount={activeForwardCount}
              onSessionRefresh={refreshSession}
              onPersistSessionState={persistSessionState}
            />
          )}

          {activeTab === 'scheduler' && (
            <SchedulerView
              messages={scheduledMessages}
              isConnected={session.status === 'connected'}
              onCreate={handleCreateScheduled}
              onCancel={handleCancelScheduled}
              onDelete={handleDeleteScheduled}
            />
          )}

          {activeTab === 'replies' && (
            <AutoReplyView
              rules={autoReplies}
              onCreate={handleCreateAutoReply}
              onToggle={handleToggleAutoReply}
              onDelete={handleDeleteAutoReply}
            />
          )}

          {activeTab === 'forwarding' && (
            <AutoForwardView
              rules={autoForwards}
              onCreate={handleCreateAutoForward}
              onToggle={handleToggleAutoForward}
              onDelete={handleDeleteAutoForward}
            />
          )}

          {activeTab === 'deploy' && <DeployGuideView />}
        </main>
      </div>
    </div>
  );
}
