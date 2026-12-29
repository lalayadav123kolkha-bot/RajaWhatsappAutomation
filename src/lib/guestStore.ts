import {
  createDefaultAutoReplySettings,
  VALIDATION_LIMITS,
  type AutoForwardRuleRecord,
  type AutoReplyRuleRecord,
  type AutoReplySettingsRecord,
  type ScheduledMessageRecord,
} from '../shared/validation';

const GUEST_ACTIVE_KEY = 'relaydesk_guest_active';
const GUEST_DATA_KEY = 'relaydesk_guest_data';
const GUEST_TOKEN_KEY = 'relaydesk_guest_token';

function generateOpaqueToken(): string {
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function getOrCreateGuestToken(): string {
  try {
    const existing = window.localStorage.getItem(GUEST_TOKEN_KEY);
    if (existing && /^[A-Za-z0-9_-]{32,128}$/.test(existing)) {
      return existing;
    }
    const created = generateOpaqueToken();
    window.localStorage.setItem(GUEST_TOKEN_KEY, created);
    return created;
  } catch {
    return generateOpaqueToken();
  }
}

export interface GuestWorkspace {
  scheduledMessages: ScheduledMessageRecord[];
  autoReplies: AutoReplyRuleRecord[];
  autoForwards: AutoForwardRuleRecord[];
  autoReplySettings: AutoReplySettingsRecord;
}

export function createEmptyGuestWorkspace(): GuestWorkspace {
  return {
    scheduledMessages: [],
    autoReplies: [],
    autoForwards: [],
    autoReplySettings: createDefaultAutoReplySettings('guest'),
  };
}

export function isGuestSessionActive(): boolean {
  try {
    return window.localStorage.getItem(GUEST_ACTIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGuestSessionActive(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(GUEST_ACTIVE_KEY, '1');
    } else {
      window.localStorage.removeItem(GUEST_ACTIVE_KEY);
    }
  } catch {
    // Ignore storage quota/private mode errors
  }
}

export function loadGuestWorkspace(): GuestWorkspace {
  try {
    const raw = window.localStorage.getItem(GUEST_DATA_KEY);
    if (!raw) return createEmptyGuestWorkspace();
    const parsed = JSON.parse(raw) as Partial<GuestWorkspace>;
    return {
      scheduledMessages: Array.isArray(parsed.scheduledMessages) ? parsed.scheduledMessages : [],
      autoReplies: Array.isArray(parsed.autoReplies) ? parsed.autoReplies : [],
      autoForwards: Array.isArray(parsed.autoForwards) ? parsed.autoForwards : [],
      autoReplySettings:
        parsed.autoReplySettings && typeof parsed.autoReplySettings === 'object'
          ? {
              ...createDefaultAutoReplySettings('guest'),
              ...parsed.autoReplySettings,
              ownerId: 'guest',
            }
          : createDefaultAutoReplySettings('guest'),
    };
  } catch {
    return createEmptyGuestWorkspace();
  }
}

export function saveGuestWorkspace(workspace: GuestWorkspace): void {
  try {
    const trimmed: GuestWorkspace = {
      scheduledMessages: workspace.scheduledMessages.slice(0, 100),
      autoReplies: workspace.autoReplies.slice(0, 100),
      autoForwards: workspace.autoForwards.slice(0, 100),
      autoReplySettings: {
        ...workspace.autoReplySettings,
        ownerId: 'guest',
        allowedList: (workspace.autoReplySettings.allowedList || []).slice(
          0,
          VALIDATION_LIMITS.TARGET_LIST_MAX,
        ),
        excludedList: (workspace.autoReplySettings.excludedList || []).slice(
          0,
          VALIDATION_LIMITS.TARGET_LIST_MAX,
        ),
      },
    };
    window.localStorage.setItem(GUEST_DATA_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}

export function clearGuestWorkspace(): void {
  try {
    window.localStorage.removeItem(GUEST_DATA_KEY);
    window.localStorage.removeItem(GUEST_ACTIVE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function countGuestItems(workspace: GuestWorkspace): number {
  return (
    workspace.scheduledMessages.length +
    workspace.autoReplies.length +
    workspace.autoForwards.length
  );
}

export function hasGuestItems(workspace: GuestWorkspace): boolean {
  return countGuestItems(workspace) > 0;
}

export function makeGuestId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
