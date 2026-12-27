export type Language = 'en' | 'hi';

export interface Translations {
  // Header & Drawer
  langToggleShort: string;
  openMenu: string;
  closeMenu: string;
  menuTitle: string;
  statusConnected: string;
  statusConnecting: string;
  statusDisconnected: string;
  notLinked: string;
  connectOtherNumber: string;
  connectOtherConfirm: string;
  disconnectDelete: string;
  disconnectConfirm: string;
  cancel: string;
  confirm: string;
  wiping: string;
  appearance: string;
  lightMode: string;
  darkMode: string;
  language: string;
  howToConnect: string;
  logout: string;
  rateUsed: string;

  // Onboarding / Pairing Card
  connectHeading: string;
  connectNewHeading: string;
  connectSub: string;
  helpButton: string;
  phoneLabel: string;
  phoneExample: string;
  getPairingCode: string;
  generating: string;
  pairingCodeLabel: string;
  copyCode: string;
  copied: string;
  finalizingLink: string;
  enterWithin60s: string;
  alreadyConnectedMsg: string;
  invalidPhoneError: string;
  copyFailedError: string;
  unablePairingError: string;

  // Help Modal
  helpTitle: string;
  helpSubtitle: string;
  helpStep1Title: string;
  helpStep1Desc: string;
  helpStep2Title: string;
  helpStep2Desc: string;
  helpStep3Title: string;
  helpStep3Desc: string;
  helpTip: string;
  gotIt: string;

  // Live Stats & Tabs
  statStatus: string;
  statScheduled: string;
  statReplies: string;
  statForwards: string;
  statActive: string;
  statPendingSub: string;
  statTriggeredSub: string;
  statForwardedSub: string;
  tabSchedule: string;
  tabAutoReply: string;
  tabAutoForward: string;
  checkingSession: string;
  verifyEmailNotice: string;
  verificationSent: string;
  resendEmail: string;
  dismiss: string;

  // Scheduler
  schedHeading: string;
  schedSub: string;
  sendToMyself: string;
  sendingToMyself: string;
  sendToMyselfHint: string;
  recipientLabel: string;
  recipientHelper: string;
  errNoCommas: string;
  errNoSpaces: string;
  errSinglePlus: string;
  errDigitsOnly: string;
  errInvalidPhone: string;
  errMessageLength: string;
  errInvalidDate: string;
  errFutureDate: string;
  dateTimeLabel: string;
  messageTextLabel: string;
  messagePlaceholder: string;
  selfPlaceholder: string;
  antiBanNote: string;
  scheduleBtn: string;
  schedulingBtn: string;
  schedSaved: string;
  selfSaved: string;
  queueHeading: string;
  filterAll: string;
  filterPending: string;
  filterSent: string;
  filterFailed: string;
  filterCancelled: string;
  colRecipient: string;
  colMessage: string;
  colDue: string;
  colStatus: string;
  colActions: string;
  youLabel: string;
  emptySchedTitle: string;
  emptySchedAll: string;
  emptySchedFiltered: string;

  // Auto-Reply
  replyHeading: string;
  replySub: string;
  keywordLabel: string;
  keywordPlaceholder: string;
  matchTypeLabel: string;
  matchContains: string;
  matchExact: string;
  replyMsgLabel: string;
  replyPlaceholder: string;
  addReplyBtn: string;
  savingBtn: string;
  replySaved: string;
  savedRulesHeading: string;
  totalSuffix: string;
  sentSuffix: string;
  emptyReplyTitle: string;
  emptyReplyDesc: string;
  onLabel: string;
  offLabel: string;

  // Auto-Forward
  fwdHeading: string;
  fwdSub: string;
  sourceJidLabel: string;
  sourceLabelOptional: string;
  sourceLabelPlaceholder: string;
  targetJidLabel: string;
  targetLabelOptional: string;
  targetLabelPlaceholder: string;
  addFwdBtn: string;
  fwdSaved: string;
  fwdRoutesHeading: string;
  forwardedSuffix: string;
  emptyFwdTitle: string;
  emptyFwdDesc: string;
  errInvalidSourceJid: string;
  errInvalidTargetJid: string;
  errSameJid: string;

