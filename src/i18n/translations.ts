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

  // Auto-Reply Audience, Admin-Only React, Cooldown & AI
  audienceHeading: string;
  audienceSub: string;
  modeEveryone: string;
  modeSelected: string;
  modeExclude: string;
  allowGroupsLabel: string;
  allowGroupsHint: string;
  allowedListHeading: string;
  excludedListHeading: string;
  targetInputPlaceholder: string;
  targetLabelInputPlaceholder: string;
  addTargetBtn: string;
  pickFromRecentHeading: string;
  pickFromRecentEmpty: string;
  emptyAllowedList: string;
  emptyExcludedList: string;
  addedLabel: string;
  addLabel: string;
  adminReactLabel: string;
  adminReactHint: string;
  customEmojiLabel: string;
  cooldownLabel: string;
  cooldownHint: string;
  secondsSuffix: string;
  aiHeading: string;
  aiSub: string;
  aiEnableLabel: string;
  aiApiKeyLabel: string;
  aiApiKeyPlaceholder: string;
  aiGetFreeKey: string;
  aiKeyPrivateNote: string;
  aiKnowledgeLabel: string;
  aiKnowledgePlaceholder: string;
  aiToneLabel: string;
  toneHinglish: string;
  toneHindi: string;
  toneEnglish: string;
  toneProfessional: string;
  saveSettingsBtn: string;
  settingsSavedNotice: string;
  targetListLimitError: string;
  invalidTargetJidError: string;
  aiNeedsFieldsWarning: string;

  // Scheduler Overlay & Multi-Keyword & Compact AI Modal
  setTimeAndMessageBtn: string;
  scheduleModalTitle: string;
  targetNumberLabel: string;
  scheduleAddBtn: string;
  keywordMultiHint: string;
  matchesAnyPreview: string;
  errKeywordEmpty: string;
  addAiBtn: string;
  aiActiveBadge: string;
  closeBtn: string;
  saveAiBtn: string;

  // Schedule Group Picker & Per-Rule Auto-Reply Builder
  pickChatBtn: string;
  pickChatModalTitle: string;
  recipientPhoneOrGroupLabel: string;
  recipientPhoneOrGroupHelper: string;
  errInvalidPhoneOrGroup: string;
  groupBadge: string;
  contactBadge: string;
  noRecentChatsPicker: string;
  searchChatsPlaceholder: string;
  partATargetHeading: string;
  partBActionHeading: string;
  targetAllChats: string;
  targetAllChatsDesc: string;
  targetSpecificContact: string;
  targetSpecificGroup: string;
  targetGroupMember: string;
  selectGroupLabel: string;
  selectContactLabel: string;
  selectMemberLabel: string;
  loadParticipantsBtn: string;
  loadingParticipants: string;
  noParticipantsHint: string;
  orEnterPhoneManual: string;
  actionKeywordReply: string;
  actionAutoReact: string;
  reactAnyMessageHint: string;
  chooseReactionEmoji: string;
  badgeAllChats: string;
  badgeContact: string;
  badgeGroup: string;
  badgeMemberIn: string;
  badgeReact: string;
  badgeKeywordReply: string;
  errPickContact: string;
  errPickGroup: string;
  errPickMember: string;
  createRuleBtn: string;
  adminBadge: string;
  cooldownCompactLabel: string;
  allFilter: string;
  groupsFilter: string;
  contactsFilter: string;
  changeLabel: string;
  selectedLabel: string;

  // Auto-Forward 2-Step Redesign & Multi-Target Picker
  fwdStep1Heading: string;
  fwdSourceFieldLabel: string;
  fwdSourcePlaceholder: string;
  fwdStep2Heading: string;
  fwdTargetSectionLabel: string;
  fwdSelectFromRecentBtn: string;
  fwdMaxTargetsBadge: string;
  fwdPickerContactsTab: string;
  fwdPickerGroupsTab: string;
  fwdPickerTitleSource: string;
  fwdPickerTitleTargets: string;
  fwdPickerSubtitleSource: string;
  fwdPickerSubtitleTargets: string;
  fwdApplyTargetsBtn: string;
  fwdMaxTargetsError: string;
  fwdManualTargetPlaceholder: string;
  fwdManualTargetLabelPlaceholder: string;
  fwdAddManualTargetBtn: string;
  fwdErrNoTargets: string;
  fwdErrTargetMatchesSource: string;
  fwdErrDuplicateTarget: string;
  fwdTargetsSelectedCount: string;
  fwdNoContactsYet: string;
  fwdNoGroupsYet: string;
  fwdClearSource: string;
  fwdLimitReachedHint: string;
  fwdRoutesEmptyDesc: string;
  fwdTargetBadgeCount: string;

  // Stat subtitles & Feature Info Modals
  statActiveSub: string;
  statSentShort: string;
  statForwardedShort: string;
  featureInfoBtn: string;
  schedInfoTitle: string;
  schedInfoSummary: string;
  schedInfoPoint1: string;
  schedInfoPoint2: string;
  schedInfoPoint3: string;
  replyInfoTitle: string;
  replyInfoSummary: string;
  replyInfoPoint1: string;
  replyInfoPoint2: string;
  replyInfoPoint3: string;
  fwdInfoTitle: string;
  fwdInfoSummary: string;
  fwdInfoPoint1: string;
  fwdInfoPoint2: string;
  fwdInfoPoint3: string;

  // All Messages & Contains Auto-Reply Modes
  matchAllMessages: string;
  matchAllMessagesHint: string;
  matchContainsHint: string;
  matchExactHint: string;
  badgeAllMessageReply: string;
  actionReplyHeadingLabel: string;

  // Auto-Forward Filter & Daily Schedule
  fwdStep3Heading: string;
  fwdStep3Sub: string;
  fwdFilterAll: string;
  fwdFilterGreetings: string;
  fwdFilterContains: string;
  fwdFilterExact: string;
  fwdFilterKeywordsLabel: string;
  fwdFilterGreetingsLabel: string;
  fwdFilterKeywordsPlaceholder: string;
  fwdFilterPresetGreetings: string;
  fwdFilterResetGreetings: string;
  fwdFilterAllHint: string;
  fwdFilterGreetingsHint: string;
  fwdFilterContainsHint: string;
  fwdFilterExactHint: string;
  fwdFilterErrEmpty: string;
  schedRepeatLabel: string;
  schedRepeatOnce: string;
  schedRepeatDaily: string;
  schedRepeatWeekly: string;
  schedRepeatMonthly: string;
  schedRepeatYearly: string;
  schedDailyTimeLabel: string;
  schedFirstSendLabel: string;
  schedDailyNextPrefix: string;
  schedDailyToday: string;
  schedDailyTomorrow: string;
  schedDailyBadge: string;
  schedWeeklyBadge: string;
  schedMonthlyBadge: string;
  schedYearlyBadge: string;
  schedOnceBadge: string;
  schedWeeklyHint: string;
  schedMonthlyHint: string;
  schedYearlyHint: string;
  schedDailySaved: string;
  schedWeeklySaved: string;
  schedMonthlySaved: string;
  schedYearlySaved: string;
  schedDailyErrTime: string;
  schedLastSentPrefix: string;

  // Guest Mode
  guestStartBtn: string;
  guestStartHint: string;
  guestBadge: string;
  guestStatStatus: string;
  guestStatSub: string;
  guestBannerText: string;
  guestSignInBtn: string;
  guestConnectBtn: string;
  guestModalTitleConnect: string;
  guestModalDescConnect: string;
  guestModalTitleReminder: string;
  guestModalDescReminder: string;
  guestModalTitleSave: string;
  guestModalDescSave: string;
  guestAutoImportNote: string;
  guestEmailSignInBtn: string;
  guestKeepBrowsing: string;
  guestExitBtn: string;
  guestAccountLabel: string;
  guestImportedNotice: string;

  // Per-Rule AI Auto-Reply
  addAiInRuleLabel: string;
  addAiInRuleHint: string;
  aiPromptLabel: string;
  aiPromptPlaceholder: string;
  aiRuleBadge: string;
  aiSettingsBtn: string;
  aiKeyReadyBadge: string;
  aiKeyMissingHint: string;
  aiFallbackReplyLabel: string;
  aiFallbackReplyPlaceholder: string;
  editAiPromptBtn: string;
  saveAiPromptBtn: string;
  aiErrorBannerTitle: string;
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
    invalidPhoneError: 'Please enter a valid phone number with country code (e.g., 919876543210).',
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
    statReplies: 'Auto-Reply Rules',
    statForwards: 'Auto-Forward Rules',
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
    keywordLabel: 'Trigger keyword(s)',
    keywordPlaceholder: 'e.g. hi, hello, hii',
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

    audienceHeading: 'Audience & Group Targeting',
    audienceSub: 'Control which contacts and WhatsApp groups receive automated replies.',
    modeEveryone: 'Everyone',
    modeSelected: 'Only Selected',
    modeExclude: 'Everyone Except',
    allowGroupsLabel: 'Allow Groups',
    allowGroupsHint: 'Reply inside WhatsApp groups (@g.us) in addition to individual chats.',
    allowedListHeading: 'Allowed Contacts & Groups',
    excludedListHeading: 'Excluded Contacts & Groups',
    targetInputPlaceholder: '+919876543210 or 1203630...@g.us',
    targetLabelInputPlaceholder: 'Name (optional)',
    addTargetBtn: 'Add',
    pickFromRecentHeading: 'Quick-add from Recent Chats',
    pickFromRecentEmpty: 'Incoming chats and groups will appear here once received.',
    emptyAllowedList: 'No contacts or groups selected yet—auto-reply is paused until you add one.',
    emptyExcludedList: 'No contacts or groups excluded yet.',
    addedLabel: 'Added',
    addLabel: 'Add',
    adminReactLabel: 'Auto-React in Admin-Only Groups',
    adminReactHint: 'Send an emoji reaction when only admins can message in a targeted group.',
    customEmojiLabel: 'Custom emoji',
    cooldownLabel: 'Per-chat cooldown',
    cooldownHint: 'Minimum wait before replying again to the same chat.',
    secondsSuffix: 'sec',
    aiHeading: 'AI Settings (Gemini Key & Defaults)',
    aiSub: 'Configure your personal Gemini API key and tone. AI runs only on rules where "Add AI in this rule" is turned ON.',
    aiEnableLabel: 'Enable AI Auto-Reply',
    aiApiKeyLabel: 'Your Gemini API Key',
    aiApiKeyPlaceholder: 'Paste your Gemini API key',
    aiGetFreeKey: 'Get Free Key',
    aiKeyPrivateNote: 'Stored privately inside your account only. Used with gemini-2.5-flash exclusively for rules that turn on "Add AI in this rule".',
    aiKnowledgeLabel: 'My Information / Business Knowledge Base',
    aiKnowledgePlaceholder: 'e.g. Shop timings 10 AM – 8 PM (Mon–Sat). Address: Main Market, Jaipur. Call for urgent orders.',
    aiToneLabel: 'Reply Tone / Language',
    toneHinglish: 'Hinglish',
    toneHindi: 'Hindi',
    toneEnglish: 'English',
    toneProfessional: 'Polite / Professional',
    saveSettingsBtn: 'Save Auto-Reply Settings',
    settingsSavedNotice: 'Auto-reply settings saved.',
    targetListLimitError: 'You can add up to 50 contacts or groups per list.',
    invalidTargetJidError: 'Enter a valid phone number or Group JID (@s.whatsapp.net or @g.us).',
    aiNeedsFieldsWarning: 'Add your Gemini API key here before enabling AI on individual rules.',

    setTimeAndMessageBtn: 'Set Time & Message',
    scheduleModalTitle: 'Schedule Message',
    targetNumberLabel: 'Target number',
    scheduleAddBtn: 'Schedule Message (Add)',
    keywordMultiHint: 'Tip: Separate multiple words with commas (e.g., hi, hello, hii)',
    matchesAnyPreview: 'Matches any of:',
    errKeywordEmpty: 'Enter at least one keyword (comma-separated for multiple words).',
    addAiBtn: 'AI API Key & Settings',
    aiActiveBadge: 'Key Saved',
    closeBtn: 'Close',
    saveAiBtn: 'Save AI Settings',

    pickChatBtn: 'Pick Chat / Group',
    pickChatModalTitle: 'Pick Contact or Group',
    recipientPhoneOrGroupLabel: 'Target phone number or Group JID',
    recipientPhoneOrGroupHelper: 'Single phone number (e.g. +919876543210) or pick one WhatsApp Group (@g.us).',
    errInvalidPhoneOrGroup: 'Enter one valid phone number with country code or pick a WhatsApp Group (@g.us).',
    groupBadge: 'Group',
    contactBadge: 'Contact',
    noRecentChatsPicker: 'No synced contacts or groups yet. Incoming chats and linked groups appear automatically.',
    searchChatsPlaceholder: 'Search contacts or groups...',
    partATargetHeading: 'Part A — Where to Apply',
    partBActionHeading: 'Part B — What to Send',
    targetAllChats: 'All Chats',
    targetAllChatsDesc: 'Any personal chat',
    targetSpecificContact: 'Specific Contact',
    targetSpecificGroup: 'Specific Group',
    targetGroupMember: 'Member in Group',
    selectGroupLabel: 'Choose WhatsApp Group',
    selectContactLabel: 'Choose Contact',
    selectMemberLabel: 'Choose Member in Group',
    loadParticipantsBtn: 'Load Members',
    loadingParticipants: 'Loading members...',
    noParticipantsHint: 'No members loaded yet—tap Load Members or enter their phone number below.',
    orEnterPhoneManual: 'Or enter phone / JID manually',
    actionKeywordReply: 'Keyword Reply',
    actionAutoReact: 'Auto-React (Emoji)',
    reactAnyMessageHint: 'Reacts automatically to every incoming message in this target—even in admin-only groups (no keyword required).',
    chooseReactionEmoji: 'Reaction emoji',
    badgeAllChats: 'All Chats',
    badgeContact: 'Contact',
    badgeGroup: 'Group',
    badgeMemberIn: 'Member in',
    badgeReact: 'React',
    badgeKeywordReply: 'Keyword Reply',
    errPickContact: 'Select a contact or enter a valid phone number.',
    errPickGroup: 'Select a WhatsApp Group (@g.us).',
    errPickMember: 'Select a group member or enter their phone number.',
    createRuleBtn: 'Create Auto-Reply Rule',
    adminBadge: 'Admin',
    cooldownCompactLabel: 'Per-chat cooldown',
    allFilter: 'All',
    groupsFilter: 'Groups',
    contactsFilter: 'Contacts',
    changeLabel: 'Change',
    selectedLabel: 'Selected',

    fwdStep1Heading: 'Step 1 — Select Whose Message to Send',
    fwdSourceFieldLabel: 'Select Whose Message to Send',
    fwdSourcePlaceholder: 'Phone number, Contact JID, or Group JID',
    fwdStep2Heading: 'Step 2 — Select Target (Where to Forward)',
    fwdTargetSectionLabel: 'Where to Forward (single or multiple)',
    fwdSelectFromRecentBtn: 'Select from Recent Chat',
    fwdMaxTargetsBadge: 'Max 5 targets per rule for account safety',
    fwdPickerContactsTab: 'Contacts',
    fwdPickerGroupsTab: 'Groups',
    fwdPickerTitleSource: 'Select Source Chat',
    fwdPickerTitleTargets: 'Select Target Chats',
    fwdPickerSubtitleSource: 'Choose one contact or group whose messages will be forwarded.',
    fwdPickerSubtitleTargets: 'Select up to 5 contacts or groups across both tabs.',
    fwdApplyTargetsBtn: 'Apply Selected',
    fwdMaxTargetsError: 'You can forward to at most 5 targets per rule for account safety.',
    fwdManualTargetPlaceholder: '+919876543210 or 1203630...@g.us',
    fwdManualTargetLabelPlaceholder: 'Label (optional)',
    fwdAddManualTargetBtn: 'Add',
    fwdErrNoTargets: 'Select or add at least one valid target contact or group.',
    fwdErrTargetMatchesSource: 'Target cannot be the same as Source (forwarding loop blocked).',
    fwdErrDuplicateTarget: 'This target is already added.',
    fwdTargetsSelectedCount: 'selected',
    fwdNoContactsYet: 'No recent individual contacts found yet.',
    fwdNoGroupsYet: 'No recent WhatsApp groups found yet.',
    fwdClearSource: 'Clear',
    fwdLimitReachedHint: 'Limit reached (5 / 5)',
    fwdRoutesEmptyDesc: 'Choose a source chat and up to 5 target contacts or groups above.',
    fwdTargetBadgeCount: 'targets',

    statActiveSub: 'active',
    statSentShort: 'sent',
    statForwardedShort: 'forwarded',
    featureInfoBtn: 'How it works?',
    schedInfoTitle: 'What does Schedule Message do?',
    schedInfoSummary: 'Sends your message automatically at the exact date and time you pick.',
    schedInfoPoint1: 'Enter one phone number or pick any WhatsApp Group from your Recent Chats.',
    schedInfoPoint2: 'Choose the future date, time, and write your reminder or follow-up message.',
    schedInfoPoint3: 'It sends automatically even if you close this tab—perfect for reminders, greetings, and class/team updates.',
    replyInfoTitle: 'What does Auto-Reply do?',
    replyInfoSummary: 'Automatically replies or reacts with an emoji when someone messages you.',
    replyInfoPoint1: 'Apply each rule to All Chats, a Specific Contact, a Specific Group, or a specific Member inside a Group.',
    replyInfoPoint2: 'Send a custom reply on matching keywords (like hi, hello, price) or auto-react with an emoji on every message—even in admin-only groups.',
    replyInfoPoint3: 'Turn on "Add AI in this rule" inside any reply rule to let Gemini answer that specific contact, group, or keyword using your custom instructions.',
    fwdInfoTitle: 'What does Auto-Forward do?',
    fwdInfoSummary: 'Automatically copies incoming messages from one chat and forwards them to other chats.',
    fwdInfoPoint1: 'Step 1: Choose the Source contact or group whose messages you want to forward.',
    fwdInfoPoint2: 'Step 2: Pick up to 5 target contacts or groups (or both mixed) where those messages should be delivered.',
    fwdInfoPoint3: 'Messages forward safely with a 2–4s typing pause and anti-ban rate limits. Toggle any rule ON or OFF anytime.',

    matchAllMessages: 'All Messages',
    matchAllMessagesHint: 'Replies automatically to every incoming message in this target—no keyword needed. Keyword rules at the same target take priority.',
    matchContainsHint: 'Replies when the incoming message contains any of these words (comma-separated, e.g., hi, hello, price).',
    matchExactHint: 'Replies only when the incoming message matches one of these words exactly.',
    badgeAllMessageReply: 'All Messages Reply',
    actionReplyHeadingLabel: 'Message Reply (Contains / All Messages)',

    fwdStep3Heading: 'Step 3 — Which Messages to Forward',
    fwdStep3Sub: 'Forward every message or only specific messages (such as greetings or keywords).',
    fwdFilterAll: 'All Messages',
    fwdFilterGreetings: 'Greetings Only',
    fwdFilterContains: 'Contains Keyword',
    fwdFilterExact: 'Exact Match',
    fwdFilterKeywordsLabel: 'Filter keywords (comma-separated)',
    fwdFilterGreetingsLabel: 'Greeting words matched (editable)',
    fwdFilterKeywordsPlaceholder: 'e.g. good morning, hi, hello, namaste',
    fwdFilterPresetGreetings: '+ Greetings',
    fwdFilterResetGreetings: 'Reset Defaults',
    fwdFilterAllHint: 'Forwards every incoming text message from the selected source.',
    fwdFilterGreetingsHint: 'Forwards only greeting messages (uses smart word matching so "hi" won\'t match "this" or "gm" won\'t match "gmail").',
    fwdFilterContainsHint: 'Forwards only messages that contain any of the words above (case-insensitive).',
    fwdFilterExactHint: 'Forwards only messages that match one of the words above exactly.',
    fwdFilterErrEmpty: 'Enter at least one filter keyword (or tap + Greetings), or select All Messages.',
    schedRepeatLabel: 'Repeat frequency',
    schedRepeatOnce: 'Only this time',
    schedRepeatDaily: 'Daily',
    schedRepeatWeekly: 'Weekly',
    schedRepeatMonthly: 'Monthly',
    schedRepeatYearly: 'Yearly',
    schedDailyTimeLabel: 'Daily send time',
    schedFirstSendLabel: 'First send date & time',
    schedDailyNextPrefix: 'Next send:',
    schedDailyToday: 'Today at',
    schedDailyTomorrow: 'Tomorrow at',
    schedDailyBadge: 'Daily',
    schedWeeklyBadge: 'Weekly',
    schedMonthlyBadge: 'Monthly',
    schedYearlyBadge: 'Yearly',
    schedOnceBadge: 'One time',
    schedWeeklyHint: 'Repeats automatically every week on',
    schedMonthlyHint: 'Repeats automatically every month on day',
    schedYearlyHint: 'Repeats automatically every year on',
    schedDailySaved: 'Daily scheduled message saved.',
    schedWeeklySaved: 'Weekly scheduled message saved.',
    schedMonthlySaved: 'Monthly scheduled message saved.',
    schedYearlySaved: 'Yearly scheduled message saved.',
    schedDailyErrTime: 'Choose a valid time (HH:MM).',
    schedLastSentPrefix: 'Last sent:',

    guestStartBtn: 'Start as Guest',
    guestStartHint: 'Try the full dashboard without signing in. Sign in anytime later to save & connect WhatsApp.',
    guestBadge: 'Guest Mode',
    guestStatStatus: 'Guest Mode',
    guestStatSub: 'Sign in to link',
    guestBannerText: 'You are in Guest Mode. Your schedules and rules are saved only on this device.',
    guestSignInBtn: 'Sign In & Save',
    guestConnectBtn: 'Connect WhatsApp',
    guestModalTitleConnect: 'Sign in to connect WhatsApp',
    guestModalDescConnect: 'Create a free account or sign in to link your WhatsApp number and run automations 24/7.',
    guestModalTitleReminder: 'Save your work to the cloud',
    guestModalDescReminder: 'item(s) created in Guest Mode. Sign in now so your rules stay synced and run automatically.',
    guestModalTitleSave: 'Sign in to unlock full sync',
    guestModalDescSave: 'Keep your schedules, auto-replies, and auto-forwards safely backed up and linked to WhatsApp.',
    guestAutoImportNote: 'Good news: everything you set up in Guest Mode will be imported automatically after you sign in.',
    guestEmailSignInBtn: 'Sign in with Email',
    guestKeepBrowsing: 'Continue as Guest for now',
    guestExitBtn: 'Exit Guest Mode',
    guestAccountLabel: 'Guest session (local only)',
    guestImportedNotice: 'Guest Mode items imported to your account.',

    addAiInRuleLabel: 'Add AI in this rule',
    addAiInRuleHint: 'Let Gemini AI generate the reply when this specific rule matches (uses your Gemini API key from AI Settings).',
    aiPromptLabel: 'Custom AI instructions / system prompt (optional)',
    aiPromptPlaceholder: 'e.g. Reply politely as a store assistant. Mention delivery takes 2–3 days and keep answers under 2 sentences.',
    aiRuleBadge: 'AI Rule',
    aiSettingsBtn: 'AI API Key & Settings',
    aiKeyReadyBadge: 'Key Saved',
    aiKeyMissingHint: 'No Gemini API key saved yet. Open "AI API Key & Settings" to add your key.',
    aiFallbackReplyLabel: 'Fallback reply message (optional when AI is ON)',
    aiFallbackReplyPlaceholder: 'Optional fallback sent if AI is unavailable or key is missing.',
    editAiPromptBtn: 'AI prompt',
    saveAiPromptBtn: 'Save prompt',
    aiErrorBannerTitle: 'AI Auto-Reply Notice',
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
    invalidPhoneError: 'कृपया कंट्री कोड सहित एक सही फ़ोन नंबर दर्ज करें (उदाहरण: 919876543210)।',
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
    statReplies: 'ऑटो-रिप्लाई नियम',
    statForwards: 'ऑटो-फॉरवर्ड नियम',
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
    keywordPlaceholder: 'जैसे hi, hello, hii',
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

    audienceHeading: 'ऑडियंस और ग्रुप टारगेटिंग',
    audienceSub: 'तय करें कि किन कॉन्टैक्ट्स और WhatsApp ग्रुप्स को ऑटो-रिप्लाई जाएगा।',
    modeEveryone: 'सभी चैट्स',
    modeSelected: 'सिर्फ़ चुने हुए',
    modeExclude: 'इनको छोड़कर सभी',
    allowGroupsLabel: 'ग्रुप्स की अनुमति दें',
    allowGroupsHint: 'पर्सनल चैट के साथ WhatsApp ग्रुप्स (@g.us) में भी रिप्लाई करें।',
    allowedListHeading: 'अनुमत कॉन्टैक्ट्स और ग्रुप्स',
    excludedListHeading: 'बहिष्कृत (Excluded) कॉन्टैक्ट्स और ग्रुप्स',
    targetInputPlaceholder: '+919876543210 या 1203630...@g.us',
    targetLabelInputPlaceholder: 'नाम (वैकल्पिक)',
    addTargetBtn: 'जोड़ें',
    pickFromRecentHeading: 'हाल के चैट्स से तुरंत जोड़ें',
    pickFromRecentEmpty: 'मैसेज आने या ग्रुप जुड़ने पर वे यहाँ दिखाई देंगे।',
    emptyAllowedList: 'अभी कोई कॉन्टैक्ट या ग्रुप नहीं चुना गया—कम से कम एक जोड़ें।',
    emptyExcludedList: 'अभी कोई कॉन्टैक्ट या ग्रुप बाहर नहीं किया गया है।',
    addedLabel: 'जुड़ा है',
    addLabel: 'जोड़ें',
    adminReactLabel: 'एडमिन-ओनली ग्रुप में ऑटो-रिएक्ट',
    adminReactHint: 'जिस ग्रुप में केवल एडमिन मैसेज भेज सकते हैं, वहाँ चुने हुए इमोजी से रिएक्ट करें।',
    customEmojiLabel: 'कस्टम इमोजी',
    cooldownLabel: 'प्रति चैट कूलडाउन',
    cooldownHint: 'एक ही चैट को दोबारा रिप्लाई करने से पहले का न्यूनतम अंतर।',
    secondsSuffix: 'सेकंड',
    aiHeading: 'AI सेटिंग्स (Gemini Key और डिफ़ॉल्ट)',
    aiSub: 'अपनी Gemini API Key और भाषा सेट करें। AI केवल उन्हीं नियमों में चलता है जहाँ "इस नियम में AI जोड़ें" चालू हो।',
    aiEnableLabel: 'AI ऑटो-रिप्लाई चालू करें',
    aiApiKeyLabel: 'आपकी Gemini API Key',
    aiApiKeyPlaceholder: 'अपनी Gemini API key पेस्ट करें',
    aiGetFreeKey: 'फ्री की प्राप्त करें',
    aiKeyPrivateNote: 'यह केवल आपके प्राइवेट अकाउंट में सुरक्षित रहती है। केवल उन्हीं नियमों में gemini-2.5-flash से जवाब बनता है जहाँ AI चालू किया गया है।',
    aiKnowledgeLabel: 'मेरी जानकारी / बिज़नेस नॉलेज बेस',
    aiKnowledgePlaceholder: 'जैसे: दुकान का समय सुबह 10 से रात 8 बजे (सोम–शनि)। पता: मेन मार्केट, जयपुर।',
    aiToneLabel: 'रिप्लाई टोन / भाषा',
    toneHinglish: 'Hinglish',
    toneHindi: 'हिंदी',
    toneEnglish: 'English',
    toneProfessional: 'विनम्र / प्रोफेशनल',
    saveSettingsBtn: 'ऑटो-रिप्लाई सेटिंग्स सेव करें',
    settingsSavedNotice: 'ऑटो-रिप्लाई सेटिंग्स सेव हो गईं।',
    targetListLimitError: 'हर लिस्ट में अधिकतम 50 कॉन्टैक्ट्स या ग्रुप्स जोड़े जा सकते हैं।',
    invalidTargetJidError: 'सही फ़ोन नंबर या Group JID (@s.whatsapp.net या @g.us) डालें।',
    aiNeedsFieldsWarning: 'नियमों में AI चालू करने से पहले यहाँ अपनी Gemini API Key जोड़ें।',

    setTimeAndMessageBtn: 'समय और मैसेज सेट करें',
    scheduleModalTitle: 'मैसेज शेड्यूल करें',
    targetNumberLabel: 'टारगेट नंबर',
    scheduleAddBtn: 'मैसेज शेड्यूल करें (जोड़ें)',
    keywordMultiHint: 'टिप: एक से ज़्यादा शब्दों को कॉमा से अलग करें (जैसे, hi, hello, hii)',
    matchesAnyPreview: 'इनमें से कोई भी मैच होने पर:',
    errKeywordEmpty: 'कम से कम एक कीवर्ड लिखें (ज़्यादा शब्दों के लिए कॉमा लगाएं)।',
    addAiBtn: 'AI API Key व सेटिंग्स',
    aiActiveBadge: 'Key सेव है',
    closeBtn: 'बंद करें',
    saveAiBtn: 'AI सेटिंग्स सेव करें',

    pickChatBtn: 'चैट / ग्रुप चुनें',
    pickChatModalTitle: 'कॉन्टैक्ट या ग्रुप चुनें',
    recipientPhoneOrGroupLabel: 'टारगेट फ़ोन नंबर या Group JID',
    recipientPhoneOrGroupHelper: 'एक फ़ोन नंबर (जैसे +919876543210) डालें या एक WhatsApp ग्रुप (@g.us) चुनें।',
    errInvalidPhoneOrGroup: 'कंट्री कोड सहित सही नंबर डालें या WhatsApp ग्रुप (@g.us) चुनें।',
    groupBadge: 'ग्रुप',
    contactBadge: 'कॉन्टैक्ट',
    noRecentChatsPicker: 'अभी कोई सिंक चैट या ग्रुप नहीं मिला। आने वाले मैसेज और ग्रुप अपने आप दिखाई देंगे।',
    searchChatsPlaceholder: 'कॉन्टैक्ट या ग्रुप खोजें...',
    partATargetHeading: 'भाग A — कहाँ लागू करें (टारगेट)',
    partBActionHeading: 'भाग B — क्या भेजें (एक्शन)',
    targetAllChats: 'सभी चैट्स',
    targetAllChatsDesc: 'कोई भी पर्सनल चैट',
    targetSpecificContact: 'खास कॉन्टैक्ट',
    targetSpecificGroup: 'खास ग्रुप',
    targetGroupMember: 'ग्रुप में खास मेंबर',
    selectGroupLabel: 'WhatsApp ग्रुप चुनें',
    selectContactLabel: 'कॉन्टैक्ट चुनें',
    selectMemberLabel: 'ग्रुप का मेंबर चुनें',
    loadParticipantsBtn: 'मेंबर लोड करें',
    loadingParticipants: 'मेंबर लोड हो रहे हैं...',
    noParticipantsHint: 'मेंबर लोड करने के लिए बटन दबाएं या नीचे नंबर लिखें।',
    orEnterPhoneManual: 'या फ़ोन नंबर / JID मैन्युअल डालें',
    actionKeywordReply: 'कीवर्ड रिप्लाई',
    actionAutoReact: 'ऑटो-रिएक्ट (इमोजी)',
    reactAnyMessageHint: 'इस टारगेट के हर नए मैसेज पर चुने हुए इमोजी से रिएक्ट करता है—एडमिन-ओनली ग्रुप में भी काम करता है।',
    chooseReactionEmoji: 'रिएक्शन इमोजी',
    badgeAllChats: 'सभी चैट्स',
    badgeContact: 'कॉन्टैक्ट',
    badgeGroup: 'ग्रुप',
    badgeMemberIn: 'मेंबर:',
    badgeReact: 'रिएक्ट',
    badgeKeywordReply: 'कीवर्ड रिप्लाई',
    errPickContact: 'एक कॉन्टैक्ट चुनें या सही फ़ोन नंबर डालें।',
    errPickGroup: 'एक WhatsApp ग्रुप (@g.us) चुनें।',
    errPickMember: 'ग्रुप का एक मेंबर चुनें या उसका नंबर डालें।',
    createRuleBtn: 'ऑटो-रिप्लाई नियम बनाएं',
    adminBadge: 'एडमिन',
    cooldownCompactLabel: 'प्रति चैट कूलडाउन',
    allFilter: 'सभी',
    groupsFilter: 'ग्रुप',
    contactsFilter: 'कॉन्टैक्ट',
    changeLabel: 'बदलें',
    selectedLabel: 'चुना हुआ',

    fwdStep1Heading: 'चरण 1 — किसका मैसेज फॉरवर्ड करें',
    fwdSourceFieldLabel: 'किसका मैसेज भेजना है (Source)',
    fwdSourcePlaceholder: 'फ़ोन नंबर, कॉन्टैक्ट JID या ग्रुप JID',
    fwdStep2Heading: 'चरण 2 — टारगेट चुनें (कहाँ भेजना है)',
    fwdTargetSectionLabel: 'कहाँ फॉरवर्ड करें (एक या ज़्यादा)',
    fwdSelectFromRecentBtn: 'हाल के चैट से चुनें',
    fwdMaxTargetsBadge: 'अकाउंट सुरक्षा के लिए प्रति नियम अधिकतम 5 टारगेट',
    fwdPickerContactsTab: 'कॉन्टैक्ट्स',
    fwdPickerGroupsTab: 'ग्रुप्स',
    fwdPickerTitleSource: 'सोर्स चैट चुनें',
    fwdPickerTitleTargets: 'टारगेट चैट चुनें',
    fwdPickerSubtitleSource: 'वह एक कॉन्टैक्ट या ग्रुप चुनें जिसके मैसेज फॉरवर्ड होंगे।',
    fwdPickerSubtitleTargets: 'दोनों टैब से मिलाकर अधिकतम 5 कॉन्टैक्ट्स या ग्रुप्स चुनें।',
    fwdApplyTargetsBtn: 'चुने हुए लागू करें',
    fwdMaxTargetsError: 'अकाउंट सुरक्षा के लिए प्रति नियम अधिकतम 5 टारगेट ही चुने जा सकते हैं।',
    fwdManualTargetPlaceholder: '+919876543210 या 1203630...@g.us',
    fwdManualTargetLabelPlaceholder: 'नाम (वैकल्पिक)',
    fwdAddManualTargetBtn: 'जोड़ें',
    fwdErrNoTargets: 'कम से कम एक सही टारगेट कॉन्टैक्ट या ग्रुप चुनें।',
    fwdErrTargetMatchesSource: 'सोर्स और टारगेट एक जैसे नहीं हो सकते (लूप सुरक्षा)।',
    fwdErrDuplicateTarget: 'यह टारगेट पहले से जुड़ा हुआ है।',
    fwdTargetsSelectedCount: 'चुने गए',
    fwdNoContactsYet: 'अभी कोई हाल का पर्सनल कॉन्टैक्ट नहीं मिला।',
    fwdNoGroupsYet: 'अभी कोई हाल का WhatsApp ग्रुप नहीं मिला।',
    fwdClearSource: 'हटाएं',
    fwdLimitReachedHint: 'सीमा पूरी (5 / 5)',
    fwdRoutesEmptyDesc: 'ऊपर से एक सोर्स चैट और अधिकतम 5 टारगेट कॉन्टैक्ट्स या ग्रुप्स चुनें।',
    fwdTargetBadgeCount: 'टारगेट',

    statActiveSub: 'चालू',
    statSentShort: 'भेजे गए',
    statForwardedShort: 'फॉरवर्ड हुए',
    featureInfoBtn: 'यह क्या काम करता है?',
    schedInfoTitle: 'मैसेज शेड्यूल क्या काम करता है?',
    schedInfoSummary: 'यह आपके चुने हुए तारीख और समय पर मैसेज अपने आप भेज देता है।',
    schedInfoPoint1: 'एक फ़ोन नंबर डालें या Recent Chats से कोई भी WhatsApp ग्रुप चुनें।',
    schedInfoPoint2: 'आने वाली तारीख-समय चुनें और अपना रिमाइंडर या फॉलो-अप मैसेज लिखें।',
    schedInfoPoint3: 'यह टैब बंद होने पर भी तय समय पर मैसेज अपने आप भेज देता है—रिमाइंडर, विश या ग्रुप अपडेट के लिए बढ़िया है।',
    replyInfoTitle: 'ऑटो-रिप्लाई क्या काम करता है?',
    replyInfoSummary: 'जब कोई आपको मैसेज भेजता है तो यह अपने आप जवाब या इमोजी रिएक्शन भेजता है।',
    replyInfoPoint1: 'हर नियम को सभी चैट, किसी खास कॉन्टैक्ट, किसी खास ग्रुप, या ग्रुप के खास मेंबर पर लगा सकते हैं।',
    replyInfoPoint2: 'कीवर्ड (जैसे hi, hello, price) मैच होने पर ऑटो जवाब भेजें या एडमिन-ओनली ग्रुप में भी हर मैसेज पर इमोजी रिएक्ट करें।',
    replyInfoPoint3: 'किसी भी रिप्लाई नियम के अंदर "इस नियम में AI जोड़ें" चालू करें ताकि केवल उसी नियम के लिए Gemini कस्टम निर्देशों से जवाब दे।',
    fwdInfoTitle: 'ऑटो-फॉरवर्ड क्या काम करता है?',
    fwdInfoSummary: 'यह एक चैट पर आने वाले मैसेज को अपने आप दूसरे चुने हुए चैट्स में भेज देता है।',
    fwdInfoPoint1: 'चरण 1: वह Source कॉन्टैक्ट या ग्रुप चुनें जिसके मैसेज आगे भेजने हैं।',
    fwdInfoPoint2: 'चरण 2: अधिकतम 5 Target कॉन्टैक्ट्स या ग्रुप्स चुनें जहाँ मैसेज फॉरवर्ड करने हैं।',
    fwdInfoPoint3: 'सभी मैसेज 2–4 सेकंड टाइपिंग पॉज़ और एंटी-बैन लिमिट के साथ सुरक्षित रूप से फॉरवर्ड होते हैं। नियम को कभी भी ON/OFF कर सकते हैं।',

    matchAllMessages: 'सभी मैसेज',
    matchAllMessagesHint: 'इस टारगेट में आने वाले हर नए मैसेज का अपने आप जवाब जाएगा—कीवर्ड लिखने की ज़रूरत नहीं। उसी टारगेट के कीवर्ड नियम पहले चलते हैं।',
    matchContainsHint: 'जब मैसेज के अंदर इनमें से कोई भी शब्द शामिल हो (कॉमा से अलग करें, जैसे: hi, hello, price)।',
    matchExactHint: 'केवल तभी जवाब जाएगा जब पूरा मैसेज इनमें से किसी शब्द से बिल्कुल मेल खाए।',
    badgeAllMessageReply: 'सभी मैसेज रिप्लाई',
    actionReplyHeadingLabel: 'मैसेज रिप्लाई (Contains / सभी मैसेज)',

    fwdStep3Heading: 'चरण 3 — कौन से मैसेज फॉरवर्ड करें',
    fwdStep3Sub: 'सभी मैसेज फॉरवर्ड करें या सिर्फ़ चुने हुए मैसेज (जैसे greetings या कोई खास शब्द)।',
    fwdFilterAll: 'सभी मैसेज',
    fwdFilterGreetings: 'सिर्फ़ Greetings',
    fwdFilterContains: 'कीवर्ड शामिल हो',
    fwdFilterExact: 'सटीक मैच',
    fwdFilterKeywordsLabel: 'फ़िल्टर कीवर्ड (कॉमा से अलग करें)',
    fwdFilterGreetingsLabel: 'Greeting शब्द (बदल सकते हैं)',
    fwdFilterKeywordsPlaceholder: 'जैसे: good morning, hi, hello, namaste',
    fwdFilterPresetGreetings: '+ Greetings',
    fwdFilterResetGreetings: 'डिफ़ॉल्ट वापस लाएं',
    fwdFilterAllHint: 'चुने हुए सोर्स से आने वाले हर टेक्स्ट मैसेज को फॉरवर्ड करेगा।',
    fwdFilterGreetingsHint: 'केवल greeting मैसेज फॉरवर्ड होंगे (स्मार्ट वर्ड मैचिंग से "hi" या "gm" सामान्य शब्दों में गलत ट्रिगर नहीं होते)।',
    fwdFilterContainsHint: 'केवल वही मैसेज फॉरवर्ड होंगे जिनमें ऊपर दिया गया कोई शब्द शामिल हो।',
    fwdFilterExactHint: 'केवल वही मैसेज फॉरवर्ड होंगे जो ऊपर दिए शब्द से बिल्कुल मेल खाएं।',
    fwdFilterErrEmpty: 'कम से कम एक फ़िल्टर कीवर्ड डालें (या + Greetings दबाएं), या सभी मैसेज चुनें।',
    schedRepeatLabel: 'कब और कितनी बार भेजें',
    schedRepeatOnce: 'सिर्फ़ एक बार',
    schedRepeatDaily: 'रोज़ाना (Daily)',
    schedRepeatWeekly: 'साप्ताहिक (Weekly)',
    schedRepeatMonthly: 'मासिक (Monthly)',
    schedRepeatYearly: 'वार्षिक (Yearly)',
    schedDailyTimeLabel: 'रोज़ भेजने का समय',
    schedFirstSendLabel: 'पहली बार भेजने की तारीख व समय',
    schedDailyNextPrefix: 'अगला मैसेज:',
    schedDailyToday: 'आज',
    schedDailyTomorrow: 'कल',
    schedDailyBadge: 'रोज़ाना',
    schedWeeklyBadge: 'साप्ताहिक',
    schedMonthlyBadge: 'मासिक',
    schedYearlyBadge: 'वार्षिक',
    schedOnceBadge: 'एक बार',
    schedWeeklyHint: 'हर हफ्ते अपने आप जाएगा:',
    schedMonthlyHint: 'हर महीने की इस तारीख को जाएगा:',
    schedYearlyHint: 'हर साल इस तारीख को जाएगा:',
    schedDailySaved: 'रोज़ाना का शेड्यूल मैसेज सेव हो गया।',
    schedWeeklySaved: 'साप्ताहिक (Weekly) शेड्यूल मैसेज सेव हो गया।',
    schedMonthlySaved: 'मासिक (Monthly) शेड्यूल मैसेज सेव हो गया।',
    schedYearlySaved: 'वार्षिक (Yearly) शेड्यूल मैसेज सेव हो गया।',
    schedDailyErrTime: 'सही समय (HH:MM) चुनें।',
    schedLastSentPrefix: 'पिछली बार भेजा गया:',

    guestStartBtn: 'गेस्ट के रूप में शुरू करें (Start as Guest)',
    guestStartHint: 'बिना लॉगिन किए पूरा डैशबोर्ड इस्तेमाल करें। बाद में कभी भी लॉगिन करके डेटा सेव और WhatsApp कनेक्ट करें।',
    guestBadge: 'गेस्ट मोड',
    guestStatStatus: 'गेस्ट मोड',
    guestStatSub: 'लिंक करने हेतु लॉगिन करें',
    guestBannerText: 'आप अभी गेस्ट मोड में हैं। आपके शेड्यूल और नियम केवल इसी डिवाइस पर सेव हैं।',
    guestSignInBtn: 'लॉगिन करें और सेव करें',
    guestConnectBtn: 'WhatsApp कनेक्ट करें',
    guestModalTitleConnect: 'WhatsApp कनेक्ट करने के लिए लॉगिन करें',
    guestModalDescConnect: 'अपना WhatsApp नंबर लिंक करने और 24/7 ऑटोमेशन चलाने के लिए फ्री लॉगिन करें।',
    guestModalTitleReminder: 'अपना काम क्लाउड में सुरक्षित करें',
    guestModalDescReminder: 'आइटम गेस्ट मोड में सेव हैं। अभी लॉगिन करें ताकि आपके नियम सुरक्षित रहें और अपने आप चलें।',
    guestModalTitleSave: 'लॉगिन करके फुल सिंक चालू करें',
    guestModalDescSave: 'अपने शेड्यूल, ऑटो-रिप्लाई और ऑटो-फॉरवर्ड नियमों को सुरक्षित सेव करें और WhatsApp से जोड़ें।',
    guestAutoImportNote: 'बढ़िया बात: आपने गेस्ट मोड में जो भी बनाया है, लॉगिन करते ही वह आपके अकाउंट में अपने आप आ जाएगा।',
    guestEmailSignInBtn: 'ईमेल से लॉगिन करें',
    guestKeepBrowsing: 'अभी गेस्ट मोड में जारी रखें',
    guestExitBtn: 'गेस्ट मोड से बाहर निकलें',
    guestAccountLabel: 'गेस्ट सेशन (सिर्फ़ लोकल)',
    guestImportedNotice: 'गेस्ट मोड के नियम आपके अकाउंट में सफलतापूर्वक इम्पोर्ट हो गए।',

    addAiInRuleLabel: 'इस नियम में AI जोड़ें (Add AI in this rule)',
    addAiInRuleHint: 'जब यह खास नियम मैच हो तब Gemini AI से जवाब भेजें (AI सेटिंग्स की आपकी API Key उपयोग होगी)।',
    aiPromptLabel: 'कस्टम AI निर्देश / सिस्टम प्रॉम्प्ट (वैकल्पिक)',
    aiPromptPlaceholder: 'जैसे: स्टोर असिस्टेंट की तरह विनम्र जवाब दें। डिलीवरी में 2–3 दिन लगते हैं, जवाब 2 लाइन में रखें।',
    aiRuleBadge: 'AI नियम',
    aiSettingsBtn: 'AI API Key व सेटिंग्स',
    aiKeyReadyBadge: 'Key सेव है',
    aiKeyMissingHint: 'अभी Gemini API Key सेव नहीं है। अपनी Key जोड़ने के लिए "AI API Key व सेटिंग्स" खोलें।',
    aiFallbackReplyLabel: 'फ़ॉलबैक रिप्लाई मैसेज (AI चालू होने पर वैकल्पिक)',
    aiFallbackReplyPlaceholder: 'AI उपलब्ध न होने या Key गलत होने पर भेजा जाने वाला वैकल्पिक मैसेज।',
    editAiPromptBtn: 'AI प्रॉम्प्ट',
    saveAiPromptBtn: 'प्रॉम्प्ट सेव करें',
    aiErrorBannerTitle: 'AI ऑटो-रिप्लाई सूचना',
  },
};
