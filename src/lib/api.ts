import { auth } from '../firebase';
import type {
  AutoForwardRuleRecord,
  AutoReplyRuleRecord,
  AutoReplySettingsRecord,
  ConnectionStatus,
  GroupParticipantRecord,
  RecentChatRecord,
  ScheduledMessageRecord,
  SessionSnapshot,
} from '../shared/validation';

export interface SchedulerOutcome {
  id: string;
  status: 'pending' | 'sent' | 'failed';
  lastError?: string;
  sentAtIso?: string;
  nextScheduledForIso?: string;
}

export interface ActivityEvent {
  id: string;
  kind: 'scheduled' | 'auto_reply' | 'auto_forward' | 'session' | 'rate_limit';
  summary: string;
  timestampIso: string;
}

export interface StatusApiResponse {
  session: SessionSnapshot;
  schedulerOutcomes: SchedulerOutcome[];
  replyDeltas: Array<{ id: string; count: number }>;
  forwardDeltas: Array<{ id: string; count: number }>;
  recentEvents: ActivityEvent[];
}

async function authFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first.');
  }
  const token = await user.getIdToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getStatus: () => authFetch<StatusApiResponse>('/api/whatsapp/status'),

  getRecentChats: async (): Promise<{ chats: RecentChatRecord[] }> => {
    if (!auth.currentUser) return { chats: [] };
    return authFetch<{ chats: RecentChatRecord[] }>('/api/whatsapp/recent-chats');
  },

  getGroupParticipants: async (groupJid: string): Promise<{ participants: GroupParticipantRecord[] }> => {
    if (!auth.currentUser) return { participants: [] };
    return authFetch<{ participants: GroupParticipantRecord[] }>(
      `/api/whatsapp/group-participants?groupJid=${encodeURIComponent(groupJid)}`,
    );
  },

  requestPairingCode: (phoneNumber: string) =>
    authFetch<{ pairingCode: string; formattedCode: string; status: ConnectionStatus }>(
      '/api/whatsapp/pair',
      {
        method: 'POST',
        body: JSON.stringify({ phoneNumber }),
      },
    ),

  disconnectSession: () =>
    authFetch<{ session: SessionSnapshot }>('/api/whatsapp/disconnect', {
      method: 'POST',
    }),

  syncAutomation: (payload: {
    scheduledMessages: ScheduledMessageRecord[];
    autoReplies: AutoReplyRuleRecord[];
    autoForwards: AutoForwardRuleRecord[];
    autoReplySettings?: AutoReplySettingsRecord;
  }) =>
    authFetch<{ ok: boolean }>('/api/automation/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  acknowledgeSync: (payload: {
    outcomeIds?: string[];
    replyIds?: string[];
    forwardIds?: string[];
  }) =>
    authFetch<{ ok: boolean }>('/api/automation/ack', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  sendTestMessage: (recipientPhone: string, message: string) =>
    authFetch<{ ok: boolean; session: SessionSnapshot }>('/api/automation/test-message', {
      method: 'POST',
      body: JSON.stringify({ recipientPhone, message }),
    }),
};