  // Email Login Help Guide
  emailHelpBtn: string;
  emailHelpTitle: string;
  emailHelpSubtitle: string;
  emailHelpPoint1: string;
  emailHelpPoint2: string;
  emailHelpPoint3: string;
  emailHelpPoint4: string;
  emailHelpSwitchGoogle: string;
  authNeedAccount: string;
  authHaveAccount: string;

  // Recent Chats JID Picker
  recentChatsHeading: string;
  recentChatsSub: string;
  recentChatsRefresh: string;
  recentChatsRefreshing: string;
  recentChatsSearchPlaceholder: string;
  recentChatsEmptyTitle: string;
  recentChatsEmptyDesc: string;
  recentChatsNoMessages: string;
  recentChatsGroupLabel: string;
  recentChatsDirectLabel: string;
  setAsSource: string;
  setAsTarget: string;
  sourceFilledNotice: string;
  targetFilledNotice: string;
  manualFallbackLabel: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    langToggleShort: 'हिं',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    menuTitle: 'Menu',
    statusConnected: 'Connected',
    statusConnecting: 'Connecting...',
    statusDisconnected: 'Disconnected',
    notLinked: 'No WhatsApp number linked',
    connectOtherNumber: 'Connect Other Number',
    connectOtherConfirm: 'Replace the current WhatsApp session and link a different number?',
    disconnectDelete: 'Disconnect & Delete Session',
    disconnectConfirm: 'Log out immediately and wipe your WhatsApp session data?',
    cancel: 'Cancel',
    confirm: 'Confirm',
    wiping: 'Deleting...',
    appearance: 'Appearance',
    lightMode: 'Light',
    darkMode: 'Dark',
    language: 'Language',
    howToConnect: 'How to Connect?',
    logout: 'Logout',
    rateUsed: 'msgs/min used',

    connectHeading: 'Connect Your WhatsApp Number',
    connectNewHeading: 'Connect Another WhatsApp Number',
    connectSub: 'Link your account quickly with an 8-digit pairing code—no QR scan needed.',
    helpButton: 'How to Connect?',
    phoneLabel: 'WhatsApp phone number (with country code)',
    phoneExample: 'Example: +919876543210 or +15551234567',
    getPairingCode: 'Get 8-Digit Code',
    generating: 'Generating...',
    pairingCodeLabel: 'Your 8-digit pairing code',
    copyCode: 'Copy Code',
    copied: 'Copied',
    finalizingLink: 'Finalizing WhatsApp link—please keep this screen open.',
    enterWithin60s: 'Enter this code inside WhatsApp → Linked Devices within 60 seconds.',
    alreadyConnectedMsg: 'Your WhatsApp number is connected.',
    invalidPhoneError: 'Enter a valid WhatsApp phone number with country code (7–15 digits).',
    copyFailedError: 'Copy failed. Please copy the code manually.',
    unablePairingError: 'Unable to generate pairing code right now.',

    helpTitle: 'How to Connect WhatsApp',
    helpSubtitle: 'Follow these 3 simple steps to link your phone securely.',
    helpStep1Title: '1. Enter your phone number',
    helpStep1Desc: 'Type your WhatsApp number including the country code (for example, +919876543210 or +15551234567) and tap Get 8-Digit Code.',
    helpStep2Title: '2. Copy the 8-digit code',
    helpStep2Desc: 'Tap Copy Code once your unique 8-digit pairing code appears on screen.',
    helpStep3Title: '3. Enter it in WhatsApp',
    helpStep3Desc: 'Open WhatsApp on your phone → Linked Devices → Link a Device → Link with phone number instead, then paste or enter the code.',
    helpTip: 'Enter the code within 60 seconds. If your phone already has 4 linked devices, remove an unused one first.',
    gotIt: 'Got it',

