export type ErrorLanguage = 'en' | 'hi';

interface ErrorCatalogEntry {
  en: string;
  hi: string;
}

const MESSAGES = {
  invalidPhone: {
    en: 'Please enter a valid phone number with country code (e.g., 919876543210).',
    hi: 'कृपया कंट्री कोड सहित एक सही फ़ोन नंबर दर्ज करें (उदाहरण: 919876543210)।',
  },
  pairingTimeout: {
    en: 'Pairing code expired. Please generate a new code and enter it within 60 seconds.',
    hi: 'पेयरिंग कोड की समय-सीमा समाप्त हो गई। कृपया नया कोड जनरेट करें और 60 सेकंड के अंदर दर्ज करें।',
  },
  loggedOut: {
    en: 'WhatsApp session expired or logged out from your phone. Please link again.',
    hi: 'WhatsApp सेशन समाप्त हो गया या आपके फ़ोन से लॉगआउट हो गया। कृपया दोबारा लिंक करें।',
  },
  invalidGeminiKey: {
    en: 'Your Gemini API key is invalid or quota exceeded. Please check your key in settings.',
    hi: 'आपकी Gemini API Key अमान्य है या कोटा पूरा हो गया है। कृपया सेटिंग्स में अपनी Key जांचें।',
  },
  rateLimit: {
    en: 'Too many requests. Pausing briefly to keep your account safe.',
    hi: 'बहुत ज़्यादा रिक्वेस्ट हो गए हैं। आपके अकाउंट को सुरक्षित रखने के लिए थोड़ी देर रुक रहे हैं।',
  },
  sessionConflict: {
    en: 'This WhatsApp number is active in another session. Disconnect the other session and try again.',
    hi: 'यह WhatsApp नंबर किसी अन्य सेशन में सक्रिय है। दूसरा सेशन डिस्कनेक्ट करके फिर से प्रयास करें।',
  },
  connectionClosed: {
    en: 'WhatsApp connection dropped temporarily. Reconnecting automatically...',
    hi: 'WhatsApp कनेक्शन अस्थायी रूप से टूट गया है। अपने आप दोबारा कनेक्ट किया जा रहा है...',
  },
  serviceUnavailable: {
    en: 'WhatsApp service is temporarily unavailable. Please try again in a few seconds.',
    hi: 'WhatsApp सेवा अभी अस्थायी रूप से उपलब्ध नहीं है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।',
  },
  forbiddenLink: {
    en: 'WhatsApp temporarily rejected this request. Please wait 1–2 minutes and try again.',
    hi: 'WhatsApp ने अभी इस रिक्वेस्ट को अस्थायी रूप से रोक दिया है। कृपया 1–2 मिनट बाद प्रयास करें।',
  },
  firestoreQuota: {
    en: 'Daily storage limit reached. It resets automatically at midnight Pacific.',
    hi: 'आज की स्टोरेज सीमा पूरी हो गई है। यह कल सुबह अपने आप रीसेट हो जाएगी।',
  },
  permissionDenied: {
    en: 'Permission denied. Verify your email address and sign in again.',
    hi: 'अनुमति अस्वीकृत। कृपया अपना ईमेल वेरिफाई करें और दोबारा लॉगिन करें।',
  },
  offline: {
    en: 'No internet connection or server unreachable. Please check your network and retry.',
    hi: 'इंटरनेट कनेक्शन नहीं है या सर्वर से संपर्क नहीं हो पा रहा। कृपया नेटवर्क जांचकर दोबारा प्रयास करें।',
  },
  invalidCredential: {
    en: 'Incorrect email or password. Please check and try again.',
    hi: 'गलत ईमेल या पासवर्ड। कृपया जांचकर दोबारा प्रयास करें।',
  },
  emailInUse: {
    en: 'An account with this email already exists. Try signing in instead.',
    hi: 'इस ईमेल से पहले से एक अकाउंट बना है। कृपया लॉगिन करें।',
  },
  weakPassword: {
    en: 'Password must be at least 6 characters long.',
    hi: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
  },
  popupClosed: {
    en: 'Sign-in popup was closed before completing.',
    hi: 'लॉगिन पूरा होने से पहले पॉपअप बंद हो गया।',
  },
  emailAuthDisabled: {
    en: 'Email/Password sign-in is currently unavailable. Please continue with Google.',
    hi: 'ईमेल/पासवर्ड लॉगिन अभी उपलब्ध नहीं है। कृपया Google से जारी रखें।',
  },
  generic: {
    en: 'Something went wrong. Please try again in a moment.',
    hi: 'कुछ गड़बड़ हो गई। कृपया थोड़ी देर बाद दोबारा प्रयास करें।',
  },
} satisfies Record<string, ErrorCatalogEntry>;

function extractRawErrorText(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') {
    const trimmed = error.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as { error?: unknown; message?: unknown };
        if (typeof parsed.error === 'string') return parsed.error;
        if (typeof parsed.message === 'string') return parsed.message;
      } catch {
        // Keep raw string
      }
    }
    return trimmed;
  }
  if (error instanceof Error) {
    return extractRawErrorText(error.message);
  }
  if (typeof error === 'object') {
    const maybe = error as { message?: unknown; error?: unknown; code?: unknown };
    const code = typeof maybe.code === 'string' || typeof maybe.code === 'number' ? String(maybe.code) : '';
    const msg =
      typeof maybe.message === 'string'
        ? maybe.message
        : typeof maybe.error === 'string'
          ? maybe.error
          : '';
    return [code, msg].filter(Boolean).join(' ');
  }
  return String(error);
}

