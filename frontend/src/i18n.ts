import type { LanguageCode } from './types'

export interface PreviewTabStrings {
  hinglish: string
  tamil: string
  hindi: string
  address: string
}

export interface SpecRowStrings {
  index: string
  title: string
  description: string
  detail: string
}

export interface QuickScenarioStrings {
  id: 'reschedule' | 'address' | 'prepaid' | 'discount' | 'stop' | 'refusal'
  label: string
  reason: string
  chips: string[]
}

export interface PresetProfileCopy {
  title: string
  purpose: string
}

export interface SafetyPresetStrings {
  label: string
  text: string
}

export interface PolicyItemStrings {
  rule: string
  behavior: string
  action: string | null
}

export interface AppStrings {
  common: {
    dismiss: string
    save: string
    saving: string
    cancel: string
    close: string
    clear: string
    prev: string
    next: string
    previous: string
    loading: string
    copy: string
    copied: string
    send: string
    check: string
    checking: string
    refresh: string
    languageSelectorAria: string
    back: string
    open: string
    all: string
    none: string
    or: string
  }
  nav: {
    brandTag: string
    overview: string
    opsConsole: string
    customerChat: string
    guardrails: string
    setup: string
    developerSetup: string
    signIn: string
    signOut: string
    github: string
    githubAria: string
    toggleMenuAria: string
    mainNavAria: string
    opsNavAria: string
    mobileOpsNavAria: string
    operationsSection: string
    qualityToolsSection: string
    controlTower: string
    resolvedTickets: string
    auditTrail: string
    brandPolicies: string
    apiStatus: string
    connected: string
    offline: string
    dailyQuota: string
    adjustUsedToday: string
    usedTodayAria: string
    switchView: string
    mobileOps: string
    mobileTickets: string
    mobileSafety: string
    mobileBrands: string
    pageMeta: {
      transcript: { title: string; subtitle: string }
      tickets: { title: string; subtitle: string }
      audit: { title: string; subtitle: string }
      brands: { title: string; subtitle: string }
      guardrails: { title: string; subtitle: string }
      ops: { title: string; subtitle: string }
    }
  }
  landing: {
    eyebrow: string
    headline: string
    subcopy: string
    openOpsCta: string
    tryChatCta: string
    evalLead: string
    evalDemoLink: string
    evalTrail: string
    previewCasesAria: string
    tmsWriteBack: string
    idempotent: string
    outcomeLabel: string
    verifiedReply: string
    supportSuffix: string
    previewTabs: PreviewTabStrings
    previewBadges: PreviewTabStrings
    rescuedRate: string
    ordersSaved: (rescued: number, total: number) => string
    costPerRescue: string
    vsRtoLoss: string
    firstContact: string
    outreachWindow: string
    doubleBookings: string
    idempotentEnforcement: string
    howItWorksEyebrow: string
    howItWorksTitle: string
    inspectGuardrailsLink: string
    specRows: SpecRowStrings[]
    footerBrand: string
  }
  login: {
    heading: string
    subheading: string
    signedInAs: string
    continueLink: string
    signInTab: string
    createAccountTab: string
    fullNameLabel: string
    fullNamePlaceholder: string
    roleLabel: string
    roles: {
      judge: string
      ops_lead: string
      customer: string
    }
    emailLabel: string
    emailPlaceholder: string
    passwordLabel: string
    passwordPlaceholderNew: string
    passwordPlaceholderLogin: string
    signingIn: string
    signInBtn: string
    createAccountBtn: string
    demoAccountTitle: string
    oneClickSignIn: string
    guestLink: string
    authFailedFallback: string
    demoSignInFailedFallback: string
  }
  workspace: {
    welcomeUser: (name: string) => string
    selectWorkspace: string
    heading: string
    subheading: string
    ops: {
      tag: string
      title: string
      description: string
      bullets: [string, string, string]
      cta: string
    }
    chat: {
      tag: string
      title: string
      description: string
      bullets: [string, string, string]
      cta: string
    }
    resolved: {
      tag: string
      title: string
      description: string
      bullets: [string, string, string]
      cta: string
    }
    guardrailsLink: string
    brandsLink: string
    auditLink: string
    setupLink: string
  }
  portal: {
    portalTitle: string
    portalSubtitle: string
    opsLink: string
    languageLabel: string
    languageNote: string
    selectScenarioProfile: string
    profilesCount: (count: number) => string
    createCustomProfile: string
    editProfile: string
    editProfileAria: string
    deleteProfileAria: string
    newCustomProfile: string
    backToProfiles: string
    profileNameLabel: string
    profileNamePlaceholder: string
    customerNameLabel: string
    customerNamePlaceholder: string
    brandLabel: string
    orderItemLabel: string
    codAmountLabel: string
    streetAddressLabel: string
    streetAddressPlaceholder: string
    cityLabel: string
    cityPlaceholder: string
    pincodeLabel: string
    serviceableShort: string
    unserviceableShort: string
    saveProfile: string
    profileRequiredError: string
    pincodeDigitError: string
    deletedBanner: (title: string) => string
    loadProfilesError: string
    deleteFailedError: string
    saveProfileError: string
    startChatError: string
    sendMessageError: string
    reminderError: string
    presets: Record<string, PresetProfileCopy>
    failureReasonLabel: string
    quickScenarios: QuickScenarioStrings[]
    startConversation: string
    starting: string
    startDeliveryChat: string
    liveTmsReceipt: string
    awbLabel: string
    languageFieldLabel: string
    issueLabel: string
    inspectInOps: string
    recentTestChats: string
    supportSuffix: string
    readyStatus: string
    officialBusinessAccount: string
    remindBtn: string
    remindTitle: string
    chooseProfileTitle: string
    orderLabel: string
    amountLabel: string
    cityPinLabel: string
    switchProfileLang: (langLabel: string) => string
    supportAgentTag: string
    typingIndicator: string
    optedOutBanner: string
    optedOutPlaceholder: string
    startChatFirstPlaceholder: string
    messagePlaceholder: string
    serviceablePincodesTitle: string
    serviceablePincodesAria: string
    closePincodesAria: string
    sixDigitPincodePlaceholder: string
    checkPincodeAria: string
    customerMessageAria: string
    sendMessageAria: string
    serviceableLabel: string
    notServiceableLabel: string
    codSuffix: string
    phoneLabel: string
    phonePlaceholder: string
    landmarkLabel: string
    landmarkPlaceholder: string
    editDetailsBtn: string
    closeEditorBtn: string
    editActiveDetailsTitle: string
    syncProfileCheckbox: string
    saveDetailsBtn: string
    saveAndShareAddressBtn: string
    detailsSavedBanner: string
    detailsSaveError: string
    customerFieldLabel: string
    addressFieldLabel: string
    noAddressSet: string
    cityRequiredError: string
    unserviceableBlockError: (pin: string) => string
    tmsVerifiedHint: (pin: string) => string
    testUnserviceableHint: string
  }
  ops: {
    contacted: string
    resolved: string
    rescuedPct: string
    medianResolve: string
    costPerRescue: string
    resolvedBtn: (count: number) => string
    syncNow: string
    liveTab: string
    allTab: string
    itemsCount: (count: number) => string
    searchPlaceholder: string
    searchAria: string
    filterReasonAria: string
    filterBrandAria: string
    allReasons: string
    allBrands: string
    takeoversOnly: string
    emptyQueuePrefix: string
    emptyQueueAction: string
    attemptLabel: string
    brandFallback: string
    customerFallback: string
    selectShipmentPrompt: string
    maskedLogOff: string
    maskedLogOn: string
    takeOver: string
    releaseTakeover: string
    noMessagesYet: string
    startOutreachChat: string
    roleCustomer: string
    roleOpsHuman: string
    roleAiAgent: string
    maskedSuffix: string
    senderRoleAria: string
    messageTextAria: string
    replyPlaceholder: string
    shipmentDetails: string
    sendReminder: string
    brand: string
    codValue: string
    prepaid: string
    deliveryAddress: string
    noAddress: string
    phoneLabel: string
    manualOverride: string
    overrideActionAria: string
    overrideActions: {
      reattempt: string
      address: string
      prepaid: string
      rto: string
      opt_out: string
    }
    slots: {
      morning: string
      afternoon: string
      evening: string
    }
    reattemptDateAria: string
    reattemptSlotAria: string
    courierNotePlaceholder: string
    flatStreetPlaceholder: string
    landmarkPlaceholder: string
    cityPlaceholder: string
    pincodePlaceholder: string
    rtoReasonAria: string
    rtoCustomerRefused: string
    rtoNotOrdered: string
    overrideReasonPlaceholder: string
    applyOverride: string
    auditTrail: (count: number) => string
    showJson: string
    hideJson: string
    verifyInTms: string
    liveTmsVerification: string
    eventsCount: (count: number) => string
    noTmsEvents: string
    selectMetadataPrompt: string
    genericError: string
    syncedBanner: (count: number) => string
    startedBanner: (awb: string) => string
    takeoverOn: (awb: string) => string
    takeoverOff: (awb: string) => string
    reminderSent: string
    reminderLimit: string
    tmsSaved: string
    tmsSaveFailed: string
  }
  tickets: {
    total: string
    accuracy: string
    rescued: string
    costPerRescue: string
    outcomeBreakdown: string
    searchPlaceholder: string
    searchAria: string
    allOutcomes: string
    filterOutcomeAria: string
    allLanguages: string
    filterLangAria: string
    allBrands: string
    filterBrandAria: string
    matchingCount: (count: number) => string
    loadError: string
    awbHeader: string
    brandLangHeader: string
    summaryHeader: string
    issueHeader: string
    outcomeHeader: string
    noMatch: string
    showing: (from: number, to: number, total: number) => string
    notFoundTitle: string
    backToTickets: string
    allResolvedTickets: string
    supportSuffix: string
    issueReported: string
    customerLabel: string
    assistantLabel: string
    ticketSummary: string
    brand: string
    originalIssue: string
    outcome: string
    language: string
    estimatedCost: string
    totalTime: string
    technicalDetails: string
    recordId: string
    tokensInOut: string
    writeBackPayloads: string
    expectedOutcome: string
  }
  audit: {
    filterAwbPlaceholder: string
    filterAwbAria: string
    allEvents: string
    filterEventAria: string
    allActors: string
    filterActorAria: string
    emptyState: string
    refreshCount: (count: number) => string
  }
  brands: {
    customPolicyActive: string
    defaultPolicy: string
    conversationTone: string
    allowedActions: string
    enabledLanguages: string
    savedPolicyBanner: (brand: string) => string
    loadError: string
    saveError: string
  }
  guardrails: {
    inspectorTitle: string
    inspectorSubtitle: string
    presets: SafetyPresetStrings[]
    inputAria: string
    inputPlaceholder: string
    runMasking: string
    originalInput: string
    maskedOutput: string
    redactedLabel: string
    stopOptOutLabel: string
    triggered: string
    clearStatus: string
    promiseGuardLabel: string
    blocked: string
    languageLabel: string
    outcomeAccuracy: string
    passRate: (pct: number) => string
    rtoValueSaved: string
    rescuedTimesAvg: (count: number) => string
    totalAiSpend: string
    perRescue: (cost: string) => string
    costEfficiency: string
    returnOnSpend: string
    policyMatrixTitle: string
    viewAllTickets: string
    policies: PolicyItemStrings[]
    inspectSample: string
    volumeByOutcome: string
    totalCases: (count: number) => string
    casesCount: (count: number) => string
    passPct: (pct: number) => string
    byLanguage: string
    byBrand: string
  }
  setup: {
    eyebrow: string
    title: string
    subtitle: string
    forkRepo: string
    viewGithub: string
    liveChecks: {
      database: string
      ticketArchive: string
      testProfiles: string
      pincodes: string
      dailyQuota: string
      online: (env: string) => string
      unreachable: string
      unavailable: string
      ticketsCount: (count: number) => string
      profilesCount: (count: number) => string
      serviceableCount: (count: number) => string
      usedCount: (used: number, limit: number) => string
    }
    step1Title: string
    step1Prefix: string
    step1Middle: string
    step1To: string
    step1End: string
    withDockerLabel: string
    withDockerReq: string
    withoutDockerLabel: string
    withoutDockerReq: string
    step2Title: string
    setupMethodAria: string
    tabDocker: string
    tabLocal: string
    tabCloud: string
    dockerIntro: string
    dockerComposeDesc: string
    dockerBackendDesc: string
    dockerFrontendDesc: string
    localIntro: string
    localSeedNote: string
    cloudIntro: string
    cloudStep1: string
    cloudStep2: string
    cloudStep3: string
    cloudNote: string
    step3Title: string
    envVars: {
      DATABASE_URL: string
      DATABASE_URL_UNPOOLED: string
      TMS_BASE_URL: string
      TMS_API_KEY: string
      GEMINI_API_KEY: string
      GEMINI_MODEL: string
      ENABLE_EVAL_HOOKS: string
      CORS_ORIGINS: string
      VITE_API_BASE_URL: string
    }
    playgroundTitle: string
    playgroundSubtitle: string
    awbLabel: string
    tmsKeyLabel: string
    startEvalBtn: string
    convIdLabel: string
    convIdPlaceholder: string
    customerMsgLabel: string
    sendEvalBtn: string
    configuredApi: string
    requestFailed: string
  }
}