    statStatus: 'Active Status',
    statScheduled: 'Scheduled Messages',
    statReplies: 'Auto-Replies Triggered',
    statForwards: 'Auto-Forwards',
    statActive: 'Connected',
    statPendingSub: 'pending',
    statTriggeredSub: 'total sent',
    statForwardedSub: 'total routed',
    tabSchedule: 'Schedule Message',
    tabAutoReply: 'Auto-Reply',
    tabAutoForward: 'Auto-Forward',
    checkingSession: 'Checking WhatsApp session...',
    verifyEmailNotice: 'Verify your email address to save schedules and automation rules.',
    verificationSent: 'Verification email sent.',
    resendEmail: 'Resend Email',
    dismiss: 'Dismiss',

    schedHeading: 'Schedule a message',
    schedSub: 'Send a timed reminder or follow-up to one WhatsApp number.',
    sendToMyself: 'Send to Myself',
    sendingToMyself: 'Sending to Myself',
    sendToMyselfHint: 'Schedule a reminder to your linked WhatsApp number',
    recipientLabel: 'Recipient phone number',
    recipientHelper: 'Single number only (no commas or spaces). Bulk messaging is disabled for account safety.',
    errNoCommas: 'Only one phone number allowed. Commas and multiple recipients are blocked for account safety.',
    errNoSpaces: 'Remove spaces—enter one phone number like +919876543210.',
    errSinglePlus: 'Enter exactly one phone number with an optional leading +.',
    errDigitsOnly: 'Use digits only with an optional leading + country code.',
    errInvalidPhone: 'Enter one valid phone number with country code (7–15 digits).',
    errMessageLength: 'Message must be between 1 and 1500 characters.',
    errInvalidDate: 'Select a valid date and time.',
    errFutureDate: 'Choose a scheduled time in the future.',
    dateTimeLabel: 'Date & time',
    messageTextLabel: 'Message text',
    messagePlaceholder: 'Write your scheduled message...',
    selfPlaceholder: 'Write a reminder for yourself...',
    antiBanNote: 'Anti-ban safe · Max 5 automated messages/min · 2–4s typing pause',
    scheduleBtn: 'Schedule Message',
    schedulingBtn: 'Scheduling...',
    schedSaved: 'Scheduled message saved.',
    selfSaved: 'Self-reminder scheduled.',
    queueHeading: 'Scheduled queue',
    filterAll: 'All',
    filterPending: 'Pending',
    filterSent: 'Sent',
    filterFailed: 'Failed',
    filterCancelled: 'Cancelled',
    colRecipient: 'Recipient',
    colMessage: 'Message',
    colDue: 'Due',
    colStatus: 'Status',
    colActions: 'Actions',
    youLabel: 'You',
    emptySchedTitle: 'No scheduled messages',
    emptySchedAll: 'Schedule a message above and it will appear here.',
    emptySchedFiltered: 'No messages in this status.',

    replyHeading: 'Create keyword auto-reply',
    replySub: 'Replies automatically with a natural 2–4s typing pause when a keyword matches.',
    keywordLabel: 'Trigger keyword',
    keywordPlaceholder: 'e.g. price, hours, booking',
    matchTypeLabel: 'Match type',
    matchContains: 'Contains',
    matchExact: 'Exact',
    replyMsgLabel: 'Reply message',
    replyPlaceholder: 'Thanks for messaging! Our hours are Mon–Fri, 9am–6pm.',
    addReplyBtn: 'Add Auto-Reply Rule',
    savingBtn: 'Saving...',
    replySaved: 'Auto-reply rule created and enabled.',
    savedRulesHeading: 'Saved rules',
    totalSuffix: 'total',
    sentSuffix: 'sent',
    emptyReplyTitle: 'No auto-reply rules yet',
    emptyReplyDesc: 'Add a keyword above to automatically respond to incoming messages.',
    onLabel: 'ON',
    offLabel: 'OFF',