/**
 * Classifies raw Baileys, Firebase, and Gemini API errors into clean,
 * user-friendly English or Hindi messages.
 */
export function formatFriendlyError(
  error: unknown,
  lang: ErrorLanguage = 'en',
  fallback?: string,
): string {
  const raw = extractRawErrorText(error);
  const lower = raw.toLowerCase();

  if (!raw) {
    return fallback || MESSAGES.generic[lang];
  }

  // Gemini API key / quota errors (check BEFORE generic 403/429/400)
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('gemini api key') ||
    lower.includes('ai_key_missing') ||
    (lower.includes('gemini') &&
      (lower.includes('invalid') ||
        lower.includes('quota') ||
        lower.includes('401') ||
        lower.includes('403') ||
        lower.includes('429') ||
        lower.includes('400') ||
        lower.includes('permission_denied') ||
        lower.includes('resource_exhausted'))) ||
    lower.includes('resource_exhausted')
  ) {
    return MESSAGES.invalidGeminiKey[lang];
  }

  // Invalid phone number
  if (
    lower.includes('bad-request') ||
    lower.includes('invalid phone') ||
    lower.includes('phone number format') ||
    lower.includes('valid whatsapp number') ||
    lower.includes('valid whatsapp phone') ||
    lower.includes('valid phone number') ||
    lower.includes('valid recipient phone') ||
    lower.includes('7–15 digits') ||
    lower.includes('7-15 digits') ||
    lower.includes('कंट्री कोड सहित')
  ) {
    return MESSAGES.invalidPhone[lang];
  }

  // Pairing timeout / 408
  if (
    lower.includes('408') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('pairing code expired') ||
    lower.includes('qr refs attempts ended') ||
    lower.includes('पेयरिंग कोड की समय-सीमा')
  ) {
    return MESSAGES.pairingTimeout[lang];
  }

  // Logged out / 401 / corrupted or expired session
  if (
    /\b401\b/.test(lower) ||
    lower.includes('logged out') ||
    lower.includes('loggedout') ||
    lower.includes('session expired') ||
    lower.includes('bad session') ||
    lower.includes('badsession') ||
    lower.includes('multidevice mismatch') ||
    /\b411\b/.test(lower) ||
    /\b500\b/.test(lower) && lower.includes('session') ||
    lower.includes('stream errored (conflict)') ||
    lower.includes('सेशन समाप्त हो गया')
  ) {
    return MESSAGES.loggedOut[lang];
  }

  // Rate limit / 429
  if (
    /\b429\b/.test(lower) ||
    lower.includes('rate limit') ||
    lower.includes('rate-limit') ||
    lower.includes('rate-overlimit') ||
    lower.includes('too many requests') ||
    lower.includes('auth/too-many-requests') ||
    lower.includes('too many pairing requests') ||
    lower.includes('बहुत ज़्यादा रिक्वेस्ट')
  ) {
    return MESSAGES.rateLimit[lang];
  }

  // Session conflict / replaced (440)
  if (/\b440\b/.test(lower) || lower.includes('connection replaced') || lower.includes('already linked on another account') || lower.includes('another active session')) {
    return MESSAGES.sessionConflict[lang];
  }

  // Connection closed / dropped (428 / network)
  if (/\b428\b/.test(lower) || lower.includes('connection closed') || lower.includes('connection was lost')) {
    return MESSAGES.connectionClosed[lang];
  }

  // 503 Unavailable
  if (/\b503\b/.test(lower) || lower.includes('unavailable')) {
    return MESSAGES.serviceUnavailable[lang];
  }

  // Firebase / Firestore errors
  if (lower.includes('quota exceeded') || lower.includes('free daily')) {
    return MESSAGES.firestoreQuota[lang];
  }
  if (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions')
  ) {
    return MESSAGES.permissionDenied[lang];
  }
  if (
    lower.includes('the client is offline') ||
    lower.includes('network-request-failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('econnreset') ||
    lower.includes('enotfound')
  ) {
    return MESSAGES.offline[lang];
  }
  if (
    lower.includes('auth/invalid-credential') ||
    lower.includes('auth/wrong-password') ||
    lower.includes('auth/user-not-found')
  ) {
    return MESSAGES.invalidCredential[lang];
  }
  if (lower.includes('auth/email-already-in-use')) {
    return MESSAGES.emailInUse[lang];
  }
  if (lower.includes('auth/weak-password')) {
    return MESSAGES.weakPassword[lang];
  }
  if (lower.includes('auth/popup-closed-by-user')) {
    return MESSAGES.popupClosed[lang];
  }
  if (lower.includes('auth/operation-not-allowed')) {
    return MESSAGES.emailAuthDisabled[lang];
  }

  // Non-Gemini 403 / forbidden
  if (/\b403\b/.test(lower) || lower.includes('forbidden')) {
    return MESSAGES.forbiddenLink[lang];
  }

  // If the message is already clean and short (no raw stack/JSON/code tags), keep it
  const looksRaw =
    raw.includes('{') ||
    raw.includes('Error:') ||
    /\bat\s+[\w.$]+\s*\(/.test(raw) ||
    raw.length > 220;

  if (looksRaw) {
    return fallback || MESSAGES.generic[lang];
  }

  return raw;
}