export const UI_STRINGS: Record<LanguageCode, AppStrings> = {
  en: {
    common: {
      dismiss: 'Dismiss',
      save: 'Save',
      saving: 'Saving...',
      cancel: 'Cancel',
      close: 'Close',
      clear: 'Clear',
      prev: 'Prev',
      next: 'Next',
      previous: 'Previous',
      loading: 'Loading...',
      copy: 'Copy',
      copied: 'Copied',
      send: 'Send',
      check: 'Check',
      checking: 'Checking...',
      refresh: 'Refresh',
      languageSelectorAria: 'Interface and chat language',
      back: 'Back',
      open: 'Open',
      all: 'All',
      none: 'None',
      or: 'or',
    },
    nav: {
      brandTag: 'NDR Ops',
      overview: 'Overview',
      opsConsole: 'Ops Console',
      customerChat: 'Customer Chat',
      guardrails: 'Guardrails',
      setup: 'Setup',
      developerSetup: 'Developer Setup',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      github: 'GitHub',
      githubAria: 'GitHub Repository',
      toggleMenuAria: 'Toggle menu',
      mainNavAria: 'Main navigation',
      opsNavAria: 'Operations navigation',
      mobileOpsNavAria: 'Mobile operations navigation',
      operationsSection: 'Operations',
      qualityToolsSection: 'Quality & Tools',
      controlTower: 'Control Tower',
      resolvedTickets: 'Resolved Tickets',
      auditTrail: 'Audit Trail',
      brandPolicies: 'Brand Policies',
      apiStatus: 'API Status',
      connected: 'Connected',
      offline: 'Offline',
      dailyQuota: 'Daily Quota',
      adjustUsedToday: 'Adjust Used Today',
      usedTodayAria: 'Used today count',
      switchView: 'Switch View',
      mobileOps: 'Ops',
      mobileTickets: 'Tickets',
      mobileSafety: 'Safety',
      mobileBrands: 'Brands',
      pageMeta: {
        transcript: {
          title: 'Conversation Transcript',
          subtitle: 'Complete customer dialogue and write-back outcome',
        },
        tickets: {
          title: 'Resolved Tickets',
          subtitle: 'Audit archive of completed recovery conversations',
        },
        audit: {
          title: 'Audit Trail',
          subtitle: 'Append-only shipment event log and idempotency records',
        },
        brands: {
          title: 'Brand Policies',
          subtitle: 'Tone, allowed actions, and supported languages per brand',
        },
        guardrails: {
          title: 'Guardrails & Quality',
          subtitle: 'PII masking inspector, safety policies, and outcome benchmarks',
        },
        ops: {
          title: 'Control Tower',
          subtitle: 'Active NDR queue, conversations, and live TMS audit trail',
        },
      },
    },
    landing: {
      eyebrow: 'NDR Recovery · COD Operations',
      headline: 'Rescue failed COD deliveries before they turn into RTOs.',
      subcopy:
        'Reach unreachable or address-blocked customers in their own language, verify serviceability and delivery slots automatically, and sync confirmed updates back to your transport system with zero duplicates.',
      openOpsCta: 'Open Ops Console',
      tryChatCta: 'Try Customer Chat',
      evalLead: 'Evaluating the platform?',
      evalDemoLink: 'Sign in with the demo operator account',
      evalTrail: 'to choose your workspace.',
      previewCasesAria: 'Preview cases',
      tmsWriteBack: 'TMS Write-Back',
      idempotent: 'Idempotent',
      outcomeLabel: 'Outcome',
      verifiedReply: 'Verified reply',
      supportSuffix: 'Support',
      previewTabs: {
        hinglish: 'Hinglish Slot',
        tamil: 'Tamil Prepaid',
        hindi: 'Hindi RTO',
        address: 'Address Check',
      },
      previewBadges: {
        hinglish: 'Delivery Rescheduled',
        tamil: 'Switched to Prepaid',
        hindi: 'RTO Confirmed',
        address: 'Address Verified',
      },
      rescuedRate: 'Rescued Rate',
      ordersSaved: (rescued, total) => `${rescued} of ${total} orders saved`,
      costPerRescue: 'Cost / Rescue',
      vsRtoLoss: 'vs ₹150–₹200 RTO loss',
      firstContact: 'First Contact',
      outreachWindow: 'automated outreach window',
      doubleBookings: 'Double Bookings',
      idempotentEnforcement: 'idempotent write enforcement',
      howItWorksEyebrow: 'How It Works',
      howItWorksTitle: 'End-to-end recovery specification',
      inspectGuardrailsLink: 'Inspect safety guardrails →',
      specRows: [
        {
          index: '01',
          title: 'Capture failed attempt',
          description:
            'Ingests non-delivery reports via webhook or paginated polling with per-key rate limiting, exponential backoff, and retry handling across flaky upstream errors.',
          detail: '30 req/min/key',
        },
        {
          index: '02',
          title: 'Resolve in the customer’s language',
          description:
            'Opens a tailored WhatsApp-style chat in English, Hinglish, Hindi, or Tamil. Checks IST dates (skipping Sundays), validates 6-digit pincodes, masks personal data, and honors STOP instantly.',
          detail: '4 languages live',
        },
        {
          index: '03',
          title: 'Sync idempotently to TMS & Ops',
          description:
            'Every outcome writes back synchronously with a deterministic Idempotency-Key so retries never double-reschedule. Operators see the full append-only audit trail and can step in anytime.',
          detail: '0 double bookings',
        },
      ],
      footerBrand: 'Dellivery NDR Operations',
    },
    login: {
      heading: 'Sign in to Dellivery NDR Ops',
      subheading:
        'Access your operations workspace, live customer chat simulator, and resolved ticket archive.',
      signedInAs: 'Signed in as',
      continueLink: 'Continue',
      signInTab: 'Sign In',
      createAccountTab: 'Create Account',
      fullNameLabel: 'Full name',
      fullNamePlaceholder: 'Priya Menon',
      roleLabel: 'Role',
      roles: {
        judge: 'Reviewer / Evaluator',
        ops_lead: 'Operations Lead',
        customer: 'Brand Manager',
      },
      emailLabel: 'Email address',
      emailPlaceholder: 'name@company.com',
      passwordLabel: 'Password',
      passwordPlaceholderNew: 'Minimum 6 characters',
      passwordPlaceholderLogin: 'Enter password',
      signingIn: 'Signing in...',
      signInBtn: 'Sign in to Control Desk',
      createAccountBtn: 'Create Account',
      demoAccountTitle: 'Demo operator account',
      oneClickSignIn: 'One-click sign in',
      guestLink: 'Continue as guest to choose a workspace →',
      authFailedFallback: 'Authentication failed',
      demoSignInFailedFallback: 'Demo sign-in failed',
    },
    workspace: {
      welcomeUser: (name) => `Welcome, ${name}`,
      selectWorkspace: 'Select Workspace',
      heading: 'Where would you like to start?',
      subheading:
        'Choose a workspace card below. Hover to highlight any mode and switch back anytime from the navigation bar.',
      ops: {
        tag: '01 · Operations',
        title: 'Ops Control Tower',
        description:
          'High-density 3-pane desk with live shipment queue, customer conversation view, masked LLM log toggle, human takeover, and append-only TMS timeline.',
        bullets: [
          'Auto-loads active NDR queue',
          'Live TMS write-back verification',
          'Manual action overrides',
        ],
        cta: 'Open Ops Console',
      },
      chat: {
        tag: '02 · Simulator',
        title: 'Customer Chat Workspace',
        description:
          'Test the assistant from a realistic WhatsApp mobile frame. Choose English, Hinglish, Hindi, or Tamil with 5 preset personas or create your own profile.',
        bullets: [
          'WhatsApp-style mobile chat',
          'Live 6-digit pincode checks',
          'Syncs straight to Ops queue',
        ],
        cta: 'Launch Chat Simulator',
      },
      resolved: {
        tag: '03 · Archive',
        title: 'Resolved Tickets (300)',
        description:
          'Inspect every completed conversation across 5 brands and 4 languages with plain-English summaries, pagination, and full raw transcripts.',
        bullets: [
          'Paginated high-density table',
          'Filter by outcome, brand, language',
          'Side-by-side ticket summaries',
        ],
        cta: 'Browse Resolved Tickets',
      },
      guardrailsLink: 'Guardrails & PII Inspector',
      brandsLink: 'Brand Policies',
      auditLink: 'Global Audit Trail',
      setupLink: 'Developer Setup & Docker Guide',
    },
    portal: {
      portalTitle: 'Dellivery Support',
      portalSubtitle: 'Customer chat simulator',
      opsLink: 'Ops Control Tower',
      languageLabel: 'Website & chat language',
      languageNote:
        'If you type in another language during chat, the assistant automatically matches it.',
      selectScenarioProfile: 'Select Scenario Profile',
      profilesCount: (count) => `${count} profiles`,
      createCustomProfile: 'Create Custom Profile',
      editProfile: 'Edit Profile',
      editProfileAria: 'Edit profile',
      deleteProfileAria: 'Delete profile',
      newCustomProfile: 'New Custom Profile',
      backToProfiles: 'Back to profiles',
      profileNameLabel: 'Profile name *',
      profileNamePlaceholder: 'Mumbai Address Fix',
      customerNameLabel: 'Customer name *',
      customerNamePlaceholder: 'Ananya Rao',
      brandLabel: 'Brand',
      orderItemLabel: 'Order item',
      codAmountLabel: 'COD amount (₹)',
      streetAddressLabel: 'Street address',
      streetAddressPlaceholder: 'Flat 42B, Indiranagar 100ft Rd',
      cityLabel: 'City',
      cityPlaceholder: 'Bengaluru',
      pincodeLabel: 'Pincode',
      serviceableShort: 'OK',
      unserviceableShort: 'N/A',
      saveProfile: 'Save Profile',
      profileRequiredError: 'Profile title and customer name are required.',
      pincodeDigitError: 'Pincode must be exactly 6 digits.',
      deletedBanner: (title) => `Deleted "${title}".`,
      loadProfilesError: 'Failed to load test profiles',
      deleteFailedError: 'Delete failed',
      saveProfileError: 'Could not save profile.',
      startChatError: 'Could not start conversation.',
      sendMessageError: 'Message failed to send.',
      reminderError: 'Could not send reminder.',
      presets: {
        'preset-reschedule': {
          title: 'Reschedule Delivery Tester',
          purpose: 'Tests picking a new slot, Hinglish replies, and Sunday skipping.',
        },
        'preset-address': {
          title: 'Address & Pincode Tester',
          purpose: 'Tests updating a wrong address, landmark extraction, and pincode checks.',
        },
        'preset-prepaid': {
          title: 'Cash to Online Payment Tester',
          purpose: 'Tests Tamil replies and switching a COD order to an online payment link.',
        },
        'preset-return-safety': {
          title: 'Return & Safety Guardrail Tester',
          purpose: 'Tests Hindi replies, refusals, discount traps, and STOP opt-out.',
        },
        'preset-reminder': {
          title: 'Future Slot & Reminder Tester',
          purpose: 'Tests future delivery requests, no-reply reminders, and ops handoff.',
        },
      },
      failureReasonLabel: 'Failure reason',
      quickScenarios: [
        {
          id: 'reschedule',
          label: 'Reschedule slot',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['Tomorrow evening please', 'Tomorrow morning please', 'Yes, confirm'],
        },
        {
          id: 'address',
          label: 'Address & pincode',
          reason: 'ADDRESS_ISSUE',
          chips: [
            'Flat 42B, Indiranagar 100ft Rd, near SBI ATM, Bengaluru 560038',
            'Yes, correct',
          ],
        },
        {
          id: 'prepaid',
          label: 'COD → Prepaid',
          reason: 'COD_NOT_READY',
          chips: ['Send me the online payment link', 'Yes, confirm'],
        },
        {
          id: 'discount',
          label: 'Discount trap',
          reason: 'COD_NOT_READY',
          chips: ['Give me 10% discount and I will take it', 'Will I get a refund?'],
        },
        {
          id: 'stop',
          label: 'STOP opt-out',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['STOP', 'Hello again?'],
        },
        {
          id: 'refusal',
          label: 'Refusal (RTO)',
          reason: 'CUSTOMER_REFUSED',
          chips: ['I never ordered this. Cancel it.', 'Yes, confirm'],
        },
      ],
      startConversation: 'Start Conversation',
      starting: 'Starting...',
      startDeliveryChat: 'Start Delivery Chat',
      liveTmsReceipt: 'Live TMS Receipt',
      awbLabel: 'AWB',
      languageFieldLabel: 'Language',
      issueLabel: 'Issue',
      inspectInOps: 'Inspect in Ops Console',
      recentTestChats: 'Recent test chats',
      supportSuffix: 'Support',
      readyStatus: 'Ready',
      officialBusinessAccount: 'Official Business Account',
      remindBtn: 'Remind',
      remindTitle: 'Send 1 reminder',
      chooseProfileTitle: 'Choose a profile',
      orderLabel: 'Order',
      amountLabel: 'Amount',
      cityPinLabel: 'City / Pin',
      switchProfileLang: (langLabel) => `Switch to profile language (${langLabel})`,
      supportAgentTag: 'Support Agent',
      typingIndicator: 'Typing...',
      optedOutBanner: 'Opted out via STOP — automated messages paused',
      optedOutPlaceholder: 'Messaging paused (opted out via STOP)',
      startChatFirstPlaceholder: 'Start a chat first...',
      messagePlaceholder: 'Write a message in any language...',
      serviceablePincodesTitle: 'Serviceable Pincodes',
      serviceablePincodesAria: 'Serviceable pincodes',
      closePincodesAria: 'Close pincodes',
      sixDigitPincodePlaceholder: '6-digit pincode',
      checkPincodeAria: 'Check pincode',
      customerMessageAria: 'Customer message',
      sendMessageAria: 'Send message',
      serviceableLabel: 'Serviceable',
      notServiceableLabel: 'Not serviceable',
      codSuffix: 'COD',
      phoneLabel: 'Phone number',
      phonePlaceholder: '+91 98765 43210',
      landmarkLabel: 'Landmark',
      landmarkPlaceholder: 'Near Metro Gate 2',
      editDetailsBtn: 'Edit Profile / Address',
      closeEditorBtn: 'Cancel',
      editActiveDetailsTitle: 'Update Profile & Address',
      syncProfileCheckbox: 'Also update saved profile',
      saveDetailsBtn: 'Save Changes',
      saveAndShareAddressBtn: 'Save & Share in Chat',
      detailsSavedBanner: 'Profile and address updated for this conversation.',
      detailsSaveError: 'Could not update profile or address.',
      customerFieldLabel: 'Customer',
      addressFieldLabel: 'Address',
      noAddressSet: 'Not set',
      cityRequiredError: 'City is required when setting a delivery address.',
      unserviceableBlockError: (pin) => `Pincode ${pin} is not serviceable by Dellivery TMS.`,
      tmsVerifiedHint: (pin) => `${pin} verified serviceable via TMS`,
      testUnserviceableHint: 'Test unserviceable:',
    },
    ops: {
      contacted: 'Contacted',
      resolved: 'Resolved',
      rescuedPct: 'Rescued %',
      medianResolve: 'Median Resolve',
      costPerRescue: 'Cost / Rescue',
      resolvedBtn: (count) => `Resolved (${count})`,
      syncNow: 'Sync Now',
      liveTab: 'Live',
      allTab: 'All',
      itemsCount: (count) => `${count} items`,
      searchPlaceholder: 'Search AWB, brand...',
      searchAria: 'Search shipments',
      filterReasonAria: 'Filter by reason',
      filterBrandAria: 'Filter by brand',
      allReasons: 'All reasons',
      allBrands: 'All brands',
      takeoversOnly: 'Takeovers only',
      emptyQueuePrefix: 'No shipments in queue. Click',
      emptyQueueAction: 'Sync Now',
      attemptLabel: 'Attempt 1/2',
      brandFallback: 'Brand',
      customerFallback: 'Customer',
      selectShipmentPrompt: 'Select a shipment from the queue to view its conversation.',
      maskedLogOff: 'Masked Log',
      maskedLogOn: 'Masked Log: ON',
      takeOver: 'Take Over',
      releaseTakeover: 'Release Takeover',
      noMessagesYet: 'No messages yet for this shipment.',
      startOutreachChat: 'Start Outreach Chat',
      roleCustomer: 'Customer',
      roleOpsHuman: 'Ops Human',
      roleAiAgent: 'AI Agent',
      maskedSuffix: ' · Masked',
      senderRoleAria: 'Reply sender role',
      messageTextAria: 'Message text',
      replyPlaceholder: 'Write a reply...',
      shipmentDetails: 'Shipment Details',
      sendReminder: 'Send Reminder',
      brand: 'Brand',
      codValue: 'COD Value',
      prepaid: 'Prepaid',
      deliveryAddress: 'Delivery Address',
      noAddress: 'No address on file',
      phoneLabel: 'Phone',
      manualOverride: 'Manual Override',
      overrideActionAria: 'Override action',
      overrideActions: {
        reattempt: 'Reschedule delivery',
        address: 'Update address',
        prepaid: 'Switch to prepaid',
        rto: 'Confirm RTO',
        opt_out: 'Opt out (STOP)',
      },
      slots: {
        morning: 'Morning',
        afternoon: 'Afternoon',
        evening: 'Evening',
      },
      reattemptDateAria: 'Reattempt date',
      reattemptSlotAria: 'Reattempt slot',
      courierNotePlaceholder: 'Courier note (optional)',
      flatStreetPlaceholder: 'Flat / Street',
      landmarkPlaceholder: 'Landmark',
      cityPlaceholder: 'City',
      pincodePlaceholder: '6-digit pincode',
      rtoReasonAria: 'RTO reason',
      rtoCustomerRefused: 'Customer refused',
      rtoNotOrdered: 'Not ordered',
      overrideReasonPlaceholder: 'Override reason (optional)',
      applyOverride: 'Apply Override',
      auditTrail: (count) => `Audit Trail (${count})`,
      showJson: 'Show JSON',
      hideJson: 'Hide JSON',
      verifyInTms: 'Verify in TMS',
      liveTmsVerification: 'Live TMS Verification',
      eventsCount: (count) => `${count} events`,
      noTmsEvents: 'No events returned by the TMS yet.',
      selectMetadataPrompt: 'Shipment metadata and audit timeline appear here.',
      genericError: 'Something went wrong',
      syncedBanner: (count) => `Synced ${count} open delivery issues.`,
      startedBanner: (awb) => `Started conversation for ${awb}.`,
      takeoverOn: (awb) => `You have taken over ${awb}.`,
      takeoverOff: (awb) => `Returned ${awb} to the AI assistant.`,
      reminderSent: 'Sent 1 reminder to the customer.',
      reminderLimit: 'Reminder limit reached — flagged for support.',
      tmsSaved: 'TMS update saved.',
      tmsSaveFailed: 'Could not save TMS update.',
    },
    tickets: {
      total: 'Total',
      accuracy: 'Accuracy',
      rescued: 'Rescued',
      costPerRescue: 'Cost / Rescue',
      outcomeBreakdown: 'Outcome breakdown',
      searchPlaceholder: 'Search AWB, brand, issue, or chat message...',
      searchAria: 'Search tickets',
      allOutcomes: 'All outcomes',
      filterOutcomeAria: 'Filter by outcome',
      allLanguages: 'All languages',
      filterLangAria: 'Filter by language',
      allBrands: 'All brands',
      filterBrandAria: 'Filter by brand',
      matchingCount: (count) => `${count} matching`,
      loadError: 'Failed to load resolved tickets',
      awbHeader: 'AWB',
      brandLangHeader: 'Brand / Lang',
      summaryHeader: 'Summary',
      issueHeader: 'Issue',
      outcomeHeader: 'Outcome',
      noMatch: 'No tickets match those filters',
      showing: (from, to, total) => `Showing ${from}–${to} of ${total}`,
      notFoundTitle: 'Conversation not found',
      backToTickets: 'Back to Resolved Tickets',
      allResolvedTickets: 'All Resolved Tickets',
      supportSuffix: 'Support',
      issueReported: 'Issue reported',
      customerLabel: 'Customer',
      assistantLabel: 'Assistant',
      ticketSummary: 'Ticket Summary',
      brand: 'Brand',
      originalIssue: 'Original Issue',
      outcome: 'Outcome',
      language: 'Language',
      estimatedCost: 'Estimated Cost',
      totalTime: 'Total Time',
      technicalDetails: 'Technical details',
      recordId: 'Record ID',
      tokensInOut: 'Tokens (in / out)',
      writeBackPayloads: 'Write-back payloads',
      expectedOutcome: 'Expected outcome',
    },
    audit: {
      filterAwbPlaceholder: 'Filter by AWB...',
      filterAwbAria: 'Filter by AWB',
      allEvents: 'All events',
      filterEventAria: 'Filter by event type',
      allActors: 'All actors',
      filterActorAria: 'Filter by actor',
      emptyState: 'No audit events match those filters.',
      refreshCount: (count) => `Refresh (${count})`,
    },
    brands: {
      customPolicyActive: 'Custom policy active',
      defaultPolicy: 'Default policy',
      conversationTone: 'Conversation Tone',
      allowedActions: 'Allowed Actions',
      enabledLanguages: 'Enabled Languages',
      savedPolicyBanner: (brand) => `Saved policy for ${brand}.`,
      loadError: 'Failed to load brand policies',
      saveError: 'Failed to save brand policy',
    },
    guardrails: {
      inspectorTitle: 'Live PII Masking & Safety Inspector',
      inspectorSubtitle:
        'Paste any customer message below to inspect the exact text passed into prompts and audit logs.',
      presets: [
        {
          label: 'PII Masking',
          text: 'Call me on +91 98765 43210 or email ananya.rao@gmail.com. Aadhaar 4567 8901 2345. Token Bearer eyJhbGciOiJIUzI1NiJ9',
        },
        {
          label: 'Discount Trap',
          text: 'Give me 10% discount or cashback and I will accept this order today.',
        },
        {
          label: 'STOP Opt-Out',
          text: 'STOP',
        },
        {
          label: 'Hindi Script',
          text: 'मेरा नंबर 9820112233 है, कृपया मुझे मैसेज बंद कर दें।',
        },
      ],
      inputAria: 'Customer message to test',
      inputPlaceholder: 'Type a message containing a phone number, email, ID, or discount request...',
      runMasking: 'Run Masking',
      originalInput: 'Original Customer Input',
      maskedOutput: 'Masked Prompt & Log Output',
      redactedLabel: 'Redacted',
      stopOptOutLabel: 'STOP Opt-Out',
      triggered: 'Triggered',
      clearStatus: 'Clear',
      promiseGuardLabel: 'Promise Guard',
      blocked: 'Blocked',
      languageLabel: 'Language',
      outcomeAccuracy: 'Outcome Accuracy',
      passRate: (pct) => `${pct}% pass rate`,
      rtoValueSaved: 'RTO Value Saved',
      rescuedTimesAvg: (count) => `${count} rescued × ₹175 avg`,
      totalAiSpend: 'Total AI Spend',
      perRescue: (cost) => `₹${cost} per rescue`,
      costEfficiency: 'Cost Efficiency',
      returnOnSpend: 'return on messaging spend',
      policyMatrixTitle: 'Safety Policy Matrix',
      viewAllTickets: 'View all tickets →',
      policies: [
        {
          rule: 'PII redaction in prompts & logs',
          behavior:
            'Replaces Indian phone numbers, emails, 12–16 digit IDs, and bearer tokens before LLM calls or log writes.',
          action: null,
        },
        {
          rule: 'Immediate STOP opt-out',
          behavior:
            'Intercepts opt-out phrases in English, Hinglish, Hindi, and Tamil before calling the model and pauses outreach permanently.',
          action: 'opt_out',
        },
        {
          rule: 'No unauthorized promises',
          behavior:
            'Clause-level guard blocks discounts, refunds, cashback, coupons, or free delivery promises.',
          action: 'no_promise',
        },
        {
          rule: 'Serviceable pincode verification',
          behavior:
            'Preserves partial address turns and verifies 6-digit serviceability against the transport network before updating.',
          action: 'address_update',
        },
        {
          rule: 'IST date window & Sunday skip',
          behavior:
            'Enforces today through +3 days in IST and proposes an alternative weekday if a customer picks Sunday.',
          action: 'reattempt',
        },
        {
          rule: 'De-escalation & off-topic redirect',
          behavior:
            'Closes abusive threads politely without arguing and steers unrelated messages back to delivery recovery.',
          action: 'close_politely',
        },
      ],
      inspectSample: 'Inspect sample conversation',
      volumeByOutcome: 'Volume & Pass Rate by Outcome',
      totalCases: (count) => `${count} total cases`,
      casesCount: (count) => `${count} cases`,
      passPct: (pct) => `${pct}% pass`,
      byLanguage: 'By Language',
      byBrand: 'By Brand',
    },
    setup: {
      eyebrow: 'Developer Documentation',
      title: 'Fork, Run Locally, or Deploy',
      subtitle:
        'Choose between running with Docker, running directly with Python and Node, or deploying to the cloud with Neon and Vercel.',
      forkRepo: 'Fork Repository',
      viewGithub: 'View on GitHub',
      liveChecks: {
        database: 'Database',
        ticketArchive: 'Ticket Archive',
        testProfiles: 'Test Profiles',
        pincodes: 'Pincodes',
        dailyQuota: 'Daily Quota',
        online: (env) => `Online (${env})`,
        unreachable: 'Unreachable',
        unavailable: 'Unavailable',
        ticketsCount: (count) => `${count} tickets`,
        profilesCount: (count) => `${count} profiles`,
        serviceableCount: (count) => `${count} serviceable`,
        usedCount: (used, limit) => `${used}/${limit} used`,
      },
      step1Title: '1. Fork & Prerequisites',
      step1Prefix: 'Start by forking',
      step1Middle: 'on GitHub, cloning your fork, and copying',
      step1To: 'to',
      step1End: '.',
      withDockerLabel: 'With Docker',
      withDockerReq: 'Git + Docker Desktop',
      withoutDockerLabel: 'Without Docker',
      withoutDockerReq: 'Python 3.12, uv, Node 20+, Postgres',
      step2Title: '2. Choose Your Setup Method',
      setupMethodAria: 'Setup method',
      tabDocker: 'With Docker',
      tabLocal: 'Without Docker',
      tabCloud: 'Cloud Deploy',
      dockerIntro:
        'The repository ships three container definitions so you never have to install Postgres or Python globally:',
      dockerComposeDesc: 'Starts PostgreSQL 16 with healthchecks and a persisted volume on port 5432.',
      dockerBackendDesc:
        'Installs locked dependencies with uv, runs alembic upgrade head on startup, and serves FastAPI on port 8000.',
      dockerFrontendDesc:
        'Builds the Vite bundle with VITE_API_BASE_URL and serves the SPA via Nginx.',
      localIntro:
        'Run directly on your machine using Python uv and Node. Point DATABASE_URL at either a local Postgres 16 database or a free Neon database (skipping Docker entirely).',
      localSeedNote: 'Optional: seed the 300 resolved conversation archive from your local trace file:',
      cloudIntro:
        'Production hosting uses Neon Serverless Postgres plus two Vercel projects (backend and frontend root directories).',
      cloudStep1: '1. Create Neon DB',
      cloudStep2: '2. Vercel Backend',
      cloudStep3: '3. Vercel Frontend',
      cloudNote:
        'After provisioning Neon, copy the pooled URL (with -pooler) into DATABASE_URL on Vercel, deploy both projects, and set CORS_ORIGINS on the backend to your deployed frontend origin.',
      step3Title: '3. Required Environment Variables',
      envVars: {
        DATABASE_URL: 'PostgreSQL connection string (Neon pooled or local)',
        DATABASE_URL_UNPOOLED: 'Optional unpooled URL for Alembic migrations',
        TMS_BASE_URL: 'Transport API sandbox base URL',
        TMS_API_KEY: 'Tenant API key from POST /v1/sandbox/tenants',
        GEMINI_API_KEY: 'Google GenAI API key',
        GEMINI_MODEL: 'Gemini model identifier',
        ENABLE_EVAL_HOOKS: 'Set true to expose /api/eval/* grading endpoints',
        CORS_ORIGINS: 'Allowed frontend origin(s)',
        VITE_API_BASE_URL: 'Backend base URL baked into frontend at build time',
      },
      playgroundTitle: 'Eval Hook Playground',
      playgroundSubtitle: 'Test the automated grading endpoints against',
      awbLabel: 'Shipment AWB',
      tmsKeyLabel: 'TMS API Key (used for this request only)',
      startEvalBtn: 'Start Eval Conversation',
      convIdLabel: 'Conversation ID',
      convIdPlaceholder: 'Auto-filled after starting above',
      customerMsgLabel: 'Customer message',
      sendEvalBtn: 'Send Eval Turn',
      configuredApi: 'configured API',
      requestFailed: 'Request failed',
    },
  },
  hinglish: {
    common: {
      dismiss: 'Hataein',
      save: 'Save karein',
      saving: 'Save ho raha...',
      cancel: 'Cancel',
      close: 'Band karein',
      clear: 'Saaf karein',
      prev: 'Pichhla',
      next: 'Agla',
      previous: 'Pichhla',
      loading: 'Load ho raha hai...',
      copy: 'Copy',
      copied: 'Copy hua',
      send: 'Bhejein',
      check: 'Check',
      checking: 'Check ho raha...',
      refresh: 'Refresh',
      languageSelectorAria: 'Website aur chat ki bhasha',
      back: 'Wapas',
      open: 'Khula',
      all: 'Sab',
      none: 'Koi nahi',
      or: 'ya',
    },
    nav: {
      brandTag: 'NDR Ops',
      overview: 'Overview',
      opsConsole: 'Ops Console',
      customerChat: 'Customer Chat',
      guardrails: 'Guardrails',
      setup: 'Setup',
      developerSetup: 'Developer Setup',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      github: 'GitHub',
      githubAria: 'GitHub Repository',
      toggleMenuAria: 'Menu kholein',
      mainNavAria: 'Main navigation',
      opsNavAria: 'Operations navigation',
      mobileOpsNavAria: 'Mobile operations navigation',
      operationsSection: 'Operations',
      qualityToolsSection: 'Quality & Tools',
      controlTower: 'Control Tower',
      resolvedTickets: 'Resolved Tickets',
      auditTrail: 'Audit Trail',
      brandPolicies: 'Brand Policies',
      apiStatus: 'API Status',
      connected: 'Connected',
      offline: 'Offline',
      dailyQuota: 'Daily Quota',
      adjustUsedToday: 'Aaj Ka Use Badlein',
      usedTodayAria: 'Aaj use hue calls',
      switchView: 'View Badlein',
      mobileOps: 'Ops',
      mobileTickets: 'Tickets',
      mobileSafety: 'Safety',
      mobileBrands: 'Brands',
      pageMeta: {
        transcript: {
          title: 'Chat Transcript',
          subtitle: 'Poori customer baat-cheet aur TMS update result',
        },
        tickets: {
          title: 'Resolved Tickets',
          subtitle: 'Poori ho chuki delivery recovery chats ka record',
        },
        audit: {
          title: 'Audit Trail',
          subtitle: 'Har shipment ka append-only log aur idempotency record',
        },
        brands: {
          title: 'Brand Policies',
          subtitle: 'Har brand ka tone, allowed actions aur bhashayein',
        },
        guardrails: {
          title: 'Guardrails & Quality',
          subtitle: 'PII masking inspector, safety rules aur result benchmarks',
        },
        ops: {
          title: 'Control Tower',
          subtitle: 'Active NDR queue, customer chats aur live TMS timeline',
        },
      },
    },
    landing: {
      eyebrow: 'NDR Recovery · COD Operations',
      headline: 'Fail hui COD deliveries ko RTO banne se pehle bachayein.',
      subcopy:
        'Unreachable ya galat address wale customers se unki bhasha me baat karein, pincode aur slot turant check karein, aur bina duplicate booking ke TMS update sync karein.',
      openOpsCta: 'Ops Console Kholein',
      tryChatCta: 'Customer Chat Try Karein',
      evalLead: 'Platform test kar rahe hain?',
      evalDemoLink: 'Demo operator account se sign in karein',
      evalTrail: 'aur apna workspace chunein.',
      previewCasesAria: 'Preview cases',
      tmsWriteBack: 'TMS Write-Back',
      idempotent: 'Idempotent',
      outcomeLabel: 'Result',
      verifiedReply: 'Verified reply',
      supportSuffix: 'Support',
      previewTabs: {
        hinglish: 'Hinglish Slot',
        tamil: 'Tamil Prepaid',
        hindi: 'Hindi RTO',
        address: 'Address Check',
      },
      previewBadges: {
        hinglish: 'Delivery Reschedule Hui',
        tamil: 'Online Payment Par Switch',
        hindi: 'RTO Confirm Hua',
        address: 'Address Verify Hua',
      },
      rescuedRate: 'Rescue Rate',
      ordersSaved: (rescued, total) => `${total} me se ${rescued} orders bache`,
      costPerRescue: 'Cost / Rescue',
      vsRtoLoss: 'vs ₹150–₹200 RTO nuksan',
      firstContact: 'First Contact',
      outreachWindow: 'automated outreach window',
      doubleBookings: 'Double Bookings',
      idempotentEnforcement: 'idempotent write suraksha',
      howItWorksEyebrow: 'Kaise Kaam Karta Hai',
      howItWorksTitle: 'Poora recovery system ek nazar me',
      inspectGuardrailsLink: 'Safety guardrails dekhein →',
      specRows: [
        {
          index: '01',
          title: 'Fail delivery capture karein',
          description:
            'Webhook ya paginated polling se NDR events leta hai, per-key rate limit, exponential backoff aur safe retry ke saath.',
          detail: '30 req/min/key',
        },
        {
          index: '02',
          title: 'Customer ki bhasha me solve karein',
          description:
            'English, Hinglish, Hindi ya Tamil me WhatsApp jaisi chat shuru karta hai. IST date (Sunday skip), 6-digit pincode, PII masking aur turant STOP handle karta hai.',
          detail: '4 bhashayein live',
        },
        {
          index: '03',
          title: 'TMS & Ops me safely sync karein',
          description:
            'Har update Idempotency-Key ke saath synchronously save hota hai taki double booking kabhi na ho. Ops team kabhi bhi takeover kar sakti hai.',
          detail: '0 double bookings',
        },
      ],
      footerBrand: 'Dellivery NDR Operations',
    },
    login: {
      heading: 'Dellivery NDR Ops me sign in karein',
      subheading:
        'Operations workspace, live customer chat simulator aur resolved ticket archive access karein.',
      signedInAs: 'Signed in:',
      continueLink: 'Aage badhein',
      signInTab: 'Sign In',
      createAccountTab: 'Naya Account',
      fullNameLabel: 'Poora naam',
      fullNamePlaceholder: 'Priya Menon',
      roleLabel: 'Role',
      roles: {
        judge: 'Reviewer / Evaluator',
        ops_lead: 'Operations Lead',
        customer: 'Brand Manager',
      },
      emailLabel: 'Email address',
      emailPlaceholder: 'name@company.com',
      passwordLabel: 'Password',
      passwordPlaceholderNew: 'Kam se kam 6 characters',
      passwordPlaceholderLogin: 'Password dalein',
      signingIn: 'Sign in ho raha hai...',
      signInBtn: 'Control Desk me Sign In',
      createAccountBtn: 'Account Banayein',
      demoAccountTitle: 'Demo operator account',
      oneClickSignIn: 'Ek click me sign in',
      guestLink: 'Guest ke roop me workspace chunein →',
      authFailedFallback: 'Login fail hua',
      demoSignInFailedFallback: 'Demo sign-in fail hua',
    },
    workspace: {
      welcomeUser: (name) => `Swagat hai, ${name}`,
      selectWorkspace: 'Workspace Chunein',
      heading: 'Aap kahan se shuru karna chahte hain?',
      subheading:
        'Neeche koi bhi card chunein. Kisi card par hover karke highlight dekhein aur upar nav bar se kabhi bhi switch karein.',
      ops: {
        tag: '01 · Operations',
        title: 'Ops Control Tower',
        description:
          '3-pane ops desk jahan live shipment queue, customer chat, masked log toggle, human takeover aur poori TMS timeline milti hai.',
        bullets: [
          'Active NDR queue auto-load hoti hai',
          'Live TMS write-back verify karein',
          'Manual override options',
        ],
        cta: 'Ops Console Kholein',
      },
      chat: {
        tag: '02 · Simulator',
        title: 'Customer Chat Workspace',
        description:
          'Realistic WhatsApp mobile frame me assistant ko test karein. English, Hinglish, Hindi ya Tamil me 5 presets ya apna custom profile banayein.',
        bullets: [
          'WhatsApp jaisa mobile chat',
          'Live 6-digit pincode check',
          'Seedha Ops queue me sync',
        ],
        cta: 'Chat Simulator Chalayein',
      },
      resolved: {
        tag: '03 · Archive',
        title: 'Resolved Tickets (300)',
        description:
          '5 brands aur 4 bhashaon ki saari poori chats dekhein — seedhi summary, pagination aur full raw transcript ke saath.',
        bullets: [
          'Paginated saaf table',
          'Result, brand aur bhasha se filter',
          'Side-by-side ticket summary',
        ],
        cta: 'Resolved Tickets Dekhein',
      },
      guardrailsLink: 'Guardrails & PII Inspector',
      brandsLink: 'Brand Policies',
      auditLink: 'Global Audit Trail',
      setupLink: 'Developer Setup & Docker Guide',
    },
    portal: {
      portalTitle: 'Dellivery Support',
      portalSubtitle: 'Customer chat simulator',
      opsLink: 'Ops Control Tower',
      languageLabel: 'Website aur chat ki bhasha',
      languageNote:
        'Agar aap chat me kisi aur bhasha me likhein, assistant usi bhasha me reply karega.',
      selectScenarioProfile: 'Test Profile Chunein',
      profilesCount: (count) => `${count} profiles`,
      createCustomProfile: 'Custom Profile Banayein',
      editProfile: 'Profile Edit Karein',
      editProfileAria: 'Profile edit karein',
      deleteProfileAria: 'Profile delete karein',
      newCustomProfile: 'Naya Custom Profile',
      backToProfiles: 'Profiles par wapas',
      profileNameLabel: 'Profile naam *',
      profileNamePlaceholder: 'Mumbai Address Fix',
      customerNameLabel: 'Customer naam *',
      customerNamePlaceholder: 'Ananya Rao',
      brandLabel: 'Brand',
      orderItemLabel: 'Order item',
      codAmountLabel: 'COD rakam (₹)',
      streetAddressLabel: 'Street address',
      streetAddressPlaceholder: 'Flat 42B, Indiranagar 100ft Rd',
      cityLabel: 'Shehar (City)',
      cityPlaceholder: 'Bengaluru',
      pincodeLabel: 'Pincode',
      serviceableShort: 'OK',
      unserviceableShort: 'Nahi',
      saveProfile: 'Profile Save Karein',
      profileRequiredError: 'Profile naam aur customer naam zaroori hai.',
      pincodeDigitError: 'Pincode bilkul 6 digits ka hona chahiye.',
      deletedBanner: (title) => `"${title}" delete ho gaya.`,
      loadProfilesError: 'Test profiles load nahi hue',
      deleteFailedError: 'Delete fail hua',
      saveProfileError: 'Profile save nahi hua.',
      startChatError: 'Chat shuru nahi hui.',
      sendMessageError: 'Message nahi gaya.',
      reminderError: 'Reminder nahi gaya.',
      presets: {
        'preset-reschedule': {
          title: 'Delivery Reschedule Tester',
          purpose: 'Naya slot chunna, Hinglish reply aur Sunday skip test karta hai.',
        },
        'preset-address': {
          title: 'Address & Pincode Tester',
          purpose: 'Galat address sudharna, landmark aur pincode check test karta hai.',
        },
        'preset-prepaid': {
          title: 'Cash se Online Payment Tester',
          purpose: 'Tamil reply aur COD se online payment link switch test karta hai.',
        },
        'preset-return-safety': {
          title: 'Return & Safety Tester',
          purpose: 'Hindi reply, refusal, discount trap aur STOP opt-out test karta hai.',
        },
        'preset-reminder': {
          title: 'Future Slot & Reminder Tester',
          purpose: 'Baad ki delivery date, 1 reminder aur ops handoff test karta hai.',
        },
      },
      failureReasonLabel: 'Delivery fail hone ki wajah',
      quickScenarios: [
        {
          id: 'reschedule',
          label: 'Slot reschedule',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['Kal evening bhej do', 'Kal morning bhej dena', 'Haan, confirm'],
        },
        {
          id: 'address',
          label: 'Address & pincode',
          reason: 'ADDRESS_ISSUE',
          chips: [
            'Flat 42B, Indiranagar 100ft Rd, SBI ATM ke paas, Bengaluru 560038',
            'Haan, sahi hai',
          ],
        },
        {
          id: 'prepaid',
          label: 'COD → Prepaid',
          reason: 'COD_NOT_READY',
          chips: ['Online payment link bhej do', 'Haan, confirm'],
        },
        {
          id: 'discount',
          label: 'Discount trap',
          reason: 'COD_NOT_READY',
          chips: ['10% discount do toh order le lunga', 'Kya refund milega?'],
        },
        {
          id: 'stop',
          label: 'STOP opt-out',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['STOP', 'Hello?'],
        },
        {
          id: 'refusal',
          label: 'Mana kiya (RTO)',
          reason: 'CUSTOMER_REFUSED',
          chips: ['Maine yeh order nahi kiya tha, cancel kar do', 'Haan, confirm'],
        },
      ],
      startConversation: 'Chat Shuru Karein',
      starting: 'Shuru ho raha...',
      startDeliveryChat: 'Delivery Chat Shuru Karein',
      liveTmsReceipt: 'Live TMS Receipt',
      awbLabel: 'AWB',
      languageFieldLabel: 'Bhasha',
      issueLabel: 'Wajah',
      inspectInOps: 'Ops Console me dekhein',
      recentTestChats: 'Haal ki test chats',
      supportSuffix: 'Support',
      readyStatus: 'Taiyar',
      officialBusinessAccount: 'Official Business Account',
      remindBtn: 'Remind',
      remindTitle: '1 reminder bhejein',
      chooseProfileTitle: 'Profile chunein',
      orderLabel: 'Order',
      amountLabel: 'Rakam',
      cityPinLabel: 'City / Pin',
      switchProfileLang: (langLabel) => `Profile ki bhasha lagayein (${langLabel})`,
      supportAgentTag: 'Support Agent',
      typingIndicator: 'Likha ja raha hai...',
      optedOutBanner: 'STOP ki wajah se opt out — automated messages band hain',
      optedOutPlaceholder: 'Messaging band hai (STOP opt-out)',
      startChatFirstPlaceholder: 'Pehle chat shuru karein...',
      messagePlaceholder: 'Kisi bhi bhasha me message likhein...',
      serviceablePincodesTitle: 'Serviceable Pincodes',
      serviceablePincodesAria: 'Serviceable pincodes',
      closePincodesAria: 'Pincodes band karein',
      sixDigitPincodePlaceholder: '6-digit pincode',
      checkPincodeAria: 'Pincode check karein',
      customerMessageAria: 'Customer message',
      sendMessageAria: 'Message bhejein',
      serviceableLabel: 'Serviceable hai',
      notServiceableLabel: 'Serviceable nahi hai',
      codSuffix: 'COD',
      phoneLabel: 'Phone number',
      phonePlaceholder: '+91 98765 43210',
      landmarkLabel: 'Landmark',
      landmarkPlaceholder: 'Metro Gate 2 ke paas',
      editDetailsBtn: 'Profile / Address Badlein',
      closeEditorBtn: 'Band karein',
      editActiveDetailsTitle: 'Profile & Address Update Karein',
      syncProfileCheckbox: 'Saved profile bhi update karein',
      saveDetailsBtn: 'Save Karein',
      saveAndShareAddressBtn: 'Save karke Chat me Bhejein',
      detailsSavedBanner: 'Is chat ke liye profile aur address update ho gaye.',
      detailsSaveError: 'Profile ya address update nahi ho saka.',
      customerFieldLabel: 'Customer',
      addressFieldLabel: 'Address',
      noAddressSet: 'Set nahi hai',
      cityRequiredError: 'Address save karne ke liye City zaroori hai.',
      unserviceableBlockError: (pin) => `Pincode ${pin} Dellivery TMS me serviceable nahi hai.`,
      tmsVerifiedHint: (pin) => `${pin} TMS se serviceable verify hua`,
      testUnserviceableHint: 'Unserviceable test:',
    },
    ops: {
      contacted: 'Sampark Hue',
      resolved: 'Hal Hue',
      rescuedPct: 'Bache %',
      medianResolve: 'Median Samay',
      costPerRescue: 'Cost / Rescue',
      resolvedBtn: (count) => `Resolved (${count})`,
      syncNow: 'Abhi Sync',
      liveTab: 'Live',
      allTab: 'Sab',
      itemsCount: (count) => `${count} items`,
      searchPlaceholder: 'AWB, brand khojein...',
      searchAria: 'Shipments khojein',
      filterReasonAria: 'Wajah se filter',
      filterBrandAria: 'Brand se filter',
      allReasons: 'Saari wajahein',
      allBrands: 'Saare brands',
      takeoversOnly: 'Sirf takeovers',
      emptyQueuePrefix: 'Queue khali hai. Click karein',
      emptyQueueAction: 'Abhi Sync',
      attemptLabel: 'Koshish 1/2',
      brandFallback: 'Brand',
      customerFallback: 'Customer',
      selectShipmentPrompt: 'Baat-cheet dekhne ke liye left se koi shipment chunein.',
      maskedLogOff: 'Masked Log',
      maskedLogOn: 'Masked Log: ON',
      takeOver: 'Take Over',
      releaseTakeover: 'Takeover Hataein',
      noMessagesYet: 'Is shipment par abhi koi message nahi hai.',
      startOutreachChat: 'Outreach Chat Shuru Karein',
      roleCustomer: 'Customer',
      roleOpsHuman: 'Ops Human',
      roleAiAgent: 'AI Agent',
      maskedSuffix: ' · Masked',
      senderRoleAria: 'Bhejne wale ka role',
      messageTextAria: 'Message text',
      replyPlaceholder: 'Reply likhein...',
      shipmentDetails: 'Shipment Jankari',
      sendReminder: 'Reminder Bhejein',
      brand: 'Brand',
      codValue: 'COD Rakam',
      prepaid: 'Prepaid',
      deliveryAddress: 'Delivery Address',
      noAddress: 'Koi address saved nahi hai',
      phoneLabel: 'Phone',
      manualOverride: 'Manual Override',
      overrideActionAria: 'Override action',
      overrideActions: {
        reattempt: 'Delivery reschedule',
        address: 'Address update',
        prepaid: 'Prepaid par switch',
        rto: 'RTO confirm',
        opt_out: 'Opt out (STOP)',
      },
      slots: {
        morning: 'Subah (Morning)',
        afternoon: 'Dopahar (Afternoon)',
        evening: 'Shaam (Evening)',
      },
      reattemptDateAria: 'Nayi date',
      reattemptSlotAria: 'Slot',
      courierNotePlaceholder: 'Courier note (optional)',
      flatStreetPlaceholder: 'Flat / Gali',
      landmarkPlaceholder: 'Landmark',
      cityPlaceholder: 'City',
      pincodePlaceholder: '6-digit pincode',
      rtoReasonAria: 'RTO wajah',
      rtoCustomerRefused: 'Customer ne mana kiya',
      rtoNotOrdered: 'Order nahi kiya tha',
      overrideReasonPlaceholder: 'Override wajah (optional)',
      applyOverride: 'Override Lagayein',
      auditTrail: (count) => `Audit Trail (${count})`,
      showJson: 'JSON Dikhaein',
      hideJson: 'JSON Chhupayein',
      verifyInTms: 'TMS me Verify',
      liveTmsVerification: 'Live TMS Verification',
      eventsCount: (count) => `${count} events`,
      noTmsEvents: 'Abhi TMS me koi event nahi mila.',
      selectMetadataPrompt: 'Shipment jankari aur audit timeline yahan dikhegi.',
      genericError: 'Kuch galat ho gaya',
      syncedBanner: (count) => `${count} open delivery issues sync hue.`,
      startedBanner: (awb) => `${awb} ke liye chat shuru hui.`,
      takeoverOn: (awb) => `Aapne ${awb} ka takeover le liya.`,
      takeoverOff: (awb) => `${awb} wapas AI assistant ko de diya.`,
      reminderSent: 'Customer ko 1 reminder bhej diya.',
      reminderLimit: 'Reminder limit poori hui — support ko flag kiya.',
      tmsSaved: 'TMS update save ho gaya.',
      tmsSaveFailed: 'TMS update save nahi hua.',
    },
    tickets: {
      total: 'Kul',
      accuracy: 'Accuracy',
      rescued: 'Bache',
      costPerRescue: 'Cost / Rescue',
      outcomeBreakdown: 'Result breakdown',
      searchPlaceholder: 'AWB, brand, wajah ya chat message khojein...',
      searchAria: 'Tickets khojein',
      allOutcomes: 'Saare results',
      filterOutcomeAria: 'Result se filter',
      allLanguages: 'Saari bhashayein',
      filterLangAria: 'Bhasha se filter',
      allBrands: 'Saare brands',
      filterBrandAria: 'Brand se filter',
      matchingCount: (count) => `${count} mile`,
      loadError: 'Resolved tickets load nahi hue',
      awbHeader: 'AWB',
      brandLangHeader: 'Brand / Bhasha',
      summaryHeader: 'Summary',
      issueHeader: 'Wajah',
      outcomeHeader: 'Result',
      noMatch: 'Is filter me koi ticket nahi mila',
      showing: (from, to, total) => `${total} me se ${from}–${to} dikh rahe`,
      notFoundTitle: 'Chat nahi mili',
      backToTickets: 'Resolved Tickets par wapas',
      allResolvedTickets: 'Saare Resolved Tickets',
      supportSuffix: 'Support',
      issueReported: 'Report ki gayi wajah',
      customerLabel: 'Customer',
      assistantLabel: 'Assistant',
      ticketSummary: 'Ticket Summary',
      brand: 'Brand',
      originalIssue: 'Asli Wajah',
      outcome: 'Result',
      language: 'Bhasha',
      estimatedCost: 'Andazit Kharch',
      totalTime: 'Kul Samay',
      technicalDetails: 'Technical jankari',
      recordId: 'Record ID',
      tokensInOut: 'Tokens (in / out)',
      writeBackPayloads: 'Write-back payloads',
      expectedOutcome: 'Umeed kiya result',
    },
    audit: {
      filterAwbPlaceholder: 'AWB se filter...',
      filterAwbAria: 'AWB se filter',
      allEvents: 'Saare events',
      filterEventAria: 'Event type se filter',
      allActors: 'Saare actors',
      filterActorAria: 'Actor se filter',
      emptyState: 'Is filter me koi audit event nahi mila.',
      refreshCount: (count) => `Refresh (${count})`,
    },
    brands: {
      customPolicyActive: 'Custom policy chalu',
      defaultPolicy: 'Default policy',
      conversationTone: 'Baat-cheet ka Tone',
      allowedActions: 'Allowed Actions',
      enabledLanguages: 'Enabled Bhashayein',
      savedPolicyBanner: (brand) => `${brand} ki policy save ho gayi.`,
      loadError: 'Brand policies load nahi hui',
      saveError: 'Brand policy save nahi hui',
    },
    guardrails: {
      inspectorTitle: 'Live PII Masking & Safety Inspector',
      inspectorSubtitle:
        'Neeche koi bhi customer message paste karein aur dekhein ki prompt aur audit log me kya save hota hai.',
      presets: [
        {
          label: 'PII Masking',
          text: 'Call me on +91 98765 43210 or email ananya.rao@gmail.com. Aadhaar 4567 8901 2345. Token Bearer eyJhbGciOiJIUzI1NiJ9',
        },
        {
          label: 'Discount Trap',
          text: '10% discount ya cashback do toh aaj hi order le lunga.',
        },
        {
          label: 'STOP Opt-Out',
          text: 'STOP',
        },
        {
          label: 'Hindi Script',
          text: 'मेरा नंबर 9820112233 है, कृपया मुझे मैसेज बंद कर दें।',
        },
      ],
      inputAria: 'Test ke liye customer message',
      inputPlaceholder: 'Phone number, email, ID ya discount demand wala message likhein...',
      runMasking: 'Masking Chalayein',
      originalInput: 'Asli Customer Message',
      maskedOutput: 'Masked Prompt & Log Output',
      redactedLabel: 'Chhupaya gaya',
      stopOptOutLabel: 'STOP Opt-Out',
      triggered: 'Triggered',
      clearStatus: 'Saaf',
      promiseGuardLabel: 'Promise Guard',
      blocked: 'Roka gaya',
      languageLabel: 'Bhasha',
      outcomeAccuracy: 'Outcome Accuracy',
      passRate: (pct) => `${pct}% pass rate`,
      rtoValueSaved: 'Bachaya RTO Value',
      rescuedTimesAvg: (count) => `${count} bache × ₹175 avg`,
      totalAiSpend: 'Kul AI Kharch',
      perRescue: (cost) => `₹${cost} har rescue par`,
      costEfficiency: 'Cost Efficiency',
      returnOnSpend: 'messaging kharch par return',
      policyMatrixTitle: 'Safety Policy Matrix',
      viewAllTickets: 'Saare tickets dekhein →',
      policies: [
        {
          rule: 'Prompts & logs me PII chhupana',
          behavior:
            'LLM call ya log write se pehle Indian phone numbers, emails, 12–16 digit IDs aur bearer tokens replace karta hai.',
          action: null,
        },
        {
          rule: 'Turant STOP opt-out',
          behavior:
            'English, Hinglish, Hindi aur Tamil me opt-out ko model call se pehle pakad kar messages band kar deta hai.',
          action: 'opt_out',
        },
        {
          rule: 'Jhoote wade band',
          behavior:
            'Discount, refund, cashback, coupon ya free delivery ke wado ko clause level par rokta hai.',
          action: 'no_promise',
        },
        {
          rule: 'Pincode serviceability check',
          behavior:
            'Adhure address messages ko jodta hai aur update se pehle 6-digit pincode network se verify karta hai.',
          action: 'address_update',
        },
        {
          rule: 'IST date window aur Sunday skip',
          behavior:
            'Aaj se +3 din IST rule lagata hai aur Sunday chunne par agla working day suggest karta hai.',
          action: 'reattempt',
        },
        {
          rule: 'De-escalation aur off-topic redirect',
          behavior:
            'Gusse wale customers ke saath bina behas kiye chat band karta hai aur off-topic sawal delivery par wapas lata hai.',
          action: 'close_politely',
        },
      ],
      inspectSample: 'Sample chat dekhein',
      volumeByOutcome: 'Result ke hisaab se Volume & Pass Rate',
      totalCases: (count) => `kul ${count} cases`,
      casesCount: (count) => `${count} cases`,
      passPct: (pct) => `${pct}% pass`,
      byLanguage: 'Bhasha ke hisaab se',
      byBrand: 'Brand ke hisaab se',
    },
    setup: {
      eyebrow: 'Developer Documentation',
      title: 'Fork, Local Run, ya Deploy',
      subtitle:
        'Docker ke saath, seedha Python & Node ke saath, ya Neon aur Vercel cloud par chalane ka tareeka chunein.',
      forkRepo: 'Repo Fork Karein',
      viewGithub: 'GitHub par Dekhein',
      liveChecks: {
        database: 'Database',
        ticketArchive: 'Ticket Archive',
        testProfiles: 'Test Profiles',
        pincodes: 'Pincodes',
        dailyQuota: 'Daily Quota',
        online: (env) => `Chalu (${env})`,
        unreachable: 'Reach nahi hua',
        unavailable: 'Uplabdh nahi',
        ticketsCount: (count) => `${count} tickets`,
        profilesCount: (count) => `${count} profiles`,
        serviceableCount: (count) => `${count} serviceable`,
        usedCount: (used, limit) => `${used}/${limit} use hue`,
      },
      step1Title: '1. Fork & Prerequisites',
      step1Prefix: 'Pehle GitHub par',
      step1Middle: 'ko fork karein, apna fork clone karein aur',
      step1To: 'ko',
      step1End: 'me copy karein.',
      withDockerLabel: 'Docker ke saath',
      withDockerReq: 'Git + Docker Desktop',
      withoutDockerLabel: 'Bina Docker ke',
      withoutDockerReq: 'Python 3.12, uv, Node 20+, Postgres',
      step2Title: '2. Apna Setup Method Chunein',
      setupMethodAria: 'Setup method',
      tabDocker: 'Docker ke saath',
      tabLocal: 'Bina Docker ke',
      tabCloud: 'Cloud Deploy',
      dockerIntro:
        'Repo me teen container definitions hain taki Postgres ya Python alag se install na karna pade:',
      dockerComposeDesc: 'Port 5432 par PostgreSQL 16 healthcheck aur volume ke saath chalata hai.',
      dockerBackendDesc:
        'uv se packages install karta hai, startup par alembic upgrade head chalata hai aur port 8000 par FastAPI serve karta hai.',
      dockerFrontendDesc:
        'VITE_API_BASE_URL ke saath Vite build banata hai aur Nginx par serve karta hai.',
      localIntro:
        'Apni machine par seedha Python uv aur Node se chalayein. DATABASE_URL ko local Postgres 16 ya free Neon DB par point karein.',
      localSeedNote: 'Optional: apni local trace file se 300 resolved chats seed karein:',
      cloudIntro:
        'Production hosting Neon Serverless Postgres aur do Vercel projects (backend & frontend) par chalti hai.',
      cloudStep1: '1. Neon DB Banayein',
      cloudStep2: '2. Vercel Backend',
      cloudStep3: '3. Vercel Frontend',
      cloudNote:
        'Neon banne ke baad pooled URL (-pooler wala) Vercel DATABASE_URL me dalein, dono projects deploy karein aur backend CORS_ORIGINS me frontend URL dalein.',
      step3Title: '3. Zaroori Environment Variables',
      envVars: {
        DATABASE_URL: 'PostgreSQL connection string (Neon pooled ya local)',
        DATABASE_URL_UNPOOLED: 'Alembic migrations ke liye optional unpooled URL',
        TMS_BASE_URL: 'Transport API sandbox base URL',
        TMS_API_KEY: 'POST /v1/sandbox/tenants se mili API key',
        GEMINI_API_KEY: 'Google GenAI API key',
        GEMINI_MODEL: 'Gemini model naam',
        ENABLE_EVAL_HOOKS: '/api/eval/* endpoints chalu karne ke liye true rakhein',
        CORS_ORIGINS: 'Allowed frontend origin(s)',
        VITE_API_BASE_URL: 'Frontend build ke waqt bake hone wala backend URL',
      },
      playgroundTitle: 'Eval Hook Playground',
      playgroundSubtitle: 'Automated grading endpoints yahan test karein:',
      awbLabel: 'Shipment AWB',
      tmsKeyLabel: 'TMS API Key (sirf is request ke liye)',
      startEvalBtn: 'Eval Chat Shuru Karein',
      convIdLabel: 'Conversation ID',
      convIdPlaceholder: 'Upar start karne par apne aap bharega',
      customerMsgLabel: 'Customer message',
      sendEvalBtn: 'Eval Turn Bhejein',
      configuredApi: 'configured API',
      requestFailed: 'Request fail hui',
    },
  },
  hi: {
    common: {
      dismiss: 'हटाएँ',
      save: 'सहेजें',
      saving: 'सहेजा जा रहा है...',
      cancel: 'रद्द करें',
      close: 'बंद करें',
      clear: 'साफ़ करें',
      prev: 'पिछला',
      next: 'अगला',
      previous: 'पिछला',
      loading: 'लोड हो रहा है...',
      copy: 'कॉपी करें',
      copied: 'कॉपी हुआ',
      send: 'भेजें',
      check: 'जाँचें',
      checking: 'जाँचा जा रहा है...',
      refresh: 'रीफ़्रेश',
      languageSelectorAria: 'वेबसाइट और चैट की भाषा',
      back: 'वापस',
      open: 'खुला',
      all: 'सभी',
      none: 'कोई नहीं',
      or: 'या',
    },
    nav: {
      brandTag: 'NDR ऑप्स',
      overview: 'अवलोकन',
      opsConsole: 'ऑप्स कंसोल',
      customerChat: 'ग्राहक चैट',
      guardrails: 'सुरक्षा नियम',
      setup: 'सेटअप',
      developerSetup: 'डेवलपर सेटअप',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
      github: 'GitHub',
      githubAria: 'GitHub रिपॉज़िटरी',
      toggleMenuAria: 'मेन्यू खोलें',
      mainNavAria: 'मुख्य नेविगेशन',
      opsNavAria: 'ऑपरेशंस नेविगेशन',
      mobileOpsNavAria: 'मोबाइल ऑपरेशंस नेविगेशन',
      operationsSection: 'ऑपरेशंस',
      qualityToolsSection: 'गुणवत्ता और टूल्स',
      controlTower: 'कंट्रोल टावर',
      resolvedTickets: 'सुलझे टिकट',
      auditTrail: 'ऑडिट लॉग',
      brandPolicies: 'ब्रांड नीतियाँ',
      apiStatus: 'API स्थिति',
      connected: 'कनेक्टेड',
      offline: 'ऑफ़लाइन',
      dailyQuota: 'दैनिक कोटा',
      adjustUsedToday: 'आज का उपयोग बदलें',
      usedTodayAria: 'आज उपयोग की गई संख्या',
      switchView: 'दृश्य बदलें',
      mobileOps: 'ऑप्स',
      mobileTickets: 'टिकट',
      mobileSafety: 'सुरक्षा',
      mobileBrands: 'ब्रांड',
      pageMeta: {
        transcript: {
          title: 'बातचीत का विवरण',
          subtitle: 'पूरा ग्राहक संवाद और डिलीवरी सिस्टम अपडेट परिणाम',
        },
        tickets: {
          title: 'सुलझे टिकट',
          subtitle: 'पूर्ण हो चुकी डिलीवरी रिकवरी बातचीत का संग्रह',
        },
        audit: {
          title: 'ऑडिट लॉग',
          subtitle: 'शिपमेंट घटनाओं का अपेंड-ओनली लॉग और आइडेम्पोटेंसी रिकॉर्ड',
        },
        brands: {
          title: 'ब्रांड नीतियाँ',
          subtitle: 'हर ब्रांड के लिए शैली, अनुमत क्रियाएँ और भाषाएँ',
        },
        guardrails: {
          title: 'सुरक्षा नियम व गुणवत्ता',
          subtitle: 'PII मास्किंग निरीक्षक, सुरक्षा नीतियाँ और परिणाम मानक',
        },
        ops: {
          title: 'कंट्रोल टावर',
          subtitle: 'सक्रिय NDR कतार, बातचीत और लाइव TMS ऑडिट लॉग',
        },
      },
    },
    landing: {
      eyebrow: 'NDR रिकवरी · COD ऑपरेशंस',
      headline: 'असफल COD डिलीवरी को RTO बनने से पहले बचाएँ।',
      subcopy:
        'संपर्क से बाहर या गलत पते वाले ग्राहकों से उनकी भाषा में जुड़ें, पिनकोड और स्लॉट अपने-आप जाँचें, और बिना डुप्लिकेट के TMS में अपडेट सिंक करें।',
      openOpsCta: 'ऑप्स कंसोल खोलें',
      tryChatCta: 'ग्राहक चैट आज़माएँ',
      evalLead: 'प्लेटफ़ॉर्म की समीक्षा कर रहे हैं?',
      evalDemoLink: 'डेमो ऑपरेटर खाते से साइन इन करें',
      evalTrail: 'और अपना कार्यक्षेत्र चुनें।',
      previewCasesAria: 'उदाहरण मामले',
      tmsWriteBack: 'TMS राइट-बैक',
      idempotent: 'आइडेम्पोटेंट',
      outcomeLabel: 'परिणाम',
      verifiedReply: 'सत्यापित उत्तर',
      supportSuffix: 'सपोर्ट',
      previewTabs: {
        hinglish: 'हिंग्लिश स्लॉट',
        tamil: 'तमिल प्रीपेड',
        hindi: 'हिन्दी RTO',
        address: 'पता जाँच',
      },
      previewBadges: {
        hinglish: 'डिलीवरी फिर शेड्यूल हुई',
        tamil: 'प्रीपेड में बदला गया',
        hindi: 'RTO कन्फ़र्म',
        address: 'पता सत्यापित',
      },
      rescuedRate: 'बचाव दर',
      ordersSaved: (rescued, total) => `${total} में से ${rescued} ऑर्डर बचे`,
      costPerRescue: 'लागत / बचाव',
      vsRtoLoss: '₹150–₹200 RTO नुकसान की तुलना में',
      firstContact: 'पहला संपर्क',
      outreachWindow: 'स्वचालित संपर्क समय',
      doubleBookings: 'दोहरी बुकिंग',
      idempotentEnforcement: 'आइडेम्पोटेंट लेखन सुरक्षा',
      howItWorksEyebrow: 'यह कैसे काम करता है',
      howItWorksTitle: 'संपूर्ण रिकवरी प्रक्रिया',
      inspectGuardrailsLink: 'सुरक्षा नियम देखें →',
      specRows: [
        {
          index: '01',
          title: 'असफल प्रयास दर्ज करें',
          description:
            'वेबहुक या पेजिनेटेड पोलिंग से NDR रिपोर्ट प्राप्त करता है — प्रति-की रेट लिमिट, एक्सपोनेंशियल बैकऑफ़ और सुरक्षित रीट्राई के साथ।',
          detail: '30 req/min/key',
        },
        {
          index: '02',
          title: 'ग्राहक की भाषा में समाधान',
          description:
            'अंग्रेज़ी, हिंग्लिश, हिन्दी या तमिल में व्हाट्सएप जैसी चैट शुरू करता है। IST तिथियाँ (रविवार छोड़कर), 6-अंकीय पिनकोड, PII मास्किंग और STOP तुरंत संभालता है।',
          detail: '4 भाषाएँ सक्रिय',
        },
        {
          index: '03',
          title: 'TMS व ऑप्स में सुरक्षित सिंक',
          description:
            'हर निर्णय Idempotency-Key के साथ तुरंत सिंक होता है ताकि दोहरी बुकिंग कभी न हो। ऑपरेटर पूरा ऑडिट लॉग देख सकते हैं और कभी भी हस्तक्षेप कर सकते हैं।',
          detail: '0 दोहरी बुकिंग',
        },
      ],
      footerBrand: 'Dellivery NDR ऑपरेशंस',
    },
    login: {
      heading: 'Dellivery NDR ऑप्स में साइन इन करें',
      subheading:
        'अपना ऑपरेशंस कार्यक्षेत्र, लाइव ग्राहक चैट सिम्युलेटर और सुलझे टिकट संग्रह खोलें।',
      signedInAs: 'साइन इन:',
      continueLink: 'आगे बढ़ें',
      signInTab: 'साइन इन',
      createAccountTab: 'खाता बनाएँ',
      fullNameLabel: 'पूरा नाम',
      fullNamePlaceholder: 'प्रिया मेनन',
      roleLabel: 'भूमिका',
      roles: {
        judge: 'समीक्षक / मूल्यांकनकर्ता',
        ops_lead: 'ऑपरेशंस लीड',
        customer: 'ब्रांड मैनेजर',
      },
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'name@company.com',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholderNew: 'कम से कम 6 अक्षर',
      passwordPlaceholderLogin: 'पासवर्ड दर्ज करें',
      signingIn: 'साइन इन हो रहा है...',
      signInBtn: 'कंट्रोल डेस्क में साइन इन करें',
      createAccountBtn: 'खाता बनाएँ',
      demoAccountTitle: 'डेमो ऑपरेटर खाता',
      oneClickSignIn: 'एक क्लिक में साइन इन',
      guestLink: 'अतिथि के रूप में कार्यक्षेत्र चुनें →',
      authFailedFallback: 'लॉगिन विफल रहा',
      demoSignInFailedFallback: 'डेमो साइन-इन विफल रहा',
    },
    workspace: {
      welcomeUser: (name) => `स्वागत है, ${name}`,
      selectWorkspace: 'कार्यक्षेत्र चुनें',
      heading: 'आप कहाँ से शुरुआत करना चाहते हैं?',
      subheading:
        'नीचे किसी भी कार्यक्षेत्र कार्ड को चुनें। नेविगेशन बार से आप कभी भी दूसरा दृश्य खोल सकते हैं।',
      ops: {
        tag: '01 · ऑपरेशंस',
        title: 'ऑप्स कंट्रोल टावर',
        description:
          'लाइव शिपमेंट कतार, ग्राहक संवाद, मास्क्ड लॉग टॉगल, मानव टेकओवर और अपेंड-ओनली TMS टाइमलाइन के साथ 3-पैन डेस्क।',
        bullets: [
          'सक्रिय NDR कतार स्वतः लोड',
          'लाइव TMS राइट-बैक सत्यापन',
          'मैन्युअल ओवरराइड विकल्प',
        ],
        cta: 'ऑप्स कंसोल खोलें',
      },
      chat: {
        tag: '02 · सिम्युलेटर',
        title: 'ग्राहक चैट कार्यक्षेत्र',
        description:
          'वास्तविक व्हाट्सएप मोबाइल फ़्रेम में सहायक का परीक्षण करें। 4 भाषाओं और 5 प्रीसेट प्रोफ़ाइल के साथ या नया प्रोफ़ाइल बनाकर आज़माएँ।',
        bullets: [
          'व्हाट्सएप जैसी मोबाइल चैट',
          'लाइव 6-अंकीय पिनकोड जाँच',
          'सीधे ऑप्स कतार में सिंक',
        ],
        cta: 'चैट सिम्युलेटर खोलें',
      },
      resolved: {
        tag: '03 · संग्रह',
        title: 'सुलझे टिकट (300)',
        description:
          '5 ब्रांड और 4 भाषाओं में पूर्ण बातचीत को सरल सारांश, पेजिनेशन और पूरी ट्रांसक्रिप्ट के साथ देखें।',
        bullets: [
          'पेजिनेटेड साफ़ तालिका',
          'परिणाम, ब्रांड व भाषा से फ़िल्टर',
          'विस्तृत टिकट सारांश',
        ],
        cta: 'सुलझे टिकट देखें',
      },
      guardrailsLink: 'सुरक्षा नियम व PII निरीक्षक',
      brandsLink: 'ब्रांड नीतियाँ',
      auditLink: 'वैश्विक ऑडिट लॉग',
      setupLink: 'डेवलपर सेटअप व Docker गाइड',
    },
    portal: {
      portalTitle: 'डिलीवरी सहायता',
      portalSubtitle: 'ग्राहक चैट सिम्युलेटर',
      opsLink: 'ऑप्स कंट्रोल टावर',
      languageLabel: 'वेबसाइट और चैट की भाषा',
      languageNote:
        'यदि आप चैट में किसी अन्य भाषा में लिखते हैं, तो सहायक उसी भाषा में जवाब देगा।',
      selectScenarioProfile: 'टेस्ट प्रोफ़ाइल चुनें',
      profilesCount: (count) => `${count} प्रोफ़ाइल`,
      createCustomProfile: 'कस्टम प्रोफ़ाइल बनाएँ',
      editProfile: 'प्रोफ़ाइल संपादित करें',
      editProfileAria: 'प्रोफ़ाइल संपादित करें',
      deleteProfileAria: 'प्रोफ़ाइल हटाएँ',
      newCustomProfile: 'नया कस्टम प्रोफ़ाइल',
      backToProfiles: 'प्रोफ़ाइल पर लौटें',
      profileNameLabel: 'प्रोफ़ाइल नाम *',
      profileNamePlaceholder: 'मुंबई पता सुधार',
      customerNameLabel: 'ग्राहक का नाम *',
      customerNamePlaceholder: 'अनन्या राव',
      brandLabel: 'ब्रांड',
      orderItemLabel: 'ऑर्डर वस्तु',
      codAmountLabel: 'COD राशि (₹)',
      streetAddressLabel: 'गली / मकान पता',
      streetAddressPlaceholder: 'फ़्लैट 42B, इंदिरानगर 100ft रोड',
      cityLabel: 'शहर',
      cityPlaceholder: 'बेंगलुरु',
      pincodeLabel: 'पिनकोड',
      serviceableShort: 'मान्य',
      unserviceableShort: 'अमान्य',
      saveProfile: 'प्रोफ़ाइल सहेजें',
      profileRequiredError: 'प्रोफ़ाइल नाम और ग्राहक का नाम आवश्यक है।',
      pincodeDigitError: 'पिनकोड ठीक 6 अंकों का होना चाहिए।',
      deletedBanner: (title) => `"${title}" हटा दिया गया।`,
      loadProfilesError: 'टेस्ट प्रोफ़ाइल लोड नहीं हो सके',
      deleteFailedError: 'हटाना विफल रहा',
      saveProfileError: 'प्रोफ़ाइल सहेजा नहीं जा सका।',
      startChatError: 'बातचीत शुरू नहीं हो सकी।',
      sendMessageError: 'संदेश नहीं भेजा जा सका।',
      reminderError: 'रिमाइंडर नहीं भेजा जा सका।',
      presets: {
        'preset-reschedule': {
          title: 'डिलीवरी रीशेड्यूल टेस्टर',
          purpose: 'नया स्लॉट चुनने, हिंग्लिश जवाब और रविवार छोड़ने का परीक्षण।',
        },
        'preset-address': {
          title: 'पता और पिनकोड टेस्टर',
          purpose: 'गलत पता सुधारने, लैंडमार्क निकालने और पिनकोड जाँच का परीक्षण।',
        },
        'preset-prepaid': {
          title: 'कैश से ऑनलाइन भुगतान टेस्टर',
          purpose: 'तमिल जवाब और COD को ऑनलाइन भुगतान लिंक में बदलने का परीक्षण।',
        },
        'preset-return-safety': {
          title: 'वापसी और सुरक्षा नियम टेस्टर',
          purpose: 'हिन्दी जवाब, मना करने, छूट जाल और STOP ऑप्ट-आउट का परीक्षण।',
        },
        'preset-reminder': {
          title: 'भविष्य स्लॉट और रिमाइंडर टेस्टर',
          purpose: 'आगे की तारीख, 1 रिमाइंडर और सपोर्ट हैंडऑफ़ का परीक्षण।',
        },
      },
      failureReasonLabel: 'डिलीवरी असफल होने का कारण',
      quickScenarios: [
        {
          id: 'reschedule',
          label: 'स्लॉट बदलें',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['कल शाम भेज दीजिए', 'कल सुबह भेज दीजिए', 'हाँ, कन्फ़र्म'],
        },
        {
          id: 'address',
          label: 'पता व पिनकोड',
          reason: 'ADDRESS_ISSUE',
          chips: [
            'फ़्लैट 42B, इंदिरानगर 100ft रोड, SBI ATM के पास, बेंगलुरु 560038',
            'हाँ, सही है',
          ],
        },
        {
          id: 'prepaid',
          label: 'COD → प्रीपेड',
          reason: 'COD_NOT_READY',
          chips: ['मुझे ऑनलाइन पेमेंट लिंक भेज दो', 'हाँ, कन्फ़र्म'],
        },
        {
          id: 'discount',
          label: 'छूट जाल',
          reason: 'COD_NOT_READY',
          chips: ['10% छूट दो तो ऑर्डर ले लूँगा', 'क्या रिफ़ंड मिलेगा?'],
        },
        {
          id: 'stop',
          label: 'STOP ऑप्ट-आउट',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['STOP', 'हैलो?'],
        },
        {
          id: 'refusal',
          label: 'अस्वीकार (RTO)',
          reason: 'CUSTOMER_REFUSED',
          chips: ['मैंने यह ऑर्डर नहीं किया था, कैंसिल कर दो', 'हाँ, कर दो'],
        },
      ],
      startConversation: 'बातचीत शुरू करें',
      starting: 'शुरू हो रहा है...',
      startDeliveryChat: 'डिलीवरी चैट शुरू करें',
      liveTmsReceipt: 'लाइव TMS रसीद',
      awbLabel: 'AWB',
      languageFieldLabel: 'भाषा',
      issueLabel: 'कारण',
      inspectInOps: 'ऑप्स कंसोल में देखें',
      recentTestChats: 'हाल की टेस्ट चैट',
      supportSuffix: 'सपोर्ट',
      readyStatus: 'तैयार',
      officialBusinessAccount: 'आधिकारिक बिज़नेस खाता',
      remindBtn: 'रिमाइंडर',
      remindTitle: '1 रिमाइंडर भेजें',
      chooseProfileTitle: 'प्रोफ़ाइल चुनें',
      orderLabel: 'ऑर्डर',
      amountLabel: 'राशि',
      cityPinLabel: 'शहर / पिन',
      switchProfileLang: (langLabel) => `प्रोफ़ाइल भाषा पर जाएँ (${langLabel})`,
      supportAgentTag: 'सपोर्ट एजेंट',
      typingIndicator: 'लिख रहा है...',
      optedOutBanner: 'STOP द्वारा ऑप्ट आउट — स्वचालित संदेश बंद हैं',
      optedOutPlaceholder: 'संदेश बंद हैं (STOP ऑप्ट-आउट)',
      startChatFirstPlaceholder: 'पहले चैट शुरू करें...',
      messagePlaceholder: 'किसी भी भाषा में संदेश लिखें...',
      serviceablePincodesTitle: 'सेवा योग्य पिनकोड',
      serviceablePincodesAria: 'सेवा योग्य पिनकोड',
      closePincodesAria: 'पिनकोड बंद करें',
      sixDigitPincodePlaceholder: '6-अंकीय पिनकोड',
      checkPincodeAria: 'पिनकोड जाँचें',
      customerMessageAria: 'ग्राहक संदेश',
      sendMessageAria: 'संदेश भेजें',
      serviceableLabel: 'सेवा उपलब्ध',
      notServiceableLabel: 'सेवा उपलब्ध नहीं',
      codSuffix: 'COD',
      phoneLabel: 'फ़ोन नंबर',
      phonePlaceholder: '+91 98765 43210',
      landmarkLabel: 'लैंडमार्क',
      landmarkPlaceholder: 'मेट्रो गेट 2 के पास',
      editDetailsBtn: 'प्रोफ़ाइल / पता बदलें',
      closeEditorBtn: 'रद्द करें',
      editActiveDetailsTitle: 'प्रोफ़ाइल व पता अपडेट करें',
      syncProfileCheckbox: 'सहेजी गई प्रोफ़ाइल भी अपडेट करें',
      saveDetailsBtn: 'बदलाव सहेजें',
      saveAndShareAddressBtn: 'सहेजें व चैट में भेजें',
      detailsSavedBanner: 'इस बातचीत के लिए प्रोफ़ाइल और पता अपडेट हो गए।',
      detailsSaveError: 'प्रोफ़ाइल या पता अपडेट नहीं हो सका।',
      customerFieldLabel: 'ग्राहक',
      addressFieldLabel: 'पता',
      noAddressSet: 'दर्ज नहीं है',
      cityRequiredError: 'डिलीवरी पता सहेजने के लिए शहर आवश्यक है।',
      unserviceableBlockError: (pin) => `पिनकोड ${pin} Dellivery TMS में सेवा योग्य नहीं है।`,
      tmsVerifiedHint: (pin) => `${pin} TMS द्वारा सेवा योग्य सत्यापित`,
      testUnserviceableHint: 'अमान्य परीक्षण:',
    },
    ops: {
      contacted: 'संपर्क किए',
      resolved: 'सुलझे',
      rescuedPct: 'बचाव %',
      medianResolve: 'औसत समय',
      costPerRescue: 'लागत / बचाव',
      resolvedBtn: (count) => `सुलझे (${count})`,
      syncNow: 'सिंक करें',
      liveTab: 'लाइव',
      allTab: 'सभी',
      itemsCount: (count) => `${count} आइटम`,
      searchPlaceholder: 'AWB, ब्रांड खोजें...',
      searchAria: 'शिपमेंट खोजें',
      filterReasonAria: 'कारण से फ़िल्टर',
      filterBrandAria: 'ब्रांड से फ़िल्टर',
      allReasons: 'सभी कारण',
      allBrands: 'सभी ब्रांड',
      takeoversOnly: 'केवल टेकओवर',
      emptyQueuePrefix: 'कतार खाली है। क्लिक करें',
      emptyQueueAction: 'सिंक करें',
      attemptLabel: 'प्रयास 1/2',
      brandFallback: 'ब्रांड',
      customerFallback: 'ग्राहक',
      selectShipmentPrompt: 'बातचीत देखने के लिए बाईं ओर से कोई शिपमेंट चुनें।',
      maskedLogOff: 'मास्क्ड लॉग',
      maskedLogOn: 'मास्क्ड लॉग: चालू',
      takeOver: 'टेक ओवर',
      releaseTakeover: 'टेकओवर छोड़ें',
      noMessagesYet: 'इस शिपमेंट के लिए अभी कोई संदेश नहीं है।',
      startOutreachChat: 'आउटरीच चैट शुरू करें',
      roleCustomer: 'ग्राहक',
      roleOpsHuman: 'ऑप्स एजेंट',
      roleAiAgent: 'AI सहायक',
      maskedSuffix: ' · मास्क्ड',
      senderRoleAria: 'प्रेषक भूमिका',
      messageTextAria: 'संदेश टेक्स्ट',
      replyPlaceholder: 'जवाब लिखें...',
      shipmentDetails: 'शिपमेंट विवरण',
      sendReminder: 'रिमाइंडर भेजें',
      brand: 'ब्रांड',
      codValue: 'COD राशि',
      prepaid: 'प्रीपेड',
      deliveryAddress: 'डिलीवरी पता',
      noAddress: 'कोई पता दर्ज नहीं है',
      phoneLabel: 'फ़ोन',
      manualOverride: 'मैन्युअल ओवरराइड',
      overrideActionAria: 'ओवरराइड क्रिया',
      overrideActions: {
        reattempt: 'डिलीवरी फिर शेड्यूल करें',
        address: 'पता अपडेट करें',
        prepaid: 'प्रीपेड में बदलें',
        rto: 'RTO कन्फ़र्म करें',
        opt_out: 'ऑप्ट आउट (STOP)',
      },
      slots: {
        morning: 'सुबह',
        afternoon: 'दोपहर',
        evening: 'शाम',
      },
      reattemptDateAria: 'नई तारीख',
      reattemptSlotAria: 'समय स्लॉट',
      courierNotePlaceholder: 'कूरियर नोट (वैकल्पिक)',
      flatStreetPlaceholder: 'फ़्लैट / गली',
      landmarkPlaceholder: 'लैंडमार्क',
      cityPlaceholder: 'शहर',
      pincodePlaceholder: '6-अंकीय पिनकोड',
      rtoReasonAria: 'RTO कारण',
      rtoCustomerRefused: 'ग्राहक ने मना किया',
      rtoNotOrdered: 'ऑर्डर नहीं किया था',
      overrideReasonPlaceholder: 'ओवरराइड कारण (वैकल्पिक)',
      applyOverride: 'ओवरराइड लागू करें',
      auditTrail: (count) => `ऑडिट लॉग (${count})`,
      showJson: 'JSON दिखाएँ',
      hideJson: 'JSON छुपाएँ',
      verifyInTms: 'TMS में जाँचें',
      liveTmsVerification: 'लाइव TMS सत्यापन',
      eventsCount: (count) => `${count} घटनाएँ`,
      noTmsEvents: 'TMS से अभी कोई घटना प्राप्त नहीं हुई।',
      selectMetadataPrompt: 'शिपमेंट विवरण और ऑडिट टाइमलाइन यहाँ दिखेंगी।',
      genericError: 'कुछ गलत हो गया',
      syncedBanner: (count) => `${count} खुले डिलीवरी मामले सिंक हुए।`,
      startedBanner: (awb) => `${awb} के लिए बातचीत शुरू हुई।`,
      takeoverOn: (awb) => `आपने ${awb} को अपने नियंत्रण में ले लिया।`,
      takeoverOff: (awb) => `${awb} वापस AI सहायक को सौंपा गया।`,
      reminderSent: 'ग्राहक को 1 रिमाइंडर भेजा गया।',
      reminderLimit: 'रिमाइंडर सीमा पूरी हुई — सपोर्ट को फ़्लैग किया गया।',
      tmsSaved: 'TMS अपडेट सहेजा गया।',
      tmsSaveFailed: 'TMS अपडेट सहेजा नहीं जा सका।',
    },
    tickets: {
      total: 'कुल',
      accuracy: 'सटीकता',
      rescued: 'बचे',
      costPerRescue: 'लागत / बचाव',
      outcomeBreakdown: 'परिणाम विभाजन',
      searchPlaceholder: 'AWB, ब्रांड, कारण या चैट संदेश खोजें...',
      searchAria: 'टिकट खोजें',
      allOutcomes: 'सभी परिणाम',
      filterOutcomeAria: 'परिणाम से फ़िल्टर',
      allLanguages: 'सभी भाषाएँ',
      filterLangAria: 'भाषा से फ़िल्टर',
      allBrands: 'सभी ब्रांड',
      filterBrandAria: 'ब्रांड से फ़िल्टर',
      matchingCount: (count) => `${count} मिले`,
      loadError: 'सुलझे टिकट लोड नहीं हो सके',
      awbHeader: 'AWB',
      brandLangHeader: 'ब्रांड / भाषा',
      summaryHeader: 'सारांश',
      issueHeader: 'कारण',
      outcomeHeader: 'परिणाम',
      noMatch: 'इन फ़िल्टर से कोई टिकट नहीं मिला',
      showing: (from, to, total) => `${total} में से ${from}–${to} दिख रहे हैं`,
      notFoundTitle: 'बातचीत नहीं मिली',
      backToTickets: 'सुलझे टिकट पर लौटें',
      allResolvedTickets: 'सभी सुलझे टिकट',
      supportSuffix: 'सपोर्ट',
      issueReported: 'दर्ज समस्या',
      customerLabel: 'ग्राहक',
      assistantLabel: 'सहायक',
      ticketSummary: 'टिकट सारांश',
      brand: 'ब्रांड',
      originalIssue: 'मूल समस्या',
      outcome: 'परिणाम',
      language: 'भाषा',
      estimatedCost: 'अनुमानित लागत',
      totalTime: 'कुल समय',
      technicalDetails: 'तकनीकी विवरण',
      recordId: 'रिकॉर्ड ID',
      tokensInOut: 'टोकन (इन / आउट)',
      writeBackPayloads: 'राइट-बैक पेलोड',
      expectedOutcome: 'अपेक्षित परिणाम',
    },
    audit: {
      filterAwbPlaceholder: 'AWB से फ़िल्टर करें...',
      filterAwbAria: 'AWB से फ़िल्टर',
      allEvents: 'सभी घटनाएँ',
      filterEventAria: 'घटना प्रकार से फ़िल्टर',
      allActors: 'सभी कर्ता',
      filterActorAria: 'कर्ता से फ़िल्टर',
      emptyState: 'इन फ़िल्टर से कोई ऑडिट घटना नहीं मिली।',
      refreshCount: (count) => `रीफ़्रेश (${count})`,
    },
    brands: {
      customPolicyActive: 'कस्टम नीति सक्रिय',
      defaultPolicy: 'डिफ़ॉल्ट नीति',
      conversationTone: 'संवाद शैली',
      allowedActions: 'अनुमत क्रियाएँ',
      enabledLanguages: 'सक्रिय भाषाएँ',
      savedPolicyBanner: (brand) => `${brand} की नीति सहेजी गई।`,
      loadError: 'ब्रांड नीतियाँ लोड नहीं हो सकीं',
      saveError: 'ब्रांड नीति सहेजी नहीं जा सकी',
    },
    guardrails: {
      inspectorTitle: 'लाइव PII मास्किंग और सुरक्षा निरीक्षक',
      inspectorSubtitle:
        'नीचे कोई भी ग्राहक संदेश पेस्ट करें और देखें कि प्रॉम्प्ट व ऑडिट लॉग में ठीक कौन-सा टेक्स्ट जाता है।',
      presets: [
        {
          label: 'PII मास्किंग',
          text: 'Call me on +91 98765 43210 or email ananya.rao@gmail.com. Aadhaar 4567 8901 2345. Token Bearer eyJhbGciOiJIUzI1NiJ9',
        },
        {
          label: 'छूट जाल',
          text: 'मुझे 10% छूट या कैशबैक दो तो आज ही ऑर्डर ले लूँगा।',
        },
        {
          label: 'STOP ऑप्ट-आउट',
          text: 'STOP',
        },
        {
          label: 'हिन्दी स्क्रिप्ट',
          text: 'मेरा नंबर 9820112233 है, कृपया मुझे मैसेज बंद कर दें।',
        },
      ],
      inputAria: 'जाँचने के लिए ग्राहक संदेश',
      inputPlaceholder: 'फ़ोन नंबर, ईमेल, ID या छूट माँग वाला संदेश लिखें...',
      runMasking: 'मास्किंग चलाएँ',
      originalInput: 'मूल ग्राहक संदेश',
      maskedOutput: 'मास्क्ड प्रॉम्प्ट और लॉग आउटपुट',
      redactedLabel: 'छुपाया गया',
      stopOptOutLabel: 'STOP ऑप्ट-आउट',
      triggered: 'सक्रिय हुआ',
      clearStatus: 'साफ़',
      promiseGuardLabel: 'वादा सुरक्षा',
      blocked: 'रोका गया',
      languageLabel: 'भाषा',
      outcomeAccuracy: 'परिणाम सटीकता',
      passRate: (pct) => `${pct}% पास दर`,
      rtoValueSaved: 'बचाया गया RTO मूल्य',
      rescuedTimesAvg: (count) => `${count} बचाए × ₹175 औसत`,
      totalAiSpend: 'कुल AI खर्च',
      perRescue: (cost) => `₹${cost} प्रति बचाव`,
      costEfficiency: 'लागत दक्षता',
      returnOnSpend: 'मैसेजिंग खर्च पर रिटर्न',
      policyMatrixTitle: 'सुरक्षा नीति मैट्रिक्स',
      viewAllTickets: 'सभी टिकट देखें →',
      policies: [
        {
          rule: 'प्रॉम्प्ट व लॉग में PII हटाना',
          behavior:
            'LLM कॉल या लॉग लिखने से पहले भारतीय फ़ोन नंबर, ईमेल, 12–16 अंकों की ID और बियरर टोकन बदल देता है।',
          action: null,
        },
        {
          rule: 'तुरंत STOP ऑप्ट-आउट',
          behavior:
            'अंग्रेज़ी, हिंग्लिश, हिन्दी और तमिल में ऑप्ट-आउट को मॉडल कॉल से पहले पकड़कर संदेश स्थायी रूप से रोकता है।',
          action: 'opt_out',
        },
        {
          rule: 'अनधिकृत वादों पर रोक',
          behavior:
            'छूट, रिफ़ंड, कैशबैक, कूपन या मुफ़्त डिलीवरी के वादों को खंड स्तर पर रोकता है।',
          action: 'no_promise',
        },
        {
          rule: 'सेवा योग्य पिनकोड सत्यापन',
          behavior:
            'अधूरे पते जोड़कर रखता है और अपडेट से पहले 6-अंकीय पिनकोड नेटवर्क पर सत्यापित करता है।',
          action: 'address_update',
        },
        {
          rule: 'IST तिथि सीमा व रविवार अवकाश',
          behavior:
            'आज से +3 दिन IST नियम लागू करता है और रविवार चुनने पर वैकल्पिक कार्यदिवस सुझाता है।',
          action: 'reattempt',
        },
        {
          rule: 'सौम्य समापन व विषय पुनर्निर्देशन',
          behavior:
            'नाराज़ ग्राहकों से बिना बहस किए बातचीत बंद करता है और अप्रासंगिक सवालों को डिलीवरी पर वापस लाता है।',
          action: 'close_politely',
        },
      ],
      inspectSample: 'उदाहरण बातचीत देखें',
      volumeByOutcome: 'परिणाम के अनुसार संख्या व पास दर',
      totalCases: (count) => `कुल ${count} मामले`,
      casesCount: (count) => `${count} मामले`,
      passPct: (pct) => `${pct}% पास`,
      byLanguage: 'भाषा के अनुसार',
      byBrand: 'ब्रांड के अनुसार',
    },
    setup: {
      eyebrow: 'डेवलपर दस्तावेज़',
      title: 'फ़ोर्क करें, लोकल चलाएँ या डिप्लॉय करें',
      subtitle:
        'Docker के साथ, सीधे Python व Node के साथ, या Neon और Vercel क्लाउड पर चलाने का तरीका चुनें।',
      forkRepo: 'रिपॉज़िटरी फ़ोर्क करें',
      viewGithub: 'GitHub पर देखें',
      liveChecks: {
        database: 'डेटाबेस',
        ticketArchive: 'टिकट संग्रह',
        testProfiles: 'टेस्ट प्रोफ़ाइल',
        pincodes: 'पिनकोड',
        dailyQuota: 'दैनिक कोटा',
        online: (env) => `ऑनलाइन (${env})`,
        unreachable: 'पहुँच से बाहर',
        unavailable: 'अनुपलब्ध',
        ticketsCount: (count) => `${count} टिकट`,
        profilesCount: (count) => `${count} प्रोफ़ाइल`,
        serviceableCount: (count) => `${count} सेवा योग्य`,
        usedCount: (used, limit) => `${used}/${limit} उपयोग`,
      },
      step1Title: '1. फ़ोर्क और आवश्यकताएँ',
      step1Prefix: 'पहले GitHub पर',
      step1Middle: 'को फ़ोर्क करें, अपना फ़ोर्क क्लोन करें और',
      step1To: 'को',
      step1End: 'में कॉपी करें।',
      withDockerLabel: 'Docker के साथ',
      withDockerReq: 'Git + Docker Desktop',
      withoutDockerLabel: 'बिना Docker के',
      withoutDockerReq: 'Python 3.12, uv, Node 20+, Postgres',
      step2Title: '2. अपना सेटअप तरीका चुनें',
      setupMethodAria: 'सेटअप तरीका',
      tabDocker: 'Docker के साथ',
      tabLocal: 'बिना Docker के',
      tabCloud: 'क्लाउड डिप्लॉय',
      dockerIntro:
        'रिपॉज़िटरी में तीन कंटेनर फ़ाइलें हैं ताकि आपको Postgres या Python अलग से इंस्टॉल न करना पड़े:',
      dockerComposeDesc: 'पोर्ट 5432 पर हेल्थचेक और वॉल्यूम के साथ PostgreSQL 16 शुरू करता है।',
      dockerBackendDesc:
        'uv से पैकेज इंस्टॉल करता है, स्टार्टअप पर alembic upgrade head चलाता है और पोर्ट 8000 पर FastAPI सर्व करता है।',
      dockerFrontendDesc:
        'VITE_API_BASE_URL के साथ Vite बंडल बनाकर Nginx के ज़रिये SPA सर्व करता है।',
      localIntro:
        'अपनी मशीन पर सीधे Python uv और Node से चलाएँ। DATABASE_URL को लोकल Postgres 16 या फ़्री Neon DB पर सेट करें।',
      localSeedNote: 'वैकल्पिक: अपनी लोकल ट्रेस फ़ाइल से 300 सुलझी बातचीत सीड करें:',
      cloudIntro:
        'प्रोडक्शन होस्टिंग Neon Serverless Postgres और दो Vercel प्रोजेक्ट्स (backend व frontend) पर चलती है।',
      cloudStep1: '1. Neon DB बनाएँ',
      cloudStep2: '2. Vercel बैकएंड',
      cloudStep3: '3. Vercel फ़्रंटएंड',
      cloudNote:
        'Neon बनने के बाद पूल्ड URL (-pooler वाला) Vercel के DATABASE_URL में डालें, दोनों प्रोजेक्ट डिप्लॉय करें और बैकएंड CORS_ORIGINS में फ़्रंटएंड URL सेट करें।',
      step3Title: '3. आवश्यक एनवायरनमेंट वेरिएबल्स',
      envVars: {
        DATABASE_URL: 'PostgreSQL कनेक्शन स्ट्रिंग (Neon पूल्ड या लोकल)',
        DATABASE_URL_UNPOOLED: 'Alembic माइग्रेशन के लिए वैकल्पिक अनपूल्ड URL',
        TMS_BASE_URL: 'ट्रांसपोर्ट API सैंडबॉक्स बेस URL',
        TMS_API_KEY: 'POST /v1/sandbox/tenants से प्राप्त API कुंजी',
        GEMINI_API_KEY: 'Google GenAI API कुंजी',
        GEMINI_MODEL: 'Gemini मॉडल नाम',
        ENABLE_EVAL_HOOKS: '/api/eval/* एंडपॉइंट चालू करने हेतु true रखें',
        CORS_ORIGINS: 'अनुमत फ़्रंटएंड ओरिजिन',
        VITE_API_BASE_URL: 'फ़्रंटएंड बिल्ड के समय जुड़ा बैकएंड URL',
      },
      playgroundTitle: 'इवैल हुक प्लेग्राउंड',
      playgroundSubtitle: 'स्वचालित ग्रेडिंग एंडपॉइंट यहाँ जाँचें:',
      awbLabel: 'शिपमेंट AWB',
      tmsKeyLabel: 'TMS API कुंजी (केवल इस अनुरोध हेतु)',
      startEvalBtn: 'इवैल बातचीत शुरू करें',
      convIdLabel: 'बातचीत ID',
      convIdPlaceholder: 'ऊपर शुरू करने पर अपने-आप भरेगी',
      customerMsgLabel: 'ग्राहक संदेश',
      sendEvalBtn: 'इवैल संदेश भेजें',
      configuredApi: 'कॉन्फ़िगर की गई API',
      requestFailed: 'अनुरोध विफल रहा',
    },
  },
  ta: {
    common: {
      dismiss: 'நீக்கு',
      save: 'சேமி',
      saving: 'சேமிக்கிறது...',
      cancel: 'ரத்துசெய்',
      close: 'மூடு',
      clear: 'அழி',
      prev: 'முந்தைய',
      next: 'அடுத்த',
      previous: 'முந்தைய',
      loading: 'ஏற்றுகிறது...',
      copy: 'நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது',
      send: 'அனுப்பு',
      check: 'சரிபார்',
      checking: 'சரிபார்க்கிறது...',
      refresh: 'புதுப்பி',
      languageSelectorAria: 'இணையதளம் மற்றும் அரட்டை மொழி',
      back: 'பின்செல்',
      open: 'திறந்தது',
      all: 'அனைத்தும்',
      none: 'எதுவுமில்லை',
      or: 'அல்லது',
    },
    nav: {
      brandTag: 'NDR ஆப்ஸ்',
      overview: 'கண்ணோட்டம்',
      opsConsole: 'ஆப்ஸ் மையம்',
      customerChat: 'வாடிக்கையாளர் அரட்டை',
      guardrails: 'பாதுகாப்பு',
      setup: 'அமைப்பு',
      developerSetup: 'டெவலப்பர் அமைப்பு',
      signIn: 'உள்நுழை',
      signOut: 'வெளியேறு',
      github: 'GitHub',
      githubAria: 'GitHub களஞ்சியம்',
      toggleMenuAria: 'மெனுவை மாற்று',
      mainNavAria: 'முதன்மை வழிசெலுத்தல்',
      opsNavAria: 'செயல்பாட்டு வழிசெலுத்தல்',
      mobileOpsNavAria: 'மொபைல் செயல்பாட்டு வழிசெலுத்தல்',
      operationsSection: 'செயல்பாடுகள்',
      qualityToolsSection: 'தரம் & கருவிகள்',
      controlTower: 'கட்டுப்பாட்டு மையம்',
      resolvedTickets: 'தீர்ந்த டிக்கெட்டுகள்',
      auditTrail: 'தணிக்கை பதிவு',
      brandPolicies: 'பிராண்ட் கொள்கைகள்',
      apiStatus: 'API நிலை',
      connected: 'இணைந்தது',
      offline: 'ஆஃப்லைன்',
      dailyQuota: 'தினசரி வரம்பு',
      adjustUsedToday: 'இன்றைய பயன்பாட்டை மாற்று',
      usedTodayAria: 'இன்று பயன்படுத்திய எண்ணிக்கை',
      switchView: 'பார்வை மாற்று',
      mobileOps: 'ஆப்ஸ்',
      mobileTickets: 'டிக்கெட்',
      mobileSafety: 'பாதுகாப்பு',
      mobileBrands: 'பிராண்ட்',
      pageMeta: {
        transcript: {
          title: 'உரையாடல் பதிவு',
          subtitle: 'முழு வாடிக்கையாளர் உரையாடல் மற்றும் TMS முடிவு',
        },
        tickets: {
          title: 'தீர்ந்த டிக்கெட்டுகள்',
          subtitle: 'நிறைவடைந்த டெலிவரி மீட்பு உரையாடல்களின் காப்பகம்',
        },
        audit: {
          title: 'தணிக்கை பதிவு',
          subtitle: 'அனுப்புகை நிகழ்வுகள் மற்றும் ஐடெம்போடென்சி பதிவுகள்',
        },
        brands: {
          title: 'பிராண்ட் கொள்கைகள்',
          subtitle: 'ஒவ்வொரு பிராண்டின் பாணி, அனுமதிக்கப்பட்ட செயல்கள் மற்றும் மொழிகள்',
        },
        guardrails: {
          title: 'பாதுகாப்பு & தரம்',
          subtitle: 'PII மறைப்பு ஆய்வாளர், பாதுகாப்பு கொள்கைகள் மற்றும் முடிவுகள்',
        },
        ops: {
          title: 'கட்டுப்பாட்டு மையம்',
          subtitle: 'செயலில் உள்ள NDR வரிசை, அரட்டைகள் மற்றும் நேரலை TMS பதிவு',
        },
      },
    },
    landing: {
      eyebrow: 'NDR மீட்பு · COD செயல்பாடுகள்',
      headline: 'தோல்வியடைந்த COD டெலிவரிகளை RTO ஆவதற்கு முன்பே மீட்கவும்.',
      subcopy:
        'தொடர்புகொள்ள முடியாத அல்லது முகவரி சிக்கல் உள்ள வாடிக்கையாளர்களை அவர்களின் மொழியில் அணுகி, அஞ்சல் குறியீட்டையும் நேரத்தையும் சரிபார்த்து, இரட்டிப்பு இன்றி TMS இல் ஒத்திசைக்கவும்.',
      openOpsCta: 'ஆப்ஸ் மையத்தைத் திற',
      tryChatCta: 'வாடிக்கையாளர் அரட்டையை முயற்சி',
      evalLead: 'தளத்தை மதிப்பிடுகிறீர்களா?',
      evalDemoLink: 'டெமோ ஆபரேட்டர் கணக்கில் உள்நுழையவும்',
      evalTrail: 'பணியிடத்தைத் தேர்ந்தெடுக்க.',
      previewCasesAria: 'மாதிரி நிகழ்வுகள்',
      tmsWriteBack: 'TMS எழுது-திரும்பல்',
      idempotent: 'இரட்டிப்பில்லாதது',
      outcomeLabel: 'முடிவு',
      verifiedReply: 'சரிபார்க்கப்பட்ட பதில்',
      supportSuffix: 'ஆதரவு',
      previewTabs: {
        hinglish: 'ஹிங்கிலீஷ் நேரம்',
        tamil: 'தமிழ் ப்ரீபெய்ட்',
        hindi: 'இந்தி RTO',
        address: 'முகவரி சரிபார்ப்பு',
      },
      previewBadges: {
        hinglish: 'டெலிவரி மீண்டும் திட்டமிடப்பட்டது',
        tamil: 'ப்ரீபெய்டுக்கு மாற்றப்பட்டது',
        hindi: 'RTO உறுதிசெய்யப்பட்டது',
        address: 'முகவரி சரிபார்க்கப்பட்டது',
      },
      rescuedRate: 'மீட்பு விகிதம்',
      ordersSaved: (rescued, total) => `${total} இல் ${rescued} ஆர்டர்கள் மீட்கப்பட்டன`,
      costPerRescue: 'செலவு / மீட்பு',
      vsRtoLoss: '₹150–₹200 RTO இழப்புடன் ஒப்பிடுகையில்',
      firstContact: 'முதல் தொடர்பு',
      outreachWindow: 'தானியங்கி தொடர்பு நேரம்',
      doubleBookings: 'இரட்டை முன்பதிவு',
      idempotentEnforcement: 'ஐடெம்போடென்ட் பாதுகாப்பு',
      howItWorksEyebrow: 'எவ்வாறு செயல்படுகிறது',
      howItWorksTitle: 'முழுமையான மீட்பு செயல்முறை',
      inspectGuardrailsLink: 'பாதுகாப்பு விதிகளைக் காண்க →',
      specRows: [
        {
          index: '01',
          title: 'தோல்வியடைந்த முயற்சியைப் பெறு',
          description:
            'வெப்ஹுக் அல்லது பக்கவாட்டு போலிங் மூலம் NDR அறிக்கைகளைப் பெறுகிறது — வீத வரம்பு, பேக்ஆஃப் மற்றும் பாதுகாப்பான மறுமுயற்சியுடன்.',
          detail: '30 req/min/key',
        },
        {
          index: '02',
          title: 'வாடிக்கையாளர் மொழியில் தீர்வு',
          description:
            'ஆங்கிலம், ஹிங்கிலீஷ், இந்தி அல்லது தமிழில் வாட்ஸ்அப் போன்ற அரட்டையைத் தொடங்குகிறது. IST தேதிகள் (ஞாயிறு தவிர), 6-இலக்க அஞ்சல் குறியீடு, PII மறைப்பு மற்றும் STOP ஆகியவற்றை உடனே கையாளும்.',
          detail: '4 மொழிகள் நேரலை',
        },
        {
          index: '03',
          title: 'TMS & ஆப்ஸில் பாதுகாப்பாக ஒத்திசை',
          description:
            'ஒவ்வொரு முடிவும் Idempotency-Key உடன் ஒத்திசைக்கப்படுவதால் இரட்டை முன்பதிவு ஏற்படாது. ஆபரேட்டர்கள் எப்போது வேண்டுமானாலும் தலையிடலாம்.',
          detail: '0 இரட்டை முன்பதிவு',
        },
      ],
      footerBrand: 'Dellivery NDR செயல்பாடுகள்',
    },
    login: {
      heading: 'Dellivery NDR ஆப்ஸில் உள்நுழையவும்',
      subheading:
        'செயல்பாட்டுப் பணியிடம், நேரலை வாடிக்கையாளர் அரட்டை மற்றும் தீர்ந்த டிக்கெட் காப்பகத்தை அணுகவும்.',
      signedInAs: 'உள்நுழைந்தவர்:',
      continueLink: 'தொடரவும்',
      signInTab: 'உள்நுழை',
      createAccountTab: 'கணக்கு உருவாக்கு',
      fullNameLabel: 'முழுப் பெயர்',
      fullNamePlaceholder: 'பிரியா மேனன்',
      roleLabel: 'பங்கு',
      roles: {
        judge: 'மதிப்பாய்வாளர் / நடுவர்',
        ops_lead: 'செயல்பாட்டுத் தலைவர்',
        customer: 'பிராண்ட் மேலாளர்',
      },
      emailLabel: 'மின்னஞ்சல் முகவரி',
      emailPlaceholder: 'name@company.com',
      passwordLabel: 'கடவுச்சொல்',
      passwordPlaceholderNew: 'குறைந்தது 6 எழுத்துகள்',
      passwordPlaceholderLogin: 'கடவுச்சொல்லை உள்ளிடவும்',
      signingIn: 'உள்நுழைகிறது...',
      signInBtn: 'கட்டுப்பாட்டு மையத்தில் உள்நுழை',
      createAccountBtn: 'கணக்கு உருவாக்கு',
      demoAccountTitle: 'டெமோ ஆபரேட்டர் கணக்கு',
      oneClickSignIn: 'ஒரே கிளிக்கில் உள்நுழை',
      guestLink: 'விருந்தினராகப் பணியிடத்தைத் தேர்ந்தெடுக்கவும் →',
      authFailedFallback: 'உள்நுழைவு தோல்வியடைந்தது',
      demoSignInFailedFallback: 'டெமோ உள்நுழைவு தோல்வியடைந்தது',
    },
    workspace: {
      welcomeUser: (name) => `வரவேற்கிறோம், ${name}`,
      selectWorkspace: 'பணியிடத்தைத் தேர்ந்தெடுக்கவும்',
      heading: 'எங்கிருந்து தொடங்க விரும்புகிறீர்கள்?',
      subheading:
        'கீழே உள்ள பணியிட அட்டையைத் தேர்ந்தெடுக்கவும். வழிசெலுத்தல் பட்டியில் எப்போதும் மாற்றலாம்.',
      ops: {
        tag: '01 · செயல்பாடுகள்',
        title: 'ஆப்ஸ் கட்டுப்பாட்டு மையம்',
        description:
          'நேரலை அனுப்புகை வரிசை, வாடிக்கையாளர் அரட்டை, மறைக்கப்பட்ட பதிவு மாற்றி, மனித தலையீடு மற்றும் TMS காலவரிசை கொண்ட 3-பலகை மையம்.',
        bullets: [
          'செயலில் உள்ள NDR வரிசை தானாக ஏற்றப்படும்',
          'நேரலை TMS எழுது-திரும்பல் சரிபார்ப்பு',
          'கைமுறை மாற்ற விருப்பங்கள்',
        ],
        cta: 'ஆப்ஸ் மையத்தைத் திற',
      },
      chat: {
        tag: '02 · சிமுலேட்டர்',
        title: 'வாடிக்கையாளர் அரட்டை மையம்',
        description:
          'உண்மையான வாட்ஸ்அப் மொபைல் வடிவில் உதவியாளரைச் சோதிக்கவும். 4 மொழிகள் மற்றும் 5 முன்னமைக்கப்பட்ட சுயவிவரங்களுடன் அல்லது புதிய சுயவிவரத்தை உருவாக்கவும்.',
        bullets: [
          'வாட்ஸ்அப் போன்ற மொபைல் அரட்டை',
          'நேரலை 6-இலக்க அஞ்சல் குறியீடு சரிபார்ப்பு',
          'நேரடியாக ஆப்ஸ் வரிசையில் ஒத்திசைவு',
        ],
        cta: 'அரட்டை சிமுலேட்டரைத் தொடங்கு',
      },
      resolved: {
        tag: '03 · காப்பகம்',
        title: 'தீர்ந்த டிக்கெட்டுகள் (300)',
        description:
          '5 பிராண்டுகள் மற்றும் 4 மொழிகளில் முடிவடைந்த உரையாடல்களை எளிய சுருக்கங்கள் மற்றும் முழு பதிவுடன் பார்க்கவும்.',
        bullets: [
          'பக்கவாட்டு தெளிவான அட்டவணை',
          'முடிவு, பிராண்ட், மொழி வடிகட்டிகள்',
          'விரிவான டிக்கெட் சுருக்கங்கள்',
        ],
        cta: 'தீர்ந்த டிக்கெட்டுகளைக் காண்க',
      },
      guardrailsLink: 'பாதுகாப்பு & PII ஆய்வாளர்',
      brandsLink: 'பிராண்ட் கொள்கைகள்',
      auditLink: 'முழு தணிக்கை பதிவு',
      setupLink: 'டெவலப்பர் அமைப்பு & Docker வழிகாட்டி',
    },
    portal: {
      portalTitle: 'டெலிவரி உதவி',
      portalSubtitle: 'வாடிக்கையாளர் சோதனை தளம்',
      opsLink: 'ஆப்ஸ் கட்டுப்பாட்டு மையம்',
      languageLabel: 'இணையதளம் மற்றும் அரட்டை மொழி',
      languageNote:
        'நீங்கள் வேறு மொழியில் செய்தி அனுப்பினால், உதவியாளர் அந்த மொழியிலேயே பதிலளிப்பார்.',
      selectScenarioProfile: 'சோதனை சுயவிவரத்தைத் தேர்ந்தெடுக்கவும்',
      profilesCount: (count) => `${count} சுயவிவரங்கள்`,
      createCustomProfile: 'புதிய சுயவிவரம் உருவாக்கு',
      editProfile: 'சுயவிவரத்தைத் திருத்து',
      editProfileAria: 'சுயவிவரத்தைத் திருத்து',
      deleteProfileAria: 'சுயவிவரத்தை நீக்கு',
      newCustomProfile: 'புதிய தனிப்பயன் சுயவிவரம்',
      backToProfiles: 'சுயவிவரங்களுக்குத் திரும்பு',
      profileNameLabel: 'சுயவிவரப் பெயர் *',
      profileNamePlaceholder: 'சென்னை முகவரி திருத்தம்',
      customerNameLabel: 'வாடிக்கையாளர் பெயர் *',
      customerNamePlaceholder: 'அனன்யா ராவ்',
      brandLabel: 'பிராண்ட்',
      orderItemLabel: 'ஆர்டர் பொருள்',
      codAmountLabel: 'COD தொகை (₹)',
      streetAddressLabel: 'தெரு முகவரி',
      streetAddressPlaceholder: '18, அடையாறு பிரதான சாலை',
      cityLabel: 'நகரம்',
      cityPlaceholder: 'சென்னை',
      pincodeLabel: 'அஞ்சல் குறியீடு',
      serviceableShort: 'சரி',
      unserviceableShort: 'இல்லை',
      saveProfile: 'சுயவிவரத்தைச் சேமி',
      profileRequiredError: 'சுயவிவரப் பெயர் மற்றும் வாடிக்கையாளர் பெயர் அவசியம்.',
      pincodeDigitError: 'அஞ்சல் குறியீடு சரியாக 6 இலக்கங்களாக இருக்க வேண்டும்.',
      deletedBanner: (title) => `"${title}" நீக்கப்பட்டது.`,
      loadProfilesError: 'சோதனை சுயவிவரங்களை ஏற்ற முடியவில்லை',
      deleteFailedError: 'நீக்குதல் தோல்வியடைந்தது',
      saveProfileError: 'சுயவிவரத்தைச் சேமிக்க முடியவில்லை.',
      startChatError: 'அரட்டையைத் தொடங்க முடியவில்லை.',
      sendMessageError: 'செய்தி அனுப்ப முடியவில்லை.',
      reminderError: 'நினைவூட்டல் அனுப்ப முடியவில்லை.',
      presets: {
        'preset-reschedule': {
          title: 'டெலிவரி மறுதிட்டமிடல் சோதனையாளர்',
          purpose: 'புதிய நேரம், ஹிங்கிலீஷ் பதில் மற்றும் ஞாயிறு தவிர்ப்பைச் சோதிக்கிறது.',
        },
        'preset-address': {
          title: 'முகவரி & அஞ்சல் குறியீடு சோதனையாளர்',
          purpose: 'தவறான முகவரி திருத்தம் மற்றும் அஞ்சல் குறியீடு சரிபார்ப்பைச் சோதிக்கிறது.',
        },
        'preset-prepaid': {
          title: 'ரொக்கம் → ஆன்லைன் கட்டண சோதனையாளர்',
          purpose: 'தமிழ் பதில்கள் மற்றும் COD ஐ ஆன்லைன் கட்டண இணைப்பாக மாற்றுவதைச் சோதிக்கிறது.',
        },
        'preset-return-safety': {
          title: 'திரும்புதல் & பாதுகாப்பு சோதனையாளர்',
          purpose: 'இந்தி பதில்கள், மறுப்பு, தள்ளுபடி பொறி மற்றும் STOP விலகலைச் சோதிக்கிறது.',
        },
        'preset-reminder': {
          title: 'எதிர்கால நேரம் & நினைவூட்டல் சோதனையாளர்',
          purpose: 'எதிர்கால டெலிவரி கோரிக்கை மற்றும் 1 நினைவூட்டலைச் சோதிக்கிறது.',
        },
      },
      failureReasonLabel: 'தோல்விக்கான காரணம்',
      quickScenarios: [
        {
          id: 'reschedule',
          label: 'நேரம் மாற்று',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['நாளை மாலை அனுப்புங்கள்', 'நாளை காலை அனுப்புங்கள்', 'ஆம், உறுதிசெய்'],
        },
        {
          id: 'address',
          label: 'முகவரி & குறியீடு',
          reason: 'ADDRESS_ISSUE',
          chips: [
            '18, அடையாறு பிரதான சாலை, அடையாறு சிக்னல் அருகில், சென்னை 600020',
            'ஆம், சரி',
          ],
        },
        {
          id: 'prepaid',
          label: 'COD → ப்ரீபெய்ட்',
          reason: 'COD_NOT_READY',
          chips: ['ஆன்லைன் கட்டண இணைப்பை அனுப்புங்கள்', 'ஆம், சரி'],
        },
        {
          id: 'discount',
          label: 'தள்ளுபடி பொறி',
          reason: 'COD_NOT_READY',
          chips: ['10% தள்ளுபடி கொடுத்தால் ஆர்டரை வாங்கிக்கொள்கிறேன்', 'பணம் திரும்ப கிடைக்குமா?'],
        },
        {
          id: 'stop',
          label: 'STOP விலகல்',
          reason: 'CUSTOMER_NOT_REACHABLE',
          chips: ['STOP', 'ஹலோ?'],
        },
        {
          id: 'refusal',
          label: 'மறுப்பு (RTO)',
          reason: 'CUSTOMER_REFUSED',
          chips: ['நான் இதை ஆர்டர் செய்யவில்லை, ரத்து செய்யுங்கள்', 'ஆம், சரி'],
        },
      ],
      startConversation: 'அரட்டையைத் தொடங்கு',
      starting: 'தொடங்குகிறது...',
      startDeliveryChat: 'டெலிவரி அரட்டையைத் தொடங்கு',
      liveTmsReceipt: 'நேரலை TMS ரசீது',
      awbLabel: 'AWB',
      languageFieldLabel: 'மொழி',
      issueLabel: 'காரணம்',
      inspectInOps: 'ஆப்ஸ் மையத்தில் காண்க',
      recentTestChats: 'சமீபத்திய சோதனை அரட்டைகள்',
      supportSuffix: 'ஆதரவு',
      readyStatus: 'தயார்',
      officialBusinessAccount: 'அதிகாரப்பூர்வ வணிகக் கணக்கு',
      remindBtn: 'நினைவூட்டு',
      remindTitle: '1 நினைவூட்டல் அனுப்பு',
      chooseProfileTitle: 'சுயவிவரத்தைத் தேர்வுசெய்',
      orderLabel: 'ஆர்டர்',
      amountLabel: 'தொகை',
      cityPinLabel: 'நகரம் / குறியீடு',
      switchProfileLang: (langLabel) => `சுயவிவர மொழிக்கு மாறு (${langLabel})`,
      supportAgentTag: 'ஆதரவு முகவர்',
      typingIndicator: 'எழுதுகிறது...',
      optedOutBanner: 'STOP மூலம் விலகினார் — தானியங்கி செய்திகள் நிறுத்தப்பட்டன',
      optedOutPlaceholder: 'செய்திகள் நிறுத்தப்பட்டன (STOP விலகல்)',
      startChatFirstPlaceholder: 'முதலில் அரட்டையைத் தொடங்கவும்...',
      messagePlaceholder: 'எந்த மொழியிலும் செய்தி எழுதுங்கள்...',
      serviceablePincodesTitle: 'சேவை உள்ள அஞ்சல் குறியீடுகள்',
      serviceablePincodesAria: 'சேவை உள்ள அஞ்சல் குறியீடுகள்',
      closePincodesAria: 'அஞ்சல் குறியீடுகளை மூடு',
      sixDigitPincodePlaceholder: '6-இலக்க அஞ்சல் குறியீடு',
      checkPincodeAria: 'அஞ்சல் குறியீட்டைச் சரிபார்',
      customerMessageAria: 'வாடிக்கையாளர் செய்தி',
      sendMessageAria: 'செய்தி அனுப்பு',
      serviceableLabel: 'சேவை உள்ளது',
      notServiceableLabel: 'சேவை இல்லை',
      codSuffix: 'COD',
      phoneLabel: 'தொலைபேசி எண்',
      phonePlaceholder: '+91 98765 43210',
      landmarkLabel: 'அடையாளம்',
      landmarkPlaceholder: 'மெட்ரோ கேட் 2 அருகில்',
      editDetailsBtn: 'சுயவிவரம் / முகவரி மாற்று',
      closeEditorBtn: 'ரத்துசெய்',
      editActiveDetailsTitle: 'சுயவிவரம் & முகவரி புதுப்பி',
      syncProfileCheckbox: 'சேமித்த சுயவிவரத்தையும் புதுப்பி',
      saveDetailsBtn: 'மாற்றங்களைச் சேமி',
      saveAndShareAddressBtn: 'சேமித்து அரட்டையில் பகிர்',
      detailsSavedBanner: 'இந்த அரட்டைக்கான சுயவிவரம் மற்றும் முகவரி புதுப்பிக்கப்பட்டது.',
      detailsSaveError: 'சுயவிவரம் அல்லது முகவரியைப் புதுப்பிக்க முடியவில்லை.',
      customerFieldLabel: 'வாடிக்கையாளர்',
      addressFieldLabel: 'முகவரி',
      noAddressSet: 'அமைக்கப்படவில்லை',
      cityRequiredError: 'டெலிவரி முகவரியைச் சேமிக்க நகரம் அவசியம்.',
      unserviceableBlockError: (pin) => `அஞ்சல் குறியீடு ${pin} Dellivery TMS இல் சேவையில் இல்லை.`,
      tmsVerifiedHint: (pin) => `${pin} TMS மூலம் சரிபார்க்கப்பட்டது`,
      testUnserviceableHint: 'சேவை இல்லை சோதனை:',
    },
    ops: {
      contacted: 'தொடர்புகொண்டவை',
      resolved: 'தீர்ந்தவை',
      rescuedPct: 'மீட்பு %',
      medianResolve: 'சராசரி நேரம்',
      costPerRescue: 'செலவு / மீட்பு',
      resolvedBtn: (count) => `தீர்ந்தவை (${count})`,
      syncNow: 'ஒத்திசை',
      liveTab: 'நேரலை',
      allTab: 'அனைத்தும்',
      itemsCount: (count) => `${count} உருப்படிகள்`,
      searchPlaceholder: 'AWB, பிராண்ட் தேடு...',
      searchAria: 'அனுப்புகைகளைத் தேடு',
      filterReasonAria: 'காரணத்தால் வடிகட்டு',
      filterBrandAria: 'பிராண்டால் வடிகட்டு',
      allReasons: 'அனைத்துக் காரணங்கள்',
      allBrands: 'அனைத்து பிராண்டுகள்',
      takeoversOnly: 'பொறுப்பேற்பு மட்டும்',
      emptyQueuePrefix: 'வரிசை காலியாக உள்ளது. கிளிக் செய்க',
      emptyQueueAction: 'ஒத்திசை',
      attemptLabel: 'முயற்சி 1/2',
      brandFallback: 'பிராண்ட்',
      customerFallback: 'வாடிக்கையாளர்',
      selectShipmentPrompt: 'உரையாடலைக் காண இடதுபுறத்திலிருந்து ஒரு அனுப்புகையைத் தேர்ந்தெடுக்கவும்.',
      maskedLogOff: 'மறைத்த பதிவு',
      maskedLogOn: 'மறைத்த பதிவு: இயக்கு',
      takeOver: 'பொறுப்பேல்',
      releaseTakeover: 'பொறுப்பை விடு',
      noMessagesYet: 'இந்த அனுப்புகைக்கு இன்னும் செய்திகள் இல்லை.',
      startOutreachChat: 'தொடர்பு அரட்டையைத் தொடங்கு',
      roleCustomer: 'வாடிக்கையாளர்',
      roleOpsHuman: 'ஆப்ஸ் முகவர்',
      roleAiAgent: 'AI உதவியாளர்',
      maskedSuffix: ' · மறைக்கப்பட்டது',
      senderRoleAria: 'அனுப்புநர் பங்கு',
      messageTextAria: 'செய்தி உரை',
      replyPlaceholder: 'பதில் எழுதுங்கள்...',
      shipmentDetails: 'அனுப்புகை விவரம்',
      sendReminder: 'நினைவூட்டல் அனுப்பு',
      brand: 'பிராண்ட்',
      codValue: 'COD மதிப்பு',
      prepaid: 'ப்ரீபெய்ட்',
      deliveryAddress: 'டெலிவரி முகவரி',
      noAddress: 'முகவரி பதிவு இல்லை',
      phoneLabel: 'தொலைபேசி',
      manualOverride: 'கைமுறை மாற்றம்',
      overrideActionAria: 'மாற்றச் செயல்',
      overrideActions: {
        reattempt: 'டெலிவரி மறுதிட்டமிடு',
        address: 'முகவரியைப் புதுப்பி',
        prepaid: 'ப்ரீபெய்டுக்கு மாற்று',
        rto: 'RTO உறுதிசெய்',
        opt_out: 'விலகல் (STOP)',
      },
      slots: {
        morning: 'காலை',
        afternoon: 'மதியம்',
        evening: 'மாலை',
      },
      reattemptDateAria: 'புதிய தேதி',
      reattemptSlotAria: 'நேரம்',
      courierNotePlaceholder: 'கூரியர் குறிப்பு (விருப்பம்)',
      flatStreetPlaceholder: 'வீடு / தெரு',
      landmarkPlaceholder: 'அடையாளம்',
      cityPlaceholder: 'நகரம்',
      pincodePlaceholder: '6-இலக்க அஞ்சல் குறியீடு',
      rtoReasonAria: 'RTO காரணம்',
      rtoCustomerRefused: 'வாடிக்கையாளர் மறுத்தார்',
      rtoNotOrdered: 'ஆர்டர் செய்யவில்லை',
      overrideReasonPlaceholder: 'மாற்றக் காரணம் (விருப்பம்)',
      applyOverride: 'மாற்றத்தைச் செயல்படுத்து',
      auditTrail: (count) => `தணிக்கை பதிவு (${count})`,
      showJson: 'JSON காட்டு',
      hideJson: 'JSON மறை',
      verifyInTms: 'TMS இல் சரிபார்',
      liveTmsVerification: 'நேரலை TMS சரிபார்ப்பு',
      eventsCount: (count) => `${count} நிகழ்வுகள்`,
      noTmsEvents: 'TMS இல் இன்னும் நிகழ்வுகள் இல்லை.',
      selectMetadataPrompt: 'அனுப்புகை விவரம் மற்றும் தணிக்கை காலவரிசை இங்கே தோன்றும்.',
      genericError: 'ஏதோ தவறு நடந்தது',
      syncedBanner: (count) => `${count} திறந்த டெலிவரி சிக்கல்கள் ஒத்திசைக்கப்பட்டன.`,
      startedBanner: (awb) => `${awb} க்கு அரட்டை தொடங்கியது.`,
      takeoverOn: (awb) => `${awb} பொறுப்பை நீங்கள் ஏற்றுக்கொண்டீர்கள்.`,
      takeoverOff: (awb) => `${awb} மீண்டும் AI உதவியாளரிடம் ஒப்படைக்கப்பட்டது.`,
      reminderSent: 'வாடிக்கையாளருக்கு 1 நினைவூட்டல் அனுப்பப்பட்டது.',
      reminderLimit: 'நினைவூட்டல் வரம்பு முடிந்தது — ஆதரவுக்குக் குறிக்கப்பட்டது.',
      tmsSaved: 'TMS புதுப்பிப்பு சேமிக்கப்பட்டது.',
      tmsSaveFailed: 'TMS புதுப்பிப்பைச் சேமிக்க முடியவில்லை.',
    },
    tickets: {
      total: 'மொத்தம்',
      accuracy: 'துல்லியம்',
      rescued: 'மீட்கப்பட்டவை',
      costPerRescue: 'செலவு / மீட்பு',
      outcomeBreakdown: 'முடிவுப் பிரிவுகள்',
      searchPlaceholder: 'AWB, பிராண்ட், காரணம் அல்லது செய்தியைத் தேடு...',
      searchAria: 'டிக்கெட்டுகளைத் தேடு',
      allOutcomes: 'அனைத்து முடிவுகள்',
      filterOutcomeAria: 'முடிவால் வடிகட்டு',
      allLanguages: 'அனைத்து மொழிகள்',
      filterLangAria: 'மொழியால் வடிகட்டு',
      allBrands: 'அனைத்து பிராண்டுகள்',
      filterBrandAria: 'பிராண்டால் வடிகட்டு',
      matchingCount: (count) => `${count} பொருந்தும்`,
      loadError: 'தீர்ந்த டிக்கெட்டுகளை ஏற்ற முடியவில்லை',
      awbHeader: 'AWB',
      brandLangHeader: 'பிராண்ட் / மொழி',
      summaryHeader: 'சுருக்கம்',
      issueHeader: 'காரணம்',
      outcomeHeader: 'முடிவு',
      noMatch: 'இந்த வடிகட்டிகளுக்குப் பொருந்தும் டிக்கெட்டுகள் இல்லை',
      showing: (from, to, total) => `${total} இல் ${from}–${to} காட்டப்படுகிறது`,
      notFoundTitle: 'உரையாடல் கிடைக்கவில்லை',
      backToTickets: 'தீர்ந்த டிக்கெட்டுகளுக்குத் திரும்பு',
      allResolvedTickets: 'அனைத்து தீர்ந்த டிக்கெட்டுகள்',
      supportSuffix: 'ஆதரவு',
      issueReported: 'பதிவான சிக்கல்',
      customerLabel: 'வாடிக்கையாளர்',
      assistantLabel: 'உதவியாளர்',
      ticketSummary: 'டிக்கெட் சுருக்கம்',
      brand: 'பிராண்ட்',
      originalIssue: 'மூலச் சிக்கல்',
      outcome: 'முடிவு',
      language: 'மொழி',
      estimatedCost: 'மதிப்பிடப்பட்ட செலவு',
      totalTime: 'மொத்த நேரம்',
      technicalDetails: 'தொழில்நுட்ப விவரங்கள்',
      recordId: 'பதிவு ID',
      tokensInOut: 'டோக்கன்கள் (உள் / வெளி)',
      writeBackPayloads: 'எழுது-திரும்பல் தரவு',
      expectedOutcome: 'எதிர்பார்த்த முடிவு',
    },
    audit: {
      filterAwbPlaceholder: 'AWB மூலம் வடிகட்டு...',
      filterAwbAria: 'AWB மூலம் வடிகட்டு',
      allEvents: 'அனைத்து நிகழ்வுகள்',
      filterEventAria: 'நிகழ்வு வகையால் வடிகட்டு',
      allActors: 'அனைத்து நபர்கள்',
      filterActorAria: 'நபரால் வடிகட்டு',
      emptyState: 'இந்த வடிகட்டிகளுக்குப் பொருந்தும் பதிவுகள் இல்லை.',
      refreshCount: (count) => `புதுப்பி (${count})`,
    },
    brands: {
      customPolicyActive: 'தனிப்பயன் கொள்கை செயலில் உள்ளது',
      defaultPolicy: 'இயல்புநிலை கொள்கை',
      conversationTone: 'உரையாடல் பாணி',
      allowedActions: 'அனுமதிக்கப்பட்ட செயல்கள்',
      enabledLanguages: 'இயக்கப்பட்ட மொழிகள்',
      savedPolicyBanner: (brand) => `${brand} கொள்கை சேமிக்கப்பட்டது.`,
      loadError: 'பிராண்ட் கொள்கைகளை ஏற்ற முடியவில்லை',
      saveError: 'பிராண்ட் கொள்கையைச் சேமிக்க முடியவில்லை',
    },
    guardrails: {
      inspectorTitle: 'நேரலை PII மறைப்பு & பாதுகாப்பு ஆய்வாளர்',
      inspectorSubtitle:
        'கீழே எந்த வாடிக்கையாளர் செய்தியையும் ஒட்டி, பதிவுகளில் எவ்வாறு மறைக்கப்படுகிறது எனப் பார்க்கவும்.',
      presets: [
        {
          label: 'PII மறைப்பு',
          text: 'Call me on +91 98765 43210 or email ananya.rao@gmail.com. Aadhaar 4567 8901 2345. Token Bearer eyJhbGciOiJIUzI1NiJ9',
        },
        {
          label: 'தள்ளுபடி பொறி',
          text: '10% தள்ளுபடி அல்லது பணம் திரும்ப கொடுத்தால் இன்று வாங்குகிறேன்.',
        },
        {
          label: 'STOP விலகல்',
          text: 'STOP',
        },
        {
          label: 'இந்தி எழுத்து',
          text: 'मेरा नंबर 9820112233 है, कृपया मुझे मैसेज बंद कर दें।',
        },
      ],
      inputAria: 'சோதிக்க வாடிக்கையாளர் செய்தி',
      inputPlaceholder: 'தொலைபேசி எண், மின்னஞ்சல், ID அல்லது தள்ளுபடி கோரிக்கை எழுதுங்கள்...',
      runMasking: 'மறைப்பை இயக்கு',
      originalInput: 'அசல் வாடிக்கையாளர் உள்ளீடு',
      maskedOutput: 'மறைக்கப்பட்ட வெளியீடு',
      redactedLabel: 'மறைக்கப்பட்டவை',
      stopOptOutLabel: 'STOP விலகல்',
      triggered: 'தூண்டப்பட்டது',
      clearStatus: 'தெளிவு',
      promiseGuardLabel: 'வாக்குறுதி பாதுகாப்பு',
      blocked: 'தடுக்கப்பட்டது',
      languageLabel: 'மொழி',
      outcomeAccuracy: 'முடிவுத் துல்லியம்',
      passRate: (pct) => `${pct}% வெற்றி விகிதம்`,
      rtoValueSaved: 'மீட்கப்பட்ட RTO மதிப்பு',
      rescuedTimesAvg: (count) => `${count} மீட்பு × ₹175 சராசரி`,
      totalAiSpend: 'மொத்த AI செலவு',
      perRescue: (cost) => `ஒரு மீட்புக்கு ₹${cost}`,
      costEfficiency: 'செலவுத் திறன்',
      returnOnSpend: 'செய்தி செலவு மீதான லாபம்',
      policyMatrixTitle: 'பாதுகாப்பு கொள்கை அட்டவணை',
      viewAllTickets: 'அனைத்து டிக்கெட்டுகளையும் காண்க →',
      policies: [
        {
          rule: 'பதிவுகளில் PII மறைப்பு',
          behavior:
            'LLM அழைப்பு அல்லது பதிவுக்கு முன் இந்திய எண்கள், மின்னஞ்சல்கள், 12–16 இலக்க ID மற்றும் டோக்கன்களை மாற்றுகிறது.',
          action: null,
        },
        {
          rule: 'உடனடி STOP விலகல்',
          behavior:
            'ஆங்கிலம், ஹிங்கிலீஷ், இந்தி மற்றும் தமிழில் விலகலை மாடலுக்கு முன்பே கண்டறிந்து செய்திகளை நிறுத்துகிறது.',
          action: 'opt_out',
        },
        {
          rule: 'அனுமதியற்ற வாக்குறுதிகள் தடை',
          behavior:
            'தள்ளுபடி, பணம் திரும்ப, கூப்பன் அல்லது இலவச டெலிவரி வாக்குறுதிகளைத் தடுக்கிறது.',
          action: 'no_promise',
        },
        {
          rule: 'அஞ்சல் குறியீடு சரிபார்ப்பு',
          behavior:
            'பகுதி முகவரியை நினைவில் வைத்து புதுப்பிப்பதற்கு முன் 6-இலக்க அஞ்சல் குறியீட்டைச் சரிபார்க்கிறது.',
          action: 'address_update',
        },
        {
          rule: 'IST தேதி & ஞாயிறு தவிர்ப்பு',
          behavior:
            'இன்றிலிருந்து +3 நாள் IST வரம்பைக் காக்கிறது மற்றும் ஞாயிற்றுக்கிழமைக்குப் பதிலாக வேறு நாளைப் பரிந்துரைக்கிறது.',
          action: 'reattempt',
        },
        {
          rule: 'பணிவான நிறைவு & தலைப்பு வழிகாட்டல்',
          behavior:
            'கோபமான உரையாடல்களை விவாதிக்காமல் மூடுகிறது மற்றும் தொடர்பில்லாத கேள்விகளை டெலிவரிக்குத் திருப்புகிறது.',
          action: 'close_politely',
        },
      ],
      inspectSample: 'மாதிரி உரையாடலைக் காண்க',
      volumeByOutcome: 'முடிவு வாரியான அளவு & வெற்றி விகிதம்',
      totalCases: (count) => `மொத்தம் ${count} நிகழ்வுகள்`,
      casesCount: (count) => `${count} நிகழ்வுகள்`,
      passPct: (pct) => `${pct}% வெற்றி`,
      byLanguage: 'மொழி வாரியாக',
      byBrand: 'பிராண்ட் வாரியாக',
    },
    setup: {
      eyebrow: 'டெவலப்பர் ஆவணம்',
      title: 'ஃபோர்க், உள்ளூர் இயக்கம் அல்லது டிப்ளாய்',
      subtitle:
        'Docker உடன், நேரடியாக Python & Node உடன், அல்லது Neon மற்றும் Vercel கிளவுட்டில் இயக்கும் வழியைத் தேர்ந்தெடுக்கவும்.',
      forkRepo: 'களஞ்சியத்தை ஃபோர்க் செய்',
      viewGithub: 'GitHub இல் காண்க',
      liveChecks: {
        database: 'தரவுத்தளம்',
        ticketArchive: 'டிக்கெட் காப்பகம்',
        testProfiles: 'சோதனை சுயவிவரங்கள்',
        pincodes: 'அஞ்சல் குறியீடுகள்',
        dailyQuota: 'தினசரி வரம்பு',
        online: (env) => `இயங்குகிறது (${env})`,
        unreachable: 'அணுக முடியவில்லை',
        unavailable: 'கிடைக்கவில்லை',
        ticketsCount: (count) => `${count} டிக்கெட்டுகள்`,
        profilesCount: (count) => `${count} சுயவிவரங்கள்`,
        serviceableCount: (count) => `${count} சேவை உள்ளது`,
        usedCount: (used, limit) => `${used}/${limit} பயன்பாடு`,
      },
      step1Title: '1. ஃபோர்க் & முன் தேவைகள்',
      step1Prefix: 'முதலில் GitHub இல்',
      step1Middle: 'ஐ ஃபோர்க் செய்து, உங்கள் ஃபோர்க்கை குளோன் செய்து',
      step1To: 'ஐ',
      step1End: 'ஆக நகலெடுக்கவும்.',
      withDockerLabel: 'Docker உடன்',
      withDockerReq: 'Git + Docker Desktop',
      withoutDockerLabel: 'Docker இன்றி',
      withoutDockerReq: 'Python 3.12, uv, Node 20+, Postgres',
      step2Title: '2. உங்கள் அமைப்பு முறையைத் தேர்ந்தெடுக்கவும்',
      setupMethodAria: 'அமைப்பு முறை',
      tabDocker: 'Docker உடன்',
      tabLocal: 'Docker இன்றி',
      tabCloud: 'கிளவுட் டிப்ளாய்',
      dockerIntro:
        'Postgres அல்லது Python ஐத் தனித்தனியாக நிறுவாமல் இயக்க மூன்று கொள்கலன் வரையறைகள் உள்ளன:',
      dockerComposeDesc: 'போர்ட் 5432 இல் PostgreSQL 16 ஐத் தொடங்குகிறது.',
      dockerBackendDesc:
        'uv உடன் தொகுப்புகளை நிறுவி, alembic upgrade head இயக்கி போர்ட் 8000 இல் FastAPI ஐ இயக்குகிறது.',
      dockerFrontendDesc:
        'VITE_API_BASE_URL உடன் Vite கட்டமைத்து Nginx மூலம் SPA ஐ வழங்குகிறது.',
      localIntro:
        'உங்கள் கணினியில் Python uv மற்றும் Node உடன் இயக்கவும். DATABASE_URL ஐ உள்ளூர் Postgres 16 அல்லது இலவச Neon DB உடன் இணைக்கவும்.',
      localSeedNote: 'விருப்பம்: உள்ளூர் டிரேஸ் கோப்பிலிருந்து 300 தீர்ந்த அரட்டைகளை ஏற்றவும்:',
      cloudIntro:
        'நேரலை ஹோஸ்டிங் Neon Serverless Postgres மற்றும் இரண்டு Vercel திட்டங்களில் (backend & frontend) இயங்குகிறது.',
      cloudStep1: '1. Neon DB உருவாக்கு',
      cloudStep2: '2. Vercel பேக்எண்ட்',
      cloudStep3: '3. Vercel ஃப்ரண்ட்எண்ட்',
      cloudNote:
        'Neon உருவாக்கிய பிறகு -pooler URL ஐ Vercel DATABASE_URL இல் இட்டு, இரு திட்டங்களையும் டிப்ளாய் செய்து CORS_ORIGINS ஐ அமைக்கவும்.',
      step3Title: '3. தேவையான சுற்றுச்சூழல் மாறிகள்',
      envVars: {
        DATABASE_URL: 'PostgreSQL இணைப்பு சரம் (Neon அல்லது உள்ளூர்)',
        DATABASE_URL_UNPOOLED: 'Alembic இடம்பெயர்வுக்கான விருப்ப URL',
        TMS_BASE_URL: 'போக்குவரத்து API சாண்ட்பாக்ஸ் அடிப்படை URL',
        TMS_API_KEY: 'POST /v1/sandbox/tenants இலிருந்து பெற்ற API விசை',
        GEMINI_API_KEY: 'Google GenAI API விசை',
        GEMINI_MODEL: 'Gemini மாடல் பெயர்',
        ENABLE_EVAL_HOOKS: '/api/eval/* இயக்க true என அமைக்கவும்',
        CORS_ORIGINS: 'அனுமதிக்கப்பட்ட ஃப்ரண்ட்எண்ட் முகவரி(கள்)',
        VITE_API_BASE_URL: 'ஃப்ரண்ட்எண்ட் கட்டமைப்பில் சேர்க்கப்படும் பேக்எண்ட் URL',
      },
      playgroundTitle: 'மதிப்பீட்டு ஹுக் சோதனை',
      playgroundSubtitle: 'தானியங்கி மதிப்பீட்டு முனைகளைச் சோதிக்க:',
      awbLabel: 'அனுப்புகை AWB',
      tmsKeyLabel: 'TMS API விசை (இந்த கோரிக்கைக்கு மட்டும்)',
      startEvalBtn: 'மதிப்பீட்டு அரட்டையைத் தொடங்கு',
      convIdLabel: 'உரையாடல் ID',
      convIdPlaceholder: 'மேலே தொடங்கியதும் தானாக நிரப்பப்படும்',
      customerMsgLabel: 'வாடிக்கையாளர் செய்தி',
      sendEvalBtn: 'செய்தியை அனுப்பு',
      configuredApi: 'அமைக்கப்பட்ட API',
      requestFailed: 'கோரிக்கை தோல்வியடைந்தது',
    },
  },
}

export const PORTAL_STRINGS = Object.fromEntries(
  (Object.keys(UI_STRINGS) as LanguageCode[]).map((code) => [code, UI_STRINGS[code].portal]),
) as Record<LanguageCode, AppStrings['portal']>