    fwdHeading: 'Create auto-forward rule',
    fwdSub: 'Enter a phone number with country code or a Group JID ending in @g.us.',
    sourceJidLabel: 'Source number or Group JID',
    sourceLabelOptional: 'Source label (optional)',
    sourceLabelPlaceholder: 'e.g. Support Inbox',
    targetJidLabel: 'Target number or Group JID',
    targetLabelOptional: 'Target label (optional)',
    targetLabelPlaceholder: 'e.g. Team Updates Group',
    addFwdBtn: 'Add Forwarding Rule',
    fwdSaved: 'Auto-forward rule saved and active.',
    fwdRoutesHeading: 'Forwarding routes',
    forwardedSuffix: 'forwarded',
    emptyFwdTitle: 'No auto-forward rules yet',
    emptyFwdDesc: 'Route incoming updates from any contact or group to one target chat.',
    errInvalidSourceJid: 'Enter a valid Source phone number or Group JID (@s.whatsapp.net or @g.us).',
    errInvalidTargetJid: 'Enter a valid Target phone number or Group JID (@s.whatsapp.net or @g.us).',
    errSameJid: 'Source and Target must be different to prevent forwarding loops.',

    emailHelpBtn: 'How Email Login Works? (Help)',
    emailHelpTitle: 'How Email Login Works',
    emailHelpSubtitle: 'A quick guide to signing in safely with email and password.',
    emailHelpPoint1: 'Do NOT enter your real Gmail/email account password. Create a new password just for this website.',
    emailHelpPoint2: 'If you are a new user, switch to \'Sign Up\' to create your account first.',
    emailHelpPoint3: 'Check your email inbox/spam for a verification link after signing up so your dashboard unlocks.',
    emailHelpPoint4: 'Or simply click \'Continue with Google\' for instant 1-click login.',
    emailHelpSwitchGoogle: 'Continue with Google',
    authNeedAccount: 'New user? Sign Up',
    authHaveAccount: 'Already have an account? Sign in',

    recentChatsHeading: 'Recent Chats & Incoming Messages',
    recentChatsSub: 'Tap a chat to auto-fill its JID and label below—no manual typing needed.',
    recentChatsRefresh: 'Refresh',
    recentChatsRefreshing: 'Refreshing...',
    recentChatsSearchPlaceholder: 'Filter by name, number, JID, or message...',
    recentChatsEmptyTitle: 'No recent chats captured yet',
    recentChatsEmptyDesc: 'Incoming WhatsApp messages and your linked groups will appear here automatically.',
    recentChatsNoMessages: 'No recent message yet',
    recentChatsGroupLabel: 'Group',
    recentChatsDirectLabel: 'Direct',
    setAsSource: 'Set as Source',
    setAsTarget: 'Set as Target',
    sourceFilledNotice: 'Source JID filled from',
    targetFilledNotice: 'Target JID filled from',
    manualFallbackLabel: 'Or enter a phone number / JID manually',
  },
  hi: {
    langToggleShort: 'EN',
    openMenu: 'मेनू खोलें',
    closeMenu: 'मेनू बंद करें',
    menuTitle: 'मेनू',
    statusConnected: 'कनेक्टेड',
    statusConnecting: 'कनेक्ट हो रहा है...',
    statusDisconnected: 'डिस्कनेक्टेड',
    notLinked: 'कोई WhatsApp नंबर लिंक नहीं है',
    connectOtherNumber: 'दूसरा नंबर कनेक्ट करें',
    connectOtherConfirm: 'मौजूदा WhatsApp सेशन हटाकर दूसरा नंबर लिंक करें?',
    disconnectDelete: 'डिस्कनेक्ट और सेशन डिलीट करें',
    disconnectConfirm: 'तुरंत लॉगआउट करें और अपना WhatsApp सेशन डेटा मिटाएं?',
    cancel: 'रद्द करें',
    confirm: 'पुष्टि करें',
    wiping: 'हटाया जा रहा है...',
    appearance: 'थीम',
    lightMode: 'लाइट',
    darkMode: 'डार्क',
    language: 'भाषा',
    howToConnect: 'कनेक्ट कैसे करें?',
    logout: 'लॉगआउट',
    rateUsed: 'मैसेज/मिनट उपयोग',

    connectHeading: 'अपना WhatsApp नंबर कनेक्ट करें',
    connectNewHeading: 'दूसरा WhatsApp नंबर कनेक्ट करें',
    connectSub: '8-अंकीय पेयरिंग कोड से तुरंत लिंक करें—QR स्कैन करने की ज़रूरत नहीं।',
    helpButton: 'मदद / कैसे जोड़ें?',
    phoneLabel: 'WhatsApp फ़ोन नंबर (कंट्री कोड सहित)',
    phoneExample: 'उदाहरण: +919876543210 या +15551234567',
    getPairingCode: '8-अंकीय कोड प्राप्त करें',
    generating: 'बन रहा है...',
    pairingCodeLabel: 'आपका 8-अंकीय पेयरिंग कोड',
    copyCode: 'कोड कॉपी करें',
    copied: 'कॉपी हो गया',
    finalizingLink: 'WhatsApp लिंक पूरा हो रहा है—कृपया यह स्क्रीन खुली रखें।',
    enterWithin60s: '60 सेकंड के अंदर WhatsApp → Linked Devices में यह कोड डालें।',
    alreadyConnectedMsg: 'आपका WhatsApp नंबर कनेक्ट हो चुका है।',
    invalidPhoneError: 'कंट्री कोड सहित सही WhatsApp नंबर डालें (7–15 अंक)।',
    copyFailedError: 'कॉपी नहीं हो सका। कृपया कोड मैन्युअल रूप से कॉपी करें।',
    unablePairingError: 'अभी पेयरिंग कोड जनरेट नहीं हो पाया।',

    helpTitle: 'WhatsApp कैसे कनेक्ट करें',
    helpSubtitle: 'अपना फ़ोन सुरक्षित रूप से लिंक करने के लिए ये 3 आसान स्टेप्स फॉलो करें।',
    helpStep1Title: '1. कंट्री कोड के साथ नंबर डालें',
    helpStep1Desc: 'अपना WhatsApp नंबर कंट्री कोड सहित लिखें (जैसे +919876543210) और "8-अंकीय कोड प्राप्त करें" पर टैप करें।',
    helpStep2Title: '2. 8-अंकीय कोड कॉपी करें',
    helpStep2Desc: 'स्क्रीन पर कोड दिखते ही "कोड कॉपी करें" बटन पर टैप करें।',
    helpStep3Title: '3. WhatsApp में कोड पेस्ट करें',
    helpStep3Desc: 'अपने फ़ोन में WhatsApp → Linked Devices → Link a Device → Link with phone number instead खोलें और कोड डालें।',
    helpTip: 'कोड 60 सेकंड के अंदर डालें। अगर पहले से 4 डिवाइस जुड़े हों तो एक पुराना डिवाइस हटा दें।',
    gotIt: 'समझ गया',

    statStatus: 'लाइव स्थिति',
    statScheduled: 'शेड्यूल किए गए मैसेज',
    statReplies: 'ऑटो-रिप्लाई भेजे गए',
    statForwards: 'ऑटो-फॉरवर्ड',
    statActive: 'कनेक्टेड',
    statPendingSub: 'पेंडिंग',
    statTriggeredSub: 'कुल भेजे गए',
    statForwardedSub: 'कुल फॉरवर्ड',
    tabSchedule: 'मैसेज शेड्यूल करें',
    tabAutoReply: 'ऑटो-रिप्लाई',
    tabAutoForward: 'ऑटो-फॉरवर्ड',
    checkingSession: 'WhatsApp सेशन जांचा जा रहा है...',
    verifyEmailNotice: 'शेड्यूल और नियम सेव करने के लिए अपना ईमेल वेरिफाई करें।',
    verificationSent: 'वेरिफिकेशन ईमेल भेजा गया।',
    resendEmail: 'ईमेल दोबारा भेजें',
    dismiss: 'बंद करें',

    schedHeading: 'मैसेज शेड्यूल करें',
    schedSub: 'एक WhatsApp नंबर पर तय समय पर मैसेज या रिमाइंडर भेजें।',
    sendToMyself: 'खुद को भेजें',
    sendingToMyself: 'खुद को भेजा जाएगा',
    sendToMyselfHint: 'अपने लिंक किए गए नंबर पर रिमाइंडर शेड्यूल करें',
    recipientLabel: 'प्राप्तकर्ता का फ़ोन नंबर',
    recipientHelper: 'केवल एक नंबर (कॉमा या स्पेस न डालें)। अकाउंट सुरक्षा के लिए बल्क मैसेजिंग बंद है।',
    errNoCommas: 'केवल एक नंबर की अनुमति है। अकाउंट सुरक्षा के लिए कॉमा या एक से ज़्यादा नंबर ब्लॉक हैं।',
    errNoSpaces: 'स्पेस हटाएं—एक नंबर ऐसे लिखें जैसे +919876543210।',
    errSinglePlus: 'केवल एक नंबर डालें (शुरुआत में + वैकल्पिक है)।',
    errDigitsOnly: 'केवल अंकों और शुरुआती + कंट्री कोड का उपयोग करें।',
    errInvalidPhone: 'कंट्री कोड सहित एक सही नंबर डालें (7–15 अंक)।',
    errMessageLength: 'मैसेज 1 से 1500 अक्षरों के बीच होना चाहिए।',
    errInvalidDate: 'सही तारीख और समय चुनें।',
    errFutureDate: 'आने वाले समय की तारीख और समय चुनें।',
    dateTimeLabel: 'तारीख और समय',
    messageTextLabel: 'मैसेज लिखें',
    messagePlaceholder: 'अपना शेड्यूल मैसेज लिखें...',
    selfPlaceholder: 'अपने लिए रिमाइंडर लिखें...',
    antiBanNote: 'एंटी-बैन सुरक्षित · अधिकतम 5 मैसेज/मिनट · 2–4 सेकंड टाइपिंग पॉज़',
    scheduleBtn: 'मैसेज शेड्यूल करें',
    schedulingBtn: 'सेव हो रहा है...',
    schedSaved: 'शेड्यूल मैसेज सेव हो गया।',
    selfSaved: 'सेल्फ-रिमाइंडर शेड्यूल हो गया।',
    queueHeading: 'शेड्यूल सूची',
    filterAll: 'सभी',
    filterPending: 'पेंडिंग',
    filterSent: 'भेजे गए',
    filterFailed: 'असफल',
    filterCancelled: 'रद्द',
    colRecipient: 'नंबर',
    colMessage: 'मैसेज',
    colDue: 'समय',
    colStatus: 'स्थिति',
    colActions: 'एक्शन',
    youLabel: 'आप',
    emptySchedTitle: 'कोई शेड्यूल मैसेज नहीं है',
    emptySchedAll: 'ऊपर से एक मैसेज शेड्यूल करें, वह यहाँ दिखाई देगा।',
    emptySchedFiltered: 'इस स्थिति में कोई मैसेज नहीं है।',

    replyHeading: 'कीवर्ड ऑटो-रिप्लाई जोड़ें',
    replySub: 'कीवर्ड मैच होने पर 2–4 सेकंड टाइपिंग पॉज़ के साथ अपने आप जवाब जाता है।',
    keywordLabel: 'ट्रिगर कीवर्ड',
    keywordPlaceholder: 'जैसे price, hours, booking',
    matchTypeLabel: 'मैच का प्रकार',
    matchContains: 'शामिल हो',
    matchExact: 'सटीक',
    replyMsgLabel: 'रिप्लाई मैसेज',
    replyPlaceholder: 'मैसेज करने के लिए धन्यवाद! हमारा समय सुबह 9 से शाम 6 बजे तक है।',
    addReplyBtn: 'ऑटो-रिप्लाई नियम जोड़ें',
    savingBtn: 'सेव हो रहा है...',
    replySaved: 'ऑटो-रिप्लाई नियम सेव और चालू हो गया।',
    savedRulesHeading: 'सेव किए गए नियम',
    totalSuffix: 'कुल',
    sentSuffix: 'भेजे गए',
    emptyReplyTitle: 'अभी कोई ऑटो-रिप्लाई नियम नहीं है',
    emptyReplyDesc: 'इनकमिंग मैसेज का ऑटो जवाब देने के लिए ऊपर कीवर्ड जोड़ें।',
    onLabel: 'चालू',
    offLabel: 'बंद',

    fwdHeading: 'ऑटो-फॉरवर्ड नियम जोड़ें',
    fwdSub: 'कंट्री कोड सहित नंबर या @g.us पर समाप्त होने वाला Group JID डालें।',
    sourceJidLabel: 'सोर्स नंबर या Group JID',
    sourceLabelOptional: 'सोर्स नाम (वैकल्पिक)',
    sourceLabelPlaceholder: 'जैसे Support Inbox',
    targetJidLabel: 'टारगेट नंबर या Group JID',
    targetLabelOptional: 'टारगेट नाम (वैकल्पिक)',
    targetLabelPlaceholder: 'जैसे Team Updates Group',
    addFwdBtn: 'फॉरवर्डिंग नियम जोड़ें',
    fwdSaved: 'ऑटो-फॉरवर्ड नियम सेव और चालू हो गया।',
    fwdRoutesHeading: 'फॉरवर्डिंग रूट्स',
    forwardedSuffix: 'फॉरवर्ड हुए',
    emptyFwdTitle: 'अभी कोई ऑटो-फॉरवर्ड नियम नहीं है',
    emptyFwdDesc: 'किसी कॉन्टैक्ट या ग्रुप के मैसेज को दूसरे चैट पर ऑटो फॉरवर्ड करें।',
    errInvalidSourceJid: 'सही सोर्स नंबर या Group JID (@s.whatsapp.net या @g.us) डालें।',
    errInvalidTargetJid: 'सही टारगेट नंबर या Group JID (@s.whatsapp.net या @g.us) डालें।',
    errSameJid: 'लूप रोकने के लिए सोर्स और टारगेट अलग-अलग होने चाहिए।',

    emailHelpBtn: 'ईमेल लॉगिन कैसे काम करता है? (मदद)',
    emailHelpTitle: 'ईमेल लॉगिन कैसे काम करता है',
    emailHelpSubtitle: 'ईमेल और पासवर्ड से सुरक्षित लॉगिन के लिए आसान जानकारी।',
    emailHelpPoint1: 'अपना असली Gmail/ईमेल पासवर्ड बिल्कुल न डालें। केवल इस वेबसाइट के लिए एक नया पासवर्ड बनाएं।',
    emailHelpPoint2: 'अगर आप नए यूज़र हैं, तो पहले \'Sign Up\' पर क्लिक करके अपना अकाउंट बनाएं।',
    emailHelpPoint3: 'साइन अप के बाद अपना डैशबोर्ड अनलॉक करने के लिए ईमेल इनबॉक्स/स्पैम में वेरिफिकेशन लिंक देखें।',
    emailHelpPoint4: 'या फिर तुरंत 1-क्लिक लॉगिन के लिए \'Continue with Google\' बटन दबाएं।',
    emailHelpSwitchGoogle: 'Continue with Google',
    authNeedAccount: 'नए यूज़र हैं? Sign Up करें',
    authHaveAccount: 'पहले से अकाउंट है? लॉगिन करें',

    recentChatsHeading: 'हाल के चैट और इनकमिंग मैसेज',
    recentChatsSub: 'नीचे JID और नाम ऑटो-फ़िल करने के लिए किसी भी चैट पर बटन दबाएं—मैन्युअल टाइपिंग की ज़रूरत नहीं।',
    recentChatsRefresh: 'रिफ्रेश',
    recentChatsRefreshing: 'लोड हो रहा है...',
    recentChatsSearchPlaceholder: 'नाम, नंबर, JID या मैसेज से खोजें...',
    recentChatsEmptyTitle: 'अभी कोई हाल का चैट नहीं मिला',
    recentChatsEmptyDesc: 'आपके लिंक किए गए WhatsApp पर आने वाले मैसेज और ग्रुप यहाँ अपने आप दिखाई देंगे।',
    recentChatsNoMessages: 'अभी कोई नया मैसेज नहीं',
    recentChatsGroupLabel: 'ग्रुप',
    recentChatsDirectLabel: 'डायरेक्ट',
    setAsSource: 'सोर्स बनाएं',
    setAsTarget: 'टारगेट बनाएं',
    sourceFilledNotice: 'सोर्स JID सेट किया गया:',
    targetFilledNotice: 'टारगेट JID सेट किया गया:',
    manualFallbackLabel: 'या फ़ोन नंबर / JID मैन्युअल रूप से डालें',
  },
};
