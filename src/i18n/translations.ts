import type { AllocationType, ComplaintCategory, ComplaintStatus, DriverStatus, ExchangeStatus, Language, UserRole } from '../types';

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: 'English',
  ta: 'தமிழ்',
  si: 'සිංහල',
};

export const LANGUAGE_SHORT: Record<Language, string> = {
  en: 'EN',
  ta: 'தமிழ்',
  si: 'සිං',
};

export const UI_EXTRA_LABELS: Record<
  Language,
  {
    rideStatus: Record<'requested' | 'allocated' | 'in_progress' | 'completed' | 'cancelled' | 'exchanged', string>;
    missedOpportunity: string;
    noRides: string;
    province: string;
    exchangeReasonPlaceholder: string;
    exchangeSelectError: string;
    exchangeSubmitted: string;
    complaintError: string;
    defaultResolutionNote: string;
    standNamePlaceholder: string;
    cityPlaceholder: string;
  }
> = {
  en: {
    rideStatus: {
      requested: 'Requested',
      allocated: 'Allocated',
      in_progress: 'In progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
      exchanged: 'Exchanged',
    },
    missedOpportunity: 'Missed opportunity',
    noRides: 'No rides',
    province: 'Province',
    exchangeReasonPlaceholder: 'e.g. Fuel refill needed',
    exchangeSelectError: 'Select a peer driver and enter a short reason.',
    exchangeSubmitted: 'Exchange request submitted for confirmation and approval.',
    complaintError: 'Please complete the subject and description.',
    defaultResolutionNote: 'Reviewed and resolved by stand administrator.',
    standNamePlaceholder: 'e.g. Galle Face Green Stand',
    cityPlaceholder: 'e.g. Galle',
  },
  ta: {
    rideStatus: {
      requested: 'கோரப்பட்டது',
      allocated: 'ஒதுக்கப்பட்டது',
      in_progress: 'நடப்பில்',
      completed: 'முடிந்தது',
      cancelled: 'ரத்து',
      exchanged: 'மாற்றப்பட்டது',
    },
    missedOpportunity: 'தவறவிட்ட வாய்ப்பு',
    noRides: 'சவாரிகள் இல்லை',
    province: 'மாகாணம்',
    exchangeReasonPlaceholder: 'எ.கா. எரிபொருள் நிரப்ப வேண்டும்',
    exchangeSelectError: 'மற்றொரு சாரதியைத் தேர்ந்தெடுத்து குறுகிய காரணத்தை உள்ளிடவும்.',
    exchangeSubmitted: 'மாற்றக் கோரிக்கை உறுதிப்படுத்தல் மற்றும் அனுமதிக்காக அனுப்பப்பட்டது.',
    complaintError: 'தலைப்பு மற்றும் விவரங்களை முழுமையாக உள்ளிடவும்.',
    defaultResolutionNote: 'தரிப்பிட நிர்வாகியால் பரிசீலித்து தீர்க்கப்பட்டது.',
    standNamePlaceholder: 'எ.கா. காலி முகத்திடல் தரிப்பிடம்',
    cityPlaceholder: 'எ.கா. காலி',
  },
  si: {
    rideStatus: {
      requested: 'ඉල්ලා ඇත',
      allocated: 'වෙන්කර ඇත',
      in_progress: 'ක්‍රියාත්මකයි',
      completed: 'සම්පූර්ණයි',
      cancelled: 'අවලංගුයි',
      exchanged: 'හුවමාරු විය',
    },
    missedOpportunity: 'මඟහැරුණු අවස්ථාව',
    noRides: 'ගමන් නොමැත',
    province: 'පළාත',
    exchangeReasonPlaceholder: 'උදා: ඉන්ධන ලබාගැනීමට අවශ්‍යයි',
    exchangeSelectError: 'වෙනත් රියදුරෙකු තෝරා කෙටි හේතුවක් ඇතුළත් කරන්න.',
    exchangeSubmitted: 'හුවමාරු ඉල්ලීම තහවුරු කිරීම සහ අනුමැතිය සඳහා යොමු කෙරිණි.',
    complaintError: 'කරුණාකර මාතෘකාව සහ විස්තර සම්පූර්ණ කරන්න.',
    defaultResolutionNote: 'නැවතුම් පරිපාලක විසින් පරීක්ෂා කර විසඳන ලදී.',
    standNamePlaceholder: 'උදා: ගාලු මුවදොර නැවතුම',
    cityPlaceholder: 'උදා: ගාල්ල',
  },
};

export interface Translations {
  appName: string;
  tagline: string;
  login: {
    heroTitle: string;
    heroSubtitle: string;
    stat1Label: string;
    stat2Value: string;
    stat2Label: string;
    stat3Value: string;
    stat3Label: string;
    signInHeading: string;
    orExplore: string;
    roles: Record<UserRole, { title: string; desc: string }>;
    footer: string;
    connecting: string;
  };
  nav: {
    overview: string;
    locations: string;
    queue: string;
    operator: string;
    driver: string;
    exchanges: string;
    analytics: string;
    complaints: string;
    stands: string;
  };
  roles: Record<UserRole, string>;
  roleView: string;
  actions: {
    newRide: string;
    allocateNext: string;
    completeRide: string;
    complete: string;
    scanQr: string;
    addDriver: string;
    addStand: string;
    submitComplaint: string;
    requestExchange: string;
    submitExchange: string;
    submitReport: string;
    approve: string;
    reject: string;
    resolve: string;
    reviewResolve: string;
    exportCsv: string;
    runSimulation: string;
    testing: string;
    syncOffline: string;
    syncNow: string;
    markAllRead: string;
    signOut: string;
    cancel: string;
    confirmAllocate: string;
    assignQueueNo: string;
    createStand: string;
    returnToStand: string;
    manageQueue: string;
    fullAnalytics: string;
    showQrPass: string;
    verify: string;
    useCamera: string;
    uploadImage: string;
    confirmUseDriver: string;
    switchHere: string;
    activeStand: string;
  };
  kpi: {
    totalDrivers: string;
    available: string;
    absent: string;
    onRide: string;
    ridesToday: string;
    fairnessIndex: string;
    pendingRecovery: string;
    nextEligible: string;
    capacity: string;
    currentlyOnRide: string;
    pendingRecoveryShort: string;
    fairnessShort: string;
    avgRidesPerDriver: string;
    todayAtStand: string;
    minMaxSpread: string;
    spread: string;
    totalMissedTurns: string;
    trackedForRecovery: string;
    varianceAdjusted: string;
  };
  status: Record<DriverStatus, string>;
  statusShort: Record<DriverStatus, string>;
  allocationType: Record<AllocationType, string>;
  exchangeStatus: Record<ExchangeStatus, string>;
  complaintCategory: Record<ComplaintCategory, string>;
  complaintStatus: Record<ComplaintStatus, string>;
  overview: {
    activeRides: string;
    noActiveRides: string;
    queueSequenceTitle: string;
    cursorAt: string;
    avgRide: string;
    dailyDistTitle: string;
    recentActivity: string;
    noActivity: string;
    noDriverAvailable: string;
  };
  queue: {
    allStatuses: string;
    turnRecoveryPriority: string;
    verificationTitle: string;
    verificationSub: string;
    missedTurnsTitle: string;
    missedTurnsSub: string;
    readyForRecovery: string;
    waitingForReturn: string;
    availabilityStatus: string;
    actions: string;
    next: string;
    pending: string;
    now: string;
    noMatch: string;
    registerTitle: string;
    fullName: string;
    plateNumber: string;
    vehicleColor: string;
  };
  operator: {
    activeInProgress: string;
    noActiveProgress: string;
    pendingTransfers: string;
    noPendingTransfers: string;
    recentlyCompleted: string;
    liveStandQueue: string;
    covering: string;
  };
  driver: {
    welcome: string;
    viewAs: string;
    permanentQueueNo: string;
    queuePosition: string;
    paused: string;
    estWait: string;
    completedToday: string;
    myAvailability: string;
    nextEligibleAtStand: string;
    myMissedTurns: string;
    noMissedTurns: string;
    restoredPriority: string;
    savedUntilReturn: string;
    noExchangeableRide: string;
    activeTrip: string;
    transferTo: string;
    chooseDriver: string;
    reason: string;
    thisWeek: string;
    thisMonth: string;
    allTime: string;
    recentTrips: string;
    noTrips: string;
  };
  exchanges: {
    title: string;
    subtitle: string;
    all: string;
    pending: string;
    approved: string;
    rejected: string;
    originalDriver: string;
    actualDriver: string;
    trip: string;
    reason: string;
    status: string;
    action: string;
    finalized: string;
    noExchanges: string;
    historyTitle: string;
    route: string;
    allocationRule: string;
    fareLkr: string;
  };
  analytics: {
    daily: string;
    weekly: string;
    monthly: string;
    allTime: string;
    chartDistTitle: string;
    breakdownTitle: string;
    completedRides: string;
    missedTurns: string;
    preparing: string;
  };
  complaints: {
    driver: string;
    category: string;
    subject: string;
    details: string;
    subjectPlaceholder: string;
    detailsPlaceholder: string;
    historyTitle: string;
    noComplaints: string;
    resolution: string;
    resolutionPlaceholder: string;
  };
  stands: {
    title: string;
    subtitle: string;
    driversLabel: string;
    readyLabel: string;
    cursorLabel: string;
    baseLabel: string;
    avgLabel: string;
    createTitle: string;
    standName: string;
    city: string;
    province: string;
    capacity: string;
    avgMin: string;
    baseLkr: string;
  };
  modals: {
    newRideTitle: string;
    autoSelected: string;
    noneAvailable: string;
    pickup: string;
    destination: string;
    passengers: string;
    estFare: string;
    allocationMode: string;
    autoFairQueue: string;
    manualOverride: string;
    qrViewTitle: string;
    qrScanTitle: string;
    verificationToken: string;
    cameraPrompt: string;
    orEnterToken: string;
    verifiedSuccess: string;
    notificationsTitle: string;
    noNotifications: string;
    offlineQueueTitle: string;
    unread: string;
  };
  locations: {
    title: string;
    subtitle: string;
    driversLayer: string;
    passengersLayer: string;
    allDrivers: string;
    activeRides: string;
    noActiveRides: string;
    noDrivers: string;
    liveGps: string;
    pinnedLocation: string;
    nearStand: string;
    shareMyGps: string;
    stopSharing: string;
    sharingActive: string;
    sharingOff: string;
    updateGps: string;
    resetToStand: string;
    pinOnMap: string;
    pinModeActive: string;
    cancelPin: string;
    usePassengerGps: string;
    viewOnMap: string;
    locating: string;
    standHub: string;
    pickup: string;
    destination: string;
    distance: string;
    duration: string;
    suggestedFare: string;
    calculatingRoute: string;
    routeError: string;
    retry: string;
    searchPlaceError: string;
    mapsUnavailable: string;
    mapsUnavailableDesc: string;
    quotaExceededTitle: string;
    quotaExceededBody: string;
    quotaExceededLink: string;
    myLiveLocation: string;
    myLocationDesc: string;
    noGpsShared: string;
    updatedAt: string;
    clickMapToPinDriver: string;
    driverPinned: string;
    gpsShared: string;
    gpsStopped: string;
    locationReset: string;
    searchPickupPlaceholder: string;
    searchDestPlaceholder: string;
    standResolving: string;
    showRoute: string;
  };
  common: {
    searchPlaceholder: string;
    queueNo: string;
    driver: string;
    vehicle: string;
    ridesToday: string;
    estWait: string;
    recovery: string;
    offlineMode: string;
    onlineMode: string;
    signInGoogle: string;
    enterDemo: string;
    stand: string;
    language: string;
    min: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'TukQueue',
    tagline: 'Fair ride allocation & intelligent queue management for Sri Lankan three-wheeler stands.',
    login: {
      heroTitle: 'Fair ride allocation built for Sri Lankan three-wheeler stands.',
      heroSubtitle:
        'Permanent queue numbering, automatic missed-turn recovery, verified QR handoffs, digital ride exchanges, and multilingual dashboards in English, தமிழ், and සිංහල.',
      stat1Label: 'Transparent queue turns',
      stat2Value: '3 Lang',
      stat2Label: 'EN · தமிழ் · සිංහල',
      stat3Value: 'Zero',
      stat3Label: 'Lost absence opportunities',
      signInHeading: 'Sign in to TukQueue',
      orExplore: 'Or explore interactive stand workspace',
      roles: {
        admin: {
          title: 'Stand Administrator',
          desc: 'Queue fairness, multi-stand setup, approvals & reports',
        },
        operator: {
          title: 'Ride Operator',
          desc: 'Dispatch rides, scan driver QR codes & confirm completions',
        },
        driver: {
          title: 'Three-Wheeler Driver',
          desc: 'Queue position, ETA wait time, QR pass & ride exchanges',
        },
      },
      footer: 'TukQueue · Sri Lanka Three-Wheeler Fair Dispatch Platform',
      connecting: 'Connecting...',
    },
    nav: {
      overview: 'Dashboard',
      locations: 'Live Map',
      queue: 'Live Queue',
      operator: 'Operator Desk',
      driver: 'Driver Portal',
      exchanges: 'Ride Exchanges',
      analytics: 'Fairness Analytics',
      complaints: 'Complaints',
      stands: 'Stands',
    },
    roles: {
      admin: 'Admin View',
      operator: 'Ride Operator View',
      driver: 'Driver View',
    },
    roleView: 'Role View',
    actions: {
      newRide: 'New Ride Request',
      allocateNext: 'Allocate Next Ride',
      completeRide: 'Complete Ride',
      complete: 'Complete',
      scanQr: 'Scan Driver QR',
      addDriver: 'Register Driver',
      addStand: 'Add Stand',
      submitComplaint: 'Submit Complaint',
      requestExchange: 'Request Exchange',
      submitExchange: 'Submit Exchange Request',
      submitReport: 'Submit Report',
      approve: 'Approve',
      reject: 'Reject',
      resolve: 'Resolve',
      reviewResolve: 'Review & Resolve',
      exportCsv: 'Export CSV',
      runSimulation: 'Run 9-Scenario Test',
      testing: 'Testing...',
      syncOffline: 'Sync Queue',
      syncNow: 'Sync Now',
      markAllRead: 'Mark all read',
      signOut: 'Sign Out',
      cancel: 'Cancel',
      confirmAllocate: 'Confirm & Allocate',
      assignQueueNo: 'Assign Queue Number',
      createStand: 'Create Stand',
      returnToStand: 'Return to Stand',
      manageQueue: 'Manage Queue',
      fullAnalytics: 'Full Analytics',
      showQrPass: 'Show My QR Pass',
      verify: 'Verify',
      useCamera: 'Use Camera',
      uploadImage: 'Upload Image',
      confirmUseDriver: 'Confirm & Use Driver',
      switchHere: 'Switch Here',
      activeStand: 'Active Stand',
    },
    kpi: {
      totalDrivers: 'Total Drivers',
      available: 'Available',
      absent: 'Absent / Away',
      onRide: 'On a Ride',
      ridesToday: 'Rides Today',
      fairnessIndex: 'Fairness Score',
      pendingRecovery: 'Pending Recoveries',
      nextEligible: 'Next Eligible Driver',
      capacity: 'Capacity',
      currentlyOnRide: 'currently on a ride',
      pendingRecoveryShort: 'pending recovery',
      fairnessShort: 'Fairness',
      avgRidesPerDriver: 'Average Rides / Driver',
      todayAtStand: 'Today at this stand',
      minMaxSpread: 'Min – Max Spread',
      spread: 'Spread',
      totalMissedTurns: 'Total Missed Turns',
      trackedForRecovery: 'Tracked for recovery',
      varianceAdjusted: 'Variance-adjusted index',
    },
    status: {
      available: 'Available',
      temporarily_absent: 'Temporarily Absent',
      on_ride: 'On a Ride',
      on_break: 'On Break',
      offline: 'Offline',
    },
    statusShort: {
      available: 'Ready',
      temporarily_absent: 'Absent',
      on_ride: 'On ride',
      on_break: 'Break',
      offline: 'Offline',
    },
    allocationType: {
      normal_queue: 'Normal queue',
      turn_recovery: 'Turn recovery',
      absence_cover: 'Absence cover',
      ride_exchange: 'Ride exchange',
      manual_override: 'Manual override',
    },
    exchangeStatus: {
      pending_peer: 'Pending peer',
      pending_approval: 'Pending approval',
      approved: 'Approved',
      rejected: 'Rejected',
    },
    complaintCategory: {
      unfair_allocation: 'Unfair Ride Allocation',
      unauthorized_transfer: 'Unauthorized Ride Transfer',
      incorrect_queue: 'Incorrect Queue Update',
      driver_dispute: 'Driver Dispute',
    },
    complaintStatus: {
      open: 'Open',
      reviewing: 'Reviewing',
      resolved: 'Resolved',
      dismissed: 'Dismissed',
    },
    overview: {
      activeRides: 'Active Rides',
      noActiveRides: 'All drivers are currently waiting at the stand.',
      queueSequenceTitle: 'Current Stand Queue Sequence',
      cursorAt: 'Cursor at',
      avgRide: 'Avg ride',
      dailyDistTitle: 'Daily Ride Distribution per Driver',
      recentActivity: 'Recent Stand Activity',
      noActivity: 'No stand events logged yet.',
      noDriverAvailable: 'No driver currently available',
    },
    queue: {
      allStatuses: 'All Statuses',
      turnRecoveryPriority: 'Turn Recovery Priority',
      verificationTitle: 'Smart Queue Algorithm Verification',
      verificationSub: 'Executed live against the queue allocation & turn recovery engine.',
      missedTurnsTitle: 'Pending Missed Turns & Recovery Opportunities',
      missedTurnsSub: 'Absent drivers are never removed; turns restore automatically on return.',
      readyForRecovery: 'Ready for Recovery',
      waitingForReturn: 'Waiting for Return',
      availabilityStatus: 'Availability Status',
      actions: 'Actions',
      next: 'Next',
      pending: 'pending',
      now: 'Now',
      noMatch: 'No drivers match your search or status filter.',
      registerTitle: 'Register New Driver',
      fullName: 'Full Name',
      plateNumber: 'Three-Wheeler Plate Number',
      vehicleColor: 'Vehicle Color',
    },
    operator: {
      activeInProgress: 'Active Rides in Progress',
      noActiveProgress: 'No active rides right now. Allocate a new ride request to dispatch the next eligible driver.',
      pendingTransfers: 'Pending Ride Transfers',
      noPendingTransfers: 'No ride exchanges awaiting operator approval.',
      recentlyCompleted: 'Recently Completed',
      liveStandQueue: 'Live Stand Queue',
      covering: 'Covering',
    },
    driver: {
      welcome: 'Welcome',
      viewAs: 'View as',
      permanentQueueNo: 'Permanent Queue Number',
      queuePosition: 'Queue Position',
      paused: 'Paused',
      estWait: 'Est. Wait',
      completedToday: 'Completed Today',
      myAvailability: 'My Availability Status',
      nextEligibleAtStand: 'Next eligible at stand',
      myMissedTurns: 'My Pending Missed Turns',
      noMissedTurns: 'You have no missed ride turns awaiting recovery.',
      restoredPriority: 'Restored — Priority Next',
      savedUntilReturn: 'Saved until return',
      noExchangeableRide: 'No active rides are currently open for exchange at this stand.',
      activeTrip: 'Active trip',
      transferTo: 'Transfer To Driver',
      chooseDriver: 'Choose available driver...',
      reason: 'Reason',
      thisWeek: 'This Week',
      thisMonth: 'This Month',
      allTime: 'All Time',
      recentTrips: 'Recent Trips',
      noTrips: 'No recorded trips yet.',
    },
    exchanges: {
      title: 'Digital Ride Exchanges',
      subtitle: 'Tracks original driver, actual driver, approval status, and automatic opportunity credits.',
      all: 'All',
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      originalDriver: 'Original Driver',
      actualDriver: 'Actual Driver',
      trip: 'Trip',
      reason: 'Reason',
      status: 'Status',
      action: 'Action',
      finalized: 'Finalized',
      noExchanges: 'No ride exchanges match this filter.',
      historyTitle: 'Allocation & Ride History Ledger',
      route: 'Route',
      allocationRule: 'Allocation Rule',
      fareLkr: 'Fare (LKR)',
    },
    analytics: {
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
      allTime: 'All Time',
      chartDistTitle: 'Ride Distribution vs Missed Turns',
      breakdownTitle: 'Allocation Breakdown',
      completedRides: 'Completed Rides',
      missedTurns: 'Missed Turns',
      preparing: 'Preparing...',
    },
    complaints: {
      driver: 'Driver',
      category: 'Category',
      subject: 'Subject',
      details: 'Details',
      subjectPlaceholder: 'Short summary of issue',
      detailsPlaceholder: 'Describe what happened, including approximate time or ride.',
      historyTitle: 'Complaints & Resolution History',
      noComplaints: 'No complaints submitted for this stand.',
      resolution: 'Resolution',
      resolutionPlaceholder: 'Write resolution note...',
    },
    stands: {
      title: 'Registered Three-Wheeler Stands',
      subtitle: 'Each stand operates an isolated queue, driver roster, ride history, and complaint ledger.',
      driversLabel: 'Drivers',
      readyLabel: 'Ready',
      cursorLabel: 'Cursor',
      baseLabel: 'Base',
      avgLabel: 'Avg',
      createTitle: 'Create Three-Wheeler Stand',
      standName: 'Stand Name',
      city: 'City',
      province: 'Province / District',
      capacity: 'Capacity',
      avgMin: 'Avg Min',
      baseLkr: 'Base LKR',
    },
    modals: {
      newRideTitle: 'Register & Allocate Ride',
      autoSelected: 'Auto-selected',
      noneAvailable: 'None available',
      pickup: 'Pickup Location',
      destination: 'Destination',
      passengers: 'Passengers',
      estFare: 'Est. Fare (LKR)',
      allocationMode: 'Allocation Mode',
      autoFairQueue: 'Automatic Fair Queue (Recommended)',
      manualOverride: 'Manual Override',
      qrViewTitle: 'Driver Digital QR Pass',
      qrScanTitle: 'Verify Driver QR Code',
      verificationToken: 'Verification Token',
      cameraPrompt: 'Start live camera or upload a QR image',
      orEnterToken: 'Or enter QR token, plate, or queue number (e.g. 02)',
      verifiedSuccess: 'Driver Identity Verified',
      notificationsTitle: 'Notifications',
      noNotifications: 'No notifications yet for this stand.',
      offlineQueueTitle: 'Offline Action Queue',
      unread: 'Unread',
    },
    locations: {
      title: 'Live Driver & Passenger Map',
      subtitle: 'Track stand drivers, passenger pickup points, and active trip routes.',
      driversLayer: 'Drivers',
      passengersLayer: 'Passengers',
      allDrivers: 'Driver Locations',
      activeRides: 'Active Passenger Rides',
      noActiveRides: 'No active passenger rides with routes right now.',
      noDrivers: 'No drivers match your search.',
      liveGps: 'Live GPS',
      pinnedLocation: 'Pinned',
      nearStand: 'Near stand',
      shareMyGps: 'Share Live GPS',
      stopSharing: 'Stop Sharing',
      sharingActive: 'Live GPS active',
      sharingOff: 'Not sharing GPS',
      updateGps: 'Refresh GPS',
      resetToStand: 'Reset to Stand',
      pinOnMap: 'Pin on Map',
      pinModeActive: 'Click map to place pin',
      cancelPin: 'Cancel Pin',
      usePassengerGps: 'Use Passenger GPS',
      viewOnMap: 'View on Map',
      locating: 'Locating...',
      standHub: 'Stand Hub',
      pickup: 'Pickup',
      destination: 'Destination',
      distance: 'Distance',
      duration: 'ETA',
      suggestedFare: 'Suggested fare',
      calculatingRoute: 'Calculating route...',
      routeError: 'Could not load route right now.',
      retry: 'Retry',
      searchPlaceError: 'Could not search places right now.',
      mapsUnavailable: 'Interactive map is unavailable',
      mapsUnavailableDesc: 'Location coordinates and manual pickup/destination entry remain available.',
      quotaExceededTitle: 'Google Maps quota limit reached',
      quotaExceededBody: 'The demo Maps key has reached its usage limit. Wait for quota reset or link your own billing key.',
      quotaExceededLink: 'Resolve quota limits',
      myLiveLocation: 'My Live Location',
      myLocationDesc: 'Opt in to share your GPS position so operators can see your distance from the stand and passengers.',
      noGpsShared: 'Using stand position estimate until you share GPS or pin a location.',
      updatedAt: 'Updated',
      clickMapToPinDriver: 'Click anywhere on the map to pin the selected driver location',
      driverPinned: 'Driver location pinned on map.',
      gpsShared: 'Live GPS location updated.',
      gpsStopped: 'Stopped sharing live GPS location.',
      locationReset: 'Driver location reset to stand estimate.',
      searchPickupPlaceholder: 'Search pickup place in Sri Lanka...',
      searchDestPlaceholder: 'Search destination in Sri Lanka...',
      standResolving: 'Locating stand on map...',
      showRoute: 'Route',
    },
    common: {
      searchPlaceholder: 'Search driver, queue #, or plate...',
      queueNo: 'Queue #',
      driver: 'Driver',
      vehicle: 'Vehicle Plate',
      ridesToday: 'Today',
      estWait: 'Est. Wait',
      recovery: 'Recovery',
      offlineMode: 'Offline Queue Active',
      onlineMode: 'Connected',
      signInGoogle: 'Sign in with Google',
      enterDemo: 'Open Interactive Workspace',
      stand: 'Active Stand',
      language: 'Language',
      min: 'min',
    },
  },
  ta: {
    appName: 'TukQueue',
    tagline: 'இலங்கை முச்சக்கரவண்டி தரிப்பிடங்களுக்கான நியாயமான சவாரி பகிர்வு மற்றும் வரிசை மேலாண்மை அமைப்பு.',
    login: {
      heroTitle: 'இலங்கை முச்சக்கரவண்டி தரிப்பிடங்களுக்கான நியாயமான சவாரி ஒதுக்கீடு.',
      heroSubtitle:
        'நிரந்தர வரிசை எண், தவறவிட்ட வாய்ப்பு தானியங்கி மீட்பு, QR சரிபார்ப்பு, டிஜிட்டல் சவாரி மாற்றம் மற்றும் தமிழ், සිංහල, English ஆகிய மூன்று மொழி வசதிகள்.',
      stat1Label: 'வெளிப்படையான வரிசை முறை',
      stat2Value: '3 மொழி',
      stat2Label: 'தமிழ் · සිංහල · EN',
      stat3Value: 'பூஜ்யம்',
      stat3Label: 'இழந்த வாய்ப்புகள்',
      signInHeading: 'TukQueue-இல் உள்நுழையவும்',
      orExplore: 'அல்லது பணித்தளத்தை நேரடியாகப் பார்க்கவும்',
      roles: {
        admin: {
          title: 'தரிப்பிட நிர்வாகி',
          desc: 'வரிசை நியாயம், பல தரிப்பிட நிர்வாகம், அனுமதிகள் மற்றும் அறிக்கைகள்',
        },
        operator: {
          title: 'சவாரி இயக்குநர்',
          desc: 'சவாரிகளை ஒதுக்குதல், QR ஸ்கேன் செய்தல் மற்றும் முடிவை உறுதிப்படுத்தல்',
        },
        driver: {
          title: 'முச்சக்கரவண்டி சாரதி',
          desc: 'வரிசை நிலை, காத்திருப்பு நேரம், QR அட்டை மற்றும் சவாரி மாற்றம்',
        },
      },
      footer: 'TukQueue · இலங்கை முச்சக்கரவண்டி நியாயப் பகிர்வு தளம்',
      connecting: 'இணைக்கிறது...',
    },
    nav: {
      overview: 'முகப்பு',
      locations: 'நேரடி வரைபடம்',
      queue: 'நேரடி வரிசை',
      operator: 'இயக்குநர் மேசை',
      driver: 'சாரதி பக்கம்',
      exchanges: 'சவாரி மாற்றம்',
      analytics: 'நியாயப் பகுப்பாய்வு',
      complaints: 'புகார்கள்',
      stands: 'தரிப்பிடங்கள்',
    },
    roles: {
      admin: 'நிர்வாகி பார்வை',
      operator: 'இயக்குநர் பார்வை',
      driver: 'சாரதி பார்வை',
    },
    roleView: 'பங்கு பார்வை',
    actions: {
      newRide: 'புதிய சவாரி கோரிக்கை',
      allocateNext: 'அடுத்த சவாரியை ஒதுக்கு',
      completeRide: 'சவாரியை முடி',
      complete: 'முடி',
      scanQr: 'QR ஸ்கேன் செய்',
      addDriver: 'சாரதியை பதிவு செய்',
      addStand: 'தரிப்பிடம் சேர்',
      submitComplaint: 'புகார் சமர்ப்பி',
      requestExchange: 'மாற்றம் கோரு',
      submitExchange: 'மாற்றக் கோரிக்கை அனுப்பு',
      submitReport: 'புகாரை அனுப்பு',
      approve: 'அனுமதி',
      reject: 'நிராகரி',
      resolve: 'தீர்த்து வை',
      reviewResolve: 'பரிசீலித்து தீர்க்கவும்',
      exportCsv: 'CSV பதிவிறக்கு',
      runSimulation: '9-சோதனை இயக்கு',
      testing: 'சோதிக்கிறது...',
      syncOffline: 'ஒத்திசை',
      syncNow: 'இப்போது ஒத்திசை',
      markAllRead: 'அனைத்தையும் படித்ததாக',
      signOut: 'வெளியேறு',
      cancel: 'ரத்து செய்',
      confirmAllocate: 'உறுதிப்படுத்தி ஒதுக்கு',
      assignQueueNo: 'வரிசை எண் வழங்கு',
      createStand: 'தரிப்பிடம் உருவாக்கு',
      returnToStand: 'தரிப்பிடத்திற்கு திரும்பு',
      manageQueue: 'வரிசையை நிர்வகி',
      fullAnalytics: 'முழுப் பகுப்பாய்வு',
      showQrPass: 'எனது QR அட்டை',
      verify: 'சரிபார்',
      useCamera: 'கேமராவை இயக்கு',
      uploadImage: 'படத்தைப் பதிவேற்று',
      confirmUseDriver: 'சாரதியைத் தேர்ந்தெடு',
      switchHere: 'இங்கே மாற்று',
      activeStand: 'செயலில் உள்ளது',
    },
    kpi: {
      totalDrivers: 'மொத்த சாரதிகள்',
      available: 'தயாராக உள்ளவர்கள்',
      absent: 'இல்லாதவர்கள்',
      onRide: 'சவாரியில்',
      ridesToday: 'இன்றைய சவாரிகள்',
      fairnessIndex: 'நியாய மதிப்பெண்',
      pendingRecovery: 'மீட்பு வாய்ப்புகள்',
      nextEligible: 'அடுத்த தகுதியான சாரதி',
      capacity: 'கொள்ளளவு',
      currentlyOnRide: 'தற்போது சவாரியில்',
      pendingRecoveryShort: 'மீட்பு நிலுவை',
      fairnessShort: 'நியாயம்',
      avgRidesPerDriver: 'சராசரி சவாரிகள் / சாரதி',
      todayAtStand: 'இன்று இத்தரிப்பிடத்தில்',
      minMaxSpread: 'குறைந்த – அதிக இடைவெளி',
      spread: 'வேறுபாடு',
      totalMissedTurns: 'தவறவிட்ட மொத்த வாய்ப்புகள்',
      trackedForRecovery: 'மீட்பிற்காகப் பதிவு செய்யப்பட்டது',
      varianceAdjusted: 'சமநிலை அடிப்படையிலான குறியீடு',
    },
    status: {
      available: 'தயார்',
      temporarily_absent: 'தற்காலிகமாக இல்லை',
      on_ride: 'சவாரியில்',
      on_break: 'ஓய்வில்',
      offline: 'ஆஃப்லைன்',
    },
    statusShort: {
      available: 'தயார்',
      temporarily_absent: 'இல்லை',
      on_ride: 'சவாரி',
      on_break: 'ஓய்வு',
      offline: 'ஆஃப்',
    },
    allocationType: {
      normal_queue: 'சாதாரண வரிசை',
      turn_recovery: 'வாய்ப்பு மீட்பு',
      absence_cover: 'பதிலி ஒதுக்கீடு',
      ride_exchange: 'சவாரி மாற்றம்',
      manual_override: 'நேரடித் தேர்வு',
    },
    exchangeStatus: {
      pending_peer: 'சாரதி ஒப்புதல் நிலுவை',
      pending_approval: 'அனுமதி நிலுவை',
      approved: 'அனுமதிக்கப்பட்டது',
      rejected: 'நிராகரிக்கப்பட்டது',
    },
    complaintCategory: {
      unfair_allocation: 'நியாயமற்ற சவாரி ஒதுக்கீடு',
      unauthorized_transfer: 'அனுமதியற்ற சவாரி மாற்றம்',
      incorrect_queue: 'தவறான வரிசைப் புதுப்பிப்பு',
      driver_dispute: 'சாரதிகளுக்கிடையேயான பிரச்சினை',
    },
    complaintStatus: {
      open: 'திறந்துள்ளது',
      reviewing: 'பரிசீலனையில்',
      resolved: 'தீர்க்கப்பட்டது',
      dismissed: 'தள்ளுபடி',
    },
    overview: {
      activeRides: 'நடப்பில் உள்ள சவாரிகள்',
      noActiveRides: 'தற்போது அனைத்து சாரதிகளும் தரிப்பிடத்தில் காத்திருக்கின்றனர்.',
      queueSequenceTitle: 'தற்போதைய வரிசை நிலை',
      cursorAt: 'தற்போதைய எண்',
      avgRide: 'சராசரி நேரம்',
      dailyDistTitle: 'சாரதி வாரியான இன்றைய சவாரிகள்',
      recentActivity: 'சமீபத்திய செயல்பாடுகள்',
      noActivity: 'செயல்பாடுகள் எதுவும் இன்னும் பதிவு செய்யப்படவில்லை.',
      noDriverAvailable: 'தற்போது சாரதிகள் யாரும் தயாராக இல்லை',
    },
    queue: {
      allStatuses: 'அனைத்து நிலைகளும்',
      turnRecoveryPriority: 'மீட்பு முன்னுரிமை',
      verificationTitle: 'ஸ்மார்ட் வரிசை வழிமுறை சரிபார்ப்பு',
      verificationSub: 'வரிசை ஒதுக்கீடு மற்றும் மீட்பு அமைப்பில் நேரடியாகச் சோதிக்கப்பட்டது.',
      missedTurnsTitle: 'தவறவிட்ட வாய்ப்புகள் மற்றும் மீட்புப் பட்டியல்',
      missedTurnsSub: 'இல்லாத சாரதிகள் நீக்கப்படமாட்டார்கள்; திரும்பும்போது வாய்ப்பு மீட்டமைக்கப்படும்.',
      readyForRecovery: 'மீட்பிற்குத் தயார்',
      waitingForReturn: 'வருகைக்காகக் காத்திருப்பு',
      availabilityStatus: 'இருப்பு நிலை',
      actions: 'செயல்கள்',
      next: 'அடுத்தவர்',
      pending: 'நிலுவை',
      now: 'இப்போது',
      noMatch: 'தேடலுக்குப் பொருந்தும் சாரதிகள் இல்லை.',
      registerTitle: 'புதிய சாரதியை பதிவு செய்க',
      fullName: 'முழுப் பெயர்',
      plateNumber: 'முச்சக்கரவண்டி எண்',
      vehicleColor: 'வாகன நிறம்',
    },
    operator: {
      activeInProgress: 'நடைபெறும் சவாரிகள்',
      noActiveProgress: 'தற்போது சவாரிகள் எதுவும் இல்லை. புதிய சவாரி கோரிக்கையை ஒதுக்கவும்.',
      pendingTransfers: 'நிலுவையில் உள்ள மாற்றங்கள்',
      noPendingTransfers: 'அனுமதிக்காகக் காத்திருக்கும் மாற்றங்கள் இல்லை.',
      recentlyCompleted: 'சமீபத்தில் முடிந்தவை',
      liveStandQueue: 'நேரடித் தரிப்பிட வரிசை',
      covering: 'பதிலாக',
    },
    driver: {
      welcome: 'வணக்கம்',
      viewAs: 'சாரதி பார்வை',
      permanentQueueNo: 'நிரந்தர வரிசை எண்',
      queuePosition: 'வரிசை இடம்',
      paused: 'நிறுத்தப்பட்டது',
      estWait: 'காத்திருப்பு',
      completedToday: 'இன்று முடிந்தது',
      myAvailability: 'எனது இருப்பு நிலை',
      nextEligibleAtStand: 'தரிப்பிடத்தின் அடுத்த தகுதியானவர்',
      myMissedTurns: 'எனது தவறவிட்ட வாய்ப்புகள்',
      noMissedTurns: 'உங்களுக்கு மீட்க வேண்டிய தவறவிட்ட வாய்ப்புகள் இல்லை.',
      restoredPriority: 'மீட்டமைக்கப்பட்டது — அடுத்த முன்னுரிமை',
      savedUntilReturn: 'திரும்பும் வரை பாதுகாக்கப்பட்டது',
      noExchangeableRide: 'தற்போது மாற்றக்கூடிய செயலில் உள்ள சவாரிகள் இல்லை.',
      activeTrip: 'தற்போதைய பயணம்',
      transferTo: 'யாருக்கு மாற்ற வேண்டும்',
      chooseDriver: 'தயாராக உள்ள சாரதியைத் தேர்வு செய்க...',
      reason: 'காரணம்',
      thisWeek: 'இந்த வாரம்',
      thisMonth: 'இந்த மாதம்',
      allTime: 'மொத்தம்',
      recentTrips: 'சமீபத்திய பயணங்கள்',
      noTrips: 'பயணங்கள் எதுவும் பதிவு செய்யப்படவில்லை.',
    },
    exchanges: {
      title: 'டிஜிட்டல் சவாரி மாற்றங்கள்',
      subtitle: 'அசல் சாரதி, உண்மையான சாரதி, அனுமதி நிலை மற்றும் வாய்ப்பு வரவுகளைப் பதிவு செய்கிறது.',
      all: 'அனைத்தும்',
      pending: 'நிலுவை',
      approved: 'அனுமதி',
      rejected: 'நிராகரிப்பு',
      originalDriver: 'அசல் சாரதி',
      actualDriver: 'உண்மையான சாரதி',
      trip: 'பயணம்',
      reason: 'காரணம்',
      status: 'நிலை',
      action: 'செயல்',
      finalized: 'முடிந்தது',
      noExchanges: 'இந்த வடிகட்டிக்கு மாற்றங்கள் எதுவும் இல்லை.',
      historyTitle: 'சவாரி ஒதுக்கீடு மற்றும் வரலாறு',
      route: 'பாதை',
      allocationRule: 'ஒதுக்கீட்டு விதி',
      fareLkr: 'கட்டணம் (LKR)',
    },
    analytics: {
      daily: 'தினசரி',
      weekly: 'வாராந்திரம்',
      monthly: 'மாதாந்திரம்',
      allTime: 'மொத்தம்',
      chartDistTitle: 'சவாரி பகிர்வு vs தவறவிட்ட வாய்ப்புகள்',
      breakdownTitle: 'ஒதுக்கீட்டு வகைகள்',
      completedRides: 'முடிந்த சவாரிகள்',
      missedTurns: 'தவறவிட்ட வாய்ப்புகள்',
      preparing: 'தயாராகிறது...',
    },
    complaints: {
      driver: 'சாரதி',
      category: 'வகை',
      subject: 'தலைப்பு',
      details: 'விவரங்கள்',
      subjectPlaceholder: 'பிரச்சினையின் சுருக்கம்',
      detailsPlaceholder: 'நடந்ததை நேரம் மற்றும் சவாரி விவரங்களுடன் குறிப்பிடவும்.',
      historyTitle: 'புகார்கள் மற்றும் தீர்வு வரலாறு',
      noComplaints: 'இத்தரிப்பிடத்திற்குப் புகார்கள் எதுவும் இல்லை.',
      resolution: 'தீர்வு',
      resolutionPlaceholder: 'தீர்வுக் குறிப்பை எழுதவும்...',
    },
    stands: {
      title: 'பதிவு செய்யப்பட்ட தரிப்பிடங்கள்',
      subtitle: 'ஒவ்வொரு தரிப்பிடமும் தனிப்பட்ட வரிசை, சாரதி பட்டியல் மற்றும் சவாரி வரலாற்றைக் கொண்டுள்ளது.',
      driversLabel: 'சாரதிகள்',
      readyLabel: 'தயார்',
      cursorLabel: 'எண்',
      baseLabel: 'ஆரம்பக் கட்டணம்',
      avgLabel: 'சராசரி',
      createTitle: 'புதிய தரிப்பிடம் உருவாக்கு',
      standName: 'தரிப்பிடப் பெயர்',
      city: 'நகரம்',
      province: 'மாகாணம் / மாவட்டம்',
      capacity: 'கொள்ளளவு',
      avgMin: 'சராசரி நிமிடம்',
      baseLkr: 'ஆரம்ப LKR',
    },
    modals: {
      newRideTitle: 'புதிய சவாரி பதிவு & ஒதுக்கீடு',
      autoSelected: 'தானியங்கித் தேர்வு',
      noneAvailable: 'யாரும் இல்லை',
      pickup: 'ஏறும் இடம்',
      destination: 'சேரும் இடம்',
      passengers: 'பயணிகள்',
      estFare: 'மதிப்பிடப்பட்ட கட்டணம் (LKR)',
      allocationMode: 'ஒதுக்கீட்டு முறை',
      autoFairQueue: 'தானியங்கி நியாய வரிசை (பரிந்துரைக்கப்படுகிறது)',
      manualOverride: 'நேரடித் தேர்வு',
      qrViewTitle: 'சாரதி டிஜிட்டல் QR அட்டை',
      qrScanTitle: 'சாரதி QR சரிபார்ப்பு',
      verificationToken: 'சரிபார்ப்பு குறியீடு',
      cameraPrompt: 'கேமராவைத் தொடங்குங்கள் அல்லது QR படத்தைப் பதிவேற்றுங்கள்',
      orEnterToken: 'அல்லது QR குறியீடு, வண்டி எண் அல்லது வரிசை எண் உள்ளிடவும் (எ.கா. 02)',
      verifiedSuccess: 'சாரதி அடையாளம் உறுதி செய்யப்பட்டது',
      notificationsTitle: 'அறிவிப்புகள்',
      noNotifications: 'புதிய அறிவிப்புகள் இல்லை.',
      offlineQueueTitle: 'ஆஃப்லைன் செயல் வரிசை',
      unread: 'படிக்காதது',
    },
    locations: {
      title: 'சாரதி & பயணி நேரடி வரைபடம்',
      subtitle: 'சாரதிகள், பயணிகள் ஏறும் இடங்கள் மற்றும் செயலில் உள்ள பயணப் பாதைகளைப் பார்க்கவும்.',
      driversLayer: 'சாரதிகள்',
      passengersLayer: 'பயணிகள்',
      allDrivers: 'சாரதி இடங்கள்',
      activeRides: 'நடப்பில் உள்ள பயணங்கள்',
      noActiveRides: 'தற்போது பாதையுடன் கூடிய சவாரிகள் இல்லை.',
      noDrivers: 'தேடலுக்குப் பொருந்தும் சாரதிகள் இல்லை.',
      liveGps: 'நேரடி GPS',
      pinnedLocation: 'குறிப்பிட்ட இடம்',
      nearStand: 'தரிப்பிட அருகில்',
      shareMyGps: 'நேரடி GPS பகிர்',
      stopSharing: 'பகிர்வை நிறுத்து',
      sharingActive: 'நேரடி GPS செயலில்',
      sharingOff: 'GPS பகிரப்படவில்லை',
      updateGps: 'GPS புதுப்பி',
      resetToStand: 'தரிப்பிடத்திற்கு மீட்டமை',
      pinOnMap: 'வரைபடத்தில் குறி',
      pinModeActive: 'இடத்தைக் குறிக்க வரைபடத்தில் கிளிக் செய்க',
      cancelPin: 'ரத்து செய்',
      usePassengerGps: 'பயணி GPS பயன்படுத்து',
      viewOnMap: 'வரைபடத்தில் பார்',
      locating: 'இடம் தேடுகிறது...',
      standHub: 'தரிப்பிடம்',
      pickup: 'ஏறும் இடம்',
      destination: 'சேரும் இடம்',
      distance: 'தூரம்',
      duration: 'நேரம்',
      suggestedFare: 'பரிந்துரை கட்டணம்',
      calculatingRoute: 'பாதை கணக்கிடப்படுகிறது...',
      routeError: 'தற்போது பாதையைக் கணக்கிட முடியவில்லை.',
      retry: 'மீண்டும் முயல்க',
      searchPlaceError: 'இடங்களைத் தேட முடியவில்லை.',
      mapsUnavailable: 'வரைபடம் தற்போது கிடைக்கவில்லை',
      mapsUnavailableDesc: 'ஆயத்தொலைவுகள் மற்றும் கைமுறை இட உள்ளீடு தொடர்ந்து செயல்படும்.',
      quotaExceededTitle: 'Google Maps பயன்பாட்டு வரம்பு எட்டப்பட்டது',
      quotaExceededBody: 'மாதிரி Maps விசை அதன் வரம்பை எட்டியுள்ளது. சிறிது நேரம் கழித்து முயலவும் அல்லது உங்கள் விசையை இணைக்கவும்.',
      quotaExceededLink: 'வரம்பு தீர்வு',
      myLiveLocation: 'எனது நேரடி இடம்',
      myLocationDesc: 'தரிப்பிடம் மற்றும் பயணிகளிடம் இருந்து உங்கள் தூரத்தைக் காட்ட விருப்பத்தின் பேரில் GPS பகிரவும்.',
      noGpsShared: 'GPS பகிரும் வரை தரிப்பிட மதிப்பீட்டு இடம் காட்டப்படும்.',
      updatedAt: 'புதுப்பிக்கப்பட்டது',
      clickMapToPinDriver: 'சாரதியின் இடத்தைக் குறிக்க வரைபடத்தில் கிளிக் செய்யவும்',
      driverPinned: 'சாரதியின் இடம் வரைபடத்தில் குறிக்கப்பட்டது.',
      gpsShared: 'நேரடி GPS இடம் புதுப்பிக்கப்பட்டது.',
      gpsStopped: 'நேரடி GPS பகிர்வு நிறுத்தப்பட்டது.',
      locationReset: 'இடம் தரிப்பிடத்திற்கு மீட்டமைக்கப்பட்டது.',
      searchPickupPlaceholder: 'ஏறும் இடத்தைத் தேடவும்...',
      searchDestPlaceholder: 'சேரும் இடத்தைத் தேடவும்...',
      standResolving: 'தரிப்பிடம் தேடப்படுகிறது...',
      showRoute: 'பாதை',
    },
    common: {
      searchPlaceholder: 'சாரதி, வரிசை எண் அல்லது வண்டி எண்...',
      queueNo: 'வரிசை எண்',
      driver: 'சாரதி',
      vehicle: 'வண்டி எண்',
      ridesToday: 'இன்று',
      estWait: 'காத்திருப்பு',
      recovery: 'மீட்பு',
      offlineMode: 'ஆஃப்லைன் வரிசை செயலில்',
      onlineMode: 'இணைக்கப்பட்டுள்ளது',
      signInGoogle: 'Google மூலம் உள்நுழை',
      enterDemo: 'பணித்தளத்தைத் திற',
      stand: 'செயலில் உள்ள தரிப்பிடம்',
      language: 'மொழி',
      min: 'நிமி',
    },
  },
  si: {
    appName: 'TukQueue',
    tagline: 'ශ්‍රී ලාංකික ත්‍රිරෝද රථ නැවතුම්පොළවල් සඳහා සාධාරණ ගමන් වෙන්කිරීමේ සහ පෝලිම් කළමනාකරණ පද්ධතිය.',
    login: {
      heroTitle: 'ශ්‍රී ලාංකික ත්‍රිරෝද රථ නැවතුම් සඳහා සාධාරණ ගමන් වෙන්කිරීම.',
      heroSubtitle:
        'ස්ථිර පෝලිම් අංක, මඟහැරුණු වාර ස්වයංක්‍රීය ප්‍රතිසාධනය, QR සත්‍යාපනය, ගමන් හුවමාරුව සහ සිංහල, தமிழ், English භාෂා ත්‍රිත්ව සහාය.',
      stat1Label: 'විනිවිද පෙනෙන පෝලිම් වාර',
      stat2Value: 'භාෂා 3',
      stat2Label: 'සිංහල · தமிழ் · EN',
      stat3Value: 'බිංදුවයි',
      stat3Label: 'අහිමි වූ අවස්ථා',
      signInHeading: 'TukQueue වෙත පිවිසෙන්න',
      orExplore: 'නැතහොත් වැඩබිම සෘජුවම පරීක්ෂා කරන්න',
      roles: {
        admin: {
          title: 'නැවතුම් පරිපාලක',
          desc: 'පෝලිම් සාධාරණත්වය, නැවතුම් කළමනාකරණය, අනුමැතිය සහ වාර්තා',
        },
        operator: {
          title: 'ගමන් මෙහෙයුම්කරු',
          desc: 'ගමන් වෙන්කිරීම, QR පරිලෝකනය සහ ගමන් අවසන් කිරීම',
        },
        driver: {
          title: 'ත්‍රිරෝද රථ රියදුරු',
          desc: 'පෝලිම් ස්ථානය, රැඳී සිටීමේ කාලය, QR කේතය සහ ගමන් හුවමාරුව',
        },
      },
      footer: 'TukQueue · ශ්‍රී ලංකා ත්‍රිරෝද රථ සාධාරණ වෙන්කිරීමේ පද්ධතිය',
      connecting: 'සම්බන්ධ වෙමින්...',
    },
    nav: {
      overview: 'පාලන පුවරුව',
      locations: 'සජීවී සිතියම',
      queue: 'සජීවී පෝලිම',
      operator: 'මෙහෙයුම්කරු',
      driver: 'රියදුරු පුවරුව',
      exchanges: 'ගමන් හුවමාරු',
      analytics: 'සාධාරණත්ව විශ්ලේෂණය',
      complaints: 'පැමිණිලි',
      stands: 'නැවතුම්පොළවල්',
    },
    roles: {
      admin: 'පරිපාලක දසුන',
      operator: 'මෙහෙයුම්කරු දසුන',
      driver: 'රියදුරු දසුන',
    },
    roleView: 'භූමිකා දසුන',
    actions: {
      newRide: 'නව ගමන් ඉල්ලීමක්',
      allocateNext: 'ඊළඟ ගමන වෙන්කරන්න',
      completeRide: 'ගමන අවසන්',
      complete: 'අවසන්',
      scanQr: 'QR කේතය පරිලෝකනය',
      addDriver: 'රියදුරු ලියාපදිංචිය',
      addStand: 'නව නැවතුමක්',
      submitComplaint: 'පැමිණිල්ලක් යොමු කරන්න',
      requestExchange: 'හුවමාරුවක් ඉල්ලන්න',
      submitExchange: 'හුවමාරු ඉල්ලීම යවන්න',
      submitReport: 'වාර්තාව යොමු කරන්න',
      approve: 'අනුමත කරන්න',
      reject: 'ප්‍රතික්ෂේප',
      resolve: 'විසඳන්න',
      reviewResolve: 'පරීක්ෂා කර විසඳන්න',
      exportCsv: 'CSV ලබාගන්න',
      runSimulation: 'පරීක්ෂණ 9 ධාවනය කරන්න',
      testing: 'පරීක්ෂා කරමින්...',
      syncOffline: 'සමමුහුර්ත කරන්න',
      syncNow: 'දැන් සමමුහුර්ත කරන්න',
      markAllRead: 'සියල්ල කියවූ ලෙස',
      signOut: 'පිටවීම',
      cancel: 'අවලංගු කරන්න',
      confirmAllocate: 'තහවුරු කර වෙන්කරන්න',
      assignQueueNo: 'පෝලිම් අංකය දෙන්න',
      createStand: 'නැවතුම සාදන්න',
      returnToStand: 'නැවත පැමිණෙන්න',
      manageQueue: 'පෝලිම කළමනාකරණය',
      fullAnalytics: 'සම්පූර්ණ විශ්ලේෂණය',
      showQrPass: 'මගේ QR කේතය',
      verify: 'සත්‍යාපනය',
      useCamera: 'කැමරාව භාවිතා කරන්න',
      uploadImage: 'පින්තූරයක් එක් කරන්න',
      confirmUseDriver: 'රියදුරු තෝරන්න',
      switchHere: 'මෙතැනට මාරු වන්න',
      activeStand: 'ක්‍රියාකාරී නැවතුම',
    },
    kpi: {
      totalDrivers: 'මුළු රියදුරන්',
      available: 'සූදානම් රියදුරන්',
      absent: 'නොපැමිණි',
      onRide: 'ගමනේ යෙදී',
      ridesToday: 'අද ගමන්',
      fairnessIndex: 'සාධාරණත්ව ලකුණු',
      pendingRecovery: 'ප්‍රතිසාධන වාර',
      nextEligible: 'ඊළඟ සුදුසු රියදුරු',
      capacity: 'ධාරිතාව',
      currentlyOnRide: 'දැනට ගමනේ යෙදී',
      pendingRecoveryShort: 'ප්‍රතිසාධන ඉතිරි',
      fairnessShort: 'සාධාරණත්වය',
      avgRidesPerDriver: 'සාමාන්‍ය ගමන් / රියදුරු',
      todayAtStand: 'අද මෙම නැවතුමේ',
      minMaxSpread: 'අවම – උපරිම පරාසය',
      spread: 'වෙනස',
      totalMissedTurns: 'මඟහැරුණු මුළු වාර',
      trackedForRecovery: 'ප්‍රතිසාධනය සඳහා සටහන් කළා',
      varianceAdjusted: 'සමබරතා දර්ශකය',
    },
    status: {
      available: 'සූදානම්',
      temporarily_absent: 'තාවකාලිකව නොමැත',
      on_ride: 'ගමනේ යෙදී',
      on_break: 'විවේකයෙන්',
      offline: 'අක්‍රිය',
    },
    statusShort: {
      available: 'සූදානම්',
      temporarily_absent: 'නොමැත',
      on_ride: 'ගමනේ',
      on_break: 'විවේක',
      offline: 'අක්‍රිය',
    },
    allocationType: {
      normal_queue: 'සාමාන්‍ය පෝලිම',
      turn_recovery: 'වාර ප්‍රතිසාධනය',
      absence_cover: 'ආවරණ වෙන්කිරීම',
      ride_exchange: 'ගමන් හුවමාරුව',
      manual_override: 'අතින් තේරීම',
    },
    exchangeStatus: {
      pending_peer: 'රියදුරු එකඟතාවය බලාපොරොත්තු',
      pending_approval: 'අනුමැතිය බලාපොරොත්තු',
      approved: 'අනුමතයි',
      rejected: 'ප්‍රතික්ෂේපයි',
    },
    complaintCategory: {
      unfair_allocation: 'අසාධාරණ ගමන් වෙන්කිරීම',
      unauthorized_transfer: 'අනවසර ගමන් හුවමාරුව',
      incorrect_queue: 'වැරදි පෝලිම් යාවත්කාලීනය',
      driver_dispute: 'රියදුරු ආරවුල',
    },
    complaintStatus: {
      open: 'විවෘතයි',
      reviewing: 'පරීක්ෂාවේ',
      resolved: 'විසඳා ඇත',
      dismissed: 'ඉවත දමන ලදී',
    },
    overview: {
      activeRides: 'සක්‍රිය ගමන්',
      noActiveRides: 'සියලු රියදුරන් දැනට නැවතුමේ රැඳී සිටිති.',
      queueSequenceTitle: 'වත්මන් පෝලිම් අනුපිළිවෙල',
      cursorAt: 'වත්මන් අංකය',
      avgRide: 'සාමාන්‍ය කාලය',
      dailyDistTitle: 'රියදුරු අනුව දෛනික ගමන්',
      recentActivity: 'මෑත ක්‍රියාකාරකම්',
      noActivity: 'තවම කිසිදු ක්‍රියාකාරකමක් සටහන් වී නැත.',
      noDriverAvailable: 'දැනට සූදානම් රියදුරෙකු නොමැත',
    },
    queue: {
      allStatuses: 'සියලු තත්ත්වයන්',
      turnRecoveryPriority: 'ප්‍රතිසාධන ප්‍රමුඛතාව',
      verificationTitle: 'ස්මාර්ට් පෝලිම් ඇල්ගොරිතම පරීක්ෂාව',
      verificationSub: 'ගමන් වෙන්කිරීමේ හා ප්‍රතිසාධන පද්ධතිය සජීවීව පරීක්ෂා කරන ලදී.',
      missedTurnsTitle: 'මඟහැරුණු වාර සහ ප්‍රතිසාධන අවස්ථා',
      missedTurnsSub: 'නොපැමිණි රියදුරන් ඉවත් නොකෙරේ; නැවත පැමිණි විට ප්‍රමුඛතාව ලැබේ.',
      readyForRecovery: 'ප්‍රතිසාධනයට සූදානම්',
      waitingForReturn: 'නැවත පැමිණෙන තුරු',
      availabilityStatus: 'ලබාගත හැකි තත්ත්වය',
      actions: 'ක්‍රියාමාර්ග',
      next: 'ඊළඟ',
      pending: 'ඉතිරි',
      now: 'දැන්',
      noMatch: 'සෙවීමට ගැලපෙන රියදුරන් නොමැත.',
      registerTitle: 'නව රියදුරෙකු ලියාපදිංචි කරන්න',
      fullName: 'සම්පූර්ණ නම',
      plateNumber: 'ත්‍රිරෝද රථ අංකය',
      vehicleColor: 'රථයේ වර්ණය',
    },
    operator: {
      activeInProgress: 'ක්‍රියාත්මක වන ගමන්',
      noActiveProgress: 'දැනට සක්‍රිය ගමන් නොමැත. නව ගමනක් වෙන්කරන්න.',
      pendingTransfers: 'අනුමැතිය බලාපොරොත්තු හුවමාරු',
      noPendingTransfers: 'අනුමැතිය සඳහා හුවමාරු නොමැත.',
      recentlyCompleted: 'මෑතකදී අවසන් වූ ගමන්',
      liveStandQueue: 'සජීවී නැවතුම් පෝලිම',
      covering: 'ආවරණය',
    },
    driver: {
      welcome: 'ආයුබෝවන්',
      viewAs: 'දසුන',
      permanentQueueNo: 'ස්ථිර පෝලිම් අංකය',
      queuePosition: 'පෝලිම් ස්ථානය',
      paused: 'නවතා ඇත',
      estWait: 'රැඳී සිටීම',
      completedToday: 'අද සම්පූර්ණ',
      myAvailability: 'මගේ තත්ත්වය',
      nextEligibleAtStand: 'ඊළඟ සුදුසු රියදුරු',
      myMissedTurns: 'මගේ මඟහැරුණු වාර',
      noMissedTurns: 'ඔබට ප්‍රතිසාධනය කළ යුතු මඟහැරුණු වාර නොමැත.',
      restoredPriority: 'ප්‍රතිසාධනය කළා — ඊළඟ ප්‍රමුඛතාව',
      savedUntilReturn: 'නැවත එන තුරු සුරැකිණි',
      noExchangeableRide: 'දැනට හුවමාරු කළ හැකි සක්‍රිය ගමන් නොමැත.',
      activeTrip: 'වත්මන් ගමන',
      transferTo: 'මාරු කරන රියදුරු',
      chooseDriver: 'සූදානම් රියදුරෙකු තෝරන්න...',
      reason: 'හේතුව',
      thisWeek: 'මෙම සතිය',
      thisMonth: 'මෙම මාසය',
      allTime: 'මුළු එකතුව',
      recentTrips: 'මෑත ගමන්',
      noTrips: 'තවම ගමන් සටහන් නොමැත.',
    },
    exchanges: {
      title: 'ඩිජිටල් ගමන් හුවමාරු',
      subtitle: 'මුල් රියදුරු, සැබෑ රියදුරු, අනුමැතිය සහ අවස්ථා බැර කිරීම් සටහන් කරයි.',
      all: 'සියල්ල',
      pending: 'බලාපොරොත්තු',
      approved: 'අනුමත',
      rejected: 'ප්‍රතික්ෂේප',
      originalDriver: 'මුල් රියදුරු',
      actualDriver: 'සැබෑ රියදුරු',
      trip: 'ගමන',
      reason: 'හේතුව',
      status: 'තත්ත්වය',
      action: 'ක්‍රියාව',
      finalized: 'අවසන්',
      noExchanges: 'මෙම පෙරහනට හුවමාරු නොමැත.',
      historyTitle: 'ගමන් වෙන්කිරීම් හා ඉතිහාසය',
      route: 'මාර්ගය',
      allocationRule: 'වෙන්කිරීමේ නීතිය',
      fareLkr: 'ගාස්තුව (LKR)',
    },
    analytics: {
      daily: 'දෛනික',
      weekly: 'සතිපතා',
      monthly: 'මාසික',
      allTime: 'සියල්ල',
      chartDistTitle: 'ගමන් බෙදාහැරීම vs මඟහැරුණු වාර',
      breakdownTitle: 'වෙන්කිරීම් වර්ග',
      completedRides: 'සම්පූර්ණ ගමන්',
      missedTurns: 'මඟහැරුණු වාර',
      preparing: 'සකසමින්...',
    },
    complaints: {
      driver: 'රියදුරු',
      category: 'වර්ගය',
      subject: 'මාතෘකාව',
      details: 'විස්තර',
      subjectPlaceholder: 'ගැටලුවේ කෙටි සාරාංශය',
      detailsPlaceholder: 'වේලාව සහ ගමන් විස්තර සමඟ සිදුවීම විස්තර කරන්න.',
      historyTitle: 'පැමිණිලි සහ විසඳුම් ඉතිහාසය',
      noComplaints: 'මෙම නැවතුම සඳහා පැමිණිලි නොමැත.',
      resolution: 'විසඳුම',
      resolutionPlaceholder: 'විසඳුම් සටහන ලියන්න...',
    },
    stands: {
      title: 'ලියාපදිංචි නැවතුම්පොළවල්',
      subtitle: 'සෑම නැවතුමකටම වෙනම පෝලිමක්, රියදුරු ලැයිස්තුවක් සහ ගමන් ඉතිහාසයක් ඇත.',
      driversLabel: 'රියදුරන්',
      readyLabel: 'සූදානම්',
      cursorLabel: 'අංකය',
      baseLabel: 'මූලික ගාස්තුව',
      avgLabel: 'සාමාන්‍ය',
      createTitle: 'නව නැවතුම්පොළක් සාදන්න',
      standName: 'නැවතුමේ නම',
      city: 'නගරය',
      province: 'පළාත / දිස්ත්‍රික්කය',
      capacity: 'ධාරිතාව',
      avgMin: 'සාමාන්‍ය මිනිත්තු',
      baseLkr: 'මූලික LKR',
    },
    modals: {
      newRideTitle: 'නව ගමන් ලියාපදිංචිය & වෙන්කිරීම',
      autoSelected: 'ස්වයංක්‍රීයව තෝරාගත්',
      noneAvailable: 'කිසිවෙකු නොමැත',
      pickup: 'ආරම්භක ස්ථානය',
      destination: 'ගමනාන්තය',
      passengers: 'මගීන්',
      estFare: 'ඇස්තමේන්තු ගාස්තුව (LKR)',
      allocationMode: 'වෙන්කිරීමේ ක්‍රමය',
      autoFairQueue: 'ස්වයංක්‍රීය සාධාරණ පෝලිම (නිර්දේශිතයි)',
      manualOverride: 'අතින් තේරීම',
      qrViewTitle: 'රියදුරු ඩිජිටල් QR කේතය',
      qrScanTitle: 'රියදුරු QR සත්‍යාපනය',
      verificationToken: 'සත්‍යාපන කේතය',
      cameraPrompt: 'කැමරාව ආරම්භ කරන්න හෝ QR පින්තූරයක් එක් කරන්න',
      orEnterToken: 'නැතහොත් QR කේතය, රථ අංකය හෝ පෝලිම් අංකය ඇතුළත් කරන්න (උදා: 02)',
      verifiedSuccess: 'රියදුරු අනන්‍යතාව තහවුරු විය',
      notificationsTitle: 'දැනුම්දීම්',
      noNotifications: 'මෙම නැවතුම සඳහා දැනුම්දීම් නොමැත.',
      offlineQueueTitle: 'නොබැඳි ක්‍රියා පෝලිම',
      unread: 'නොකියවූ',
    },
    locations: {
      title: 'සජීවී රියදුරු සහ මගී සිතියම',
      subtitle: 'රියදුරන්, මගීන් නගින ස්ථාන සහ සක්‍රිය ගමන් මාර්ග නිරීක්ෂණය කරන්න.',
      driversLayer: 'රියදුරන්',
      passengersLayer: 'මගීන්',
      allDrivers: 'රියදුරු ස්ථාන',
      activeRides: 'සක්‍රිය මගී ගමන්',
      noActiveRides: 'දැනට මාර්ග සහිත සක්‍රිය ගමන් නොමැත.',
      noDrivers: 'සෙවීමට ගැලපෙන රියදුරන් නොමැත.',
      liveGps: 'සජීවී GPS',
      pinnedLocation: 'සලකුණු කළ',
      nearStand: 'නැවතුම අසල',
      shareMyGps: 'සජීවී GPS බෙදාගන්න',
      stopSharing: 'බෙදාගැනීම නවත්වන්න',
      sharingActive: 'සජීවී GPS සක්‍රියයි',
      sharingOff: 'GPS බෙදා නොගනී',
      updateGps: 'GPS යාවත්කාලීන කරන්න',
      resetToStand: 'නැවතුමට යළි සකසන්න',
      pinOnMap: 'සිතියමේ සලකුණු කරන්න',
      pinModeActive: 'ස්ථානය තේරීමට සිතියම ක්ලික් කරන්න',
      cancelPin: 'අවලංගු කරන්න',
      usePassengerGps: 'මගී GPS භාවිතා කරන්න',
      viewOnMap: 'සිතියමේ බලන්න',
      locating: 'ස්ථානය සොයමින්...',
      standHub: 'නැවතුම් මධ්‍යස්ථානය',
      pickup: 'ආරම්භය',
      destination: 'ගමනාන්තය',
      distance: 'දුර',
      duration: 'කාලය',
      suggestedFare: 'යෝජිත ගාස්තුව',
      calculatingRoute: 'මාර්ගය ගණනය කරමින්...',
      routeError: 'දැනට මාර්ගය ලබාගත නොහැක.',
      retry: 'නැවත උත්සාහ කරන්න',
      searchPlaceError: 'ස්ථාන සෙවිය නොහැක.',
      mapsUnavailable: 'සිතියම දැනට ලබාගත නොහැක',
      mapsUnavailableDesc: 'ඛණ්ඩාංක සහ අතින් ස්ථාන ඇතුළත් කිරීම දිගටම ක්‍රියා කරයි.',
      quotaExceededTitle: 'Google Maps භාවිත සීමාව ඉක්මවා ඇත',
      quotaExceededBody: 'මෙම නිරූපණ Maps යතුර එහි සීමාවට ළඟා වී ඇත. පසුව උත්සාහ කරන්න හෝ ඔබේ යතුර සම්බන්ධ කරන්න.',
      quotaExceededLink: 'සීමා විසඳන්න',
      myLiveLocation: 'මගේ සජීවී ස්ථානය',
      myLocationDesc: 'නැවතුමට සහ මගීන්ට ඇති දුර පෙන්වීමට කැමැත්තෙන් GPS බෙදාගන්න.',
      noGpsShared: 'GPS බෙදාගන්නා තුරු නැවතුම අසල ඇස්තමේන්තු ස්ථානය පෙන්වයි.',
      updatedAt: 'යාවත්කාලීන කළේ',
      clickMapToPinDriver: 'රියදුරුගේ ස්ථානය සලකුණු කිරීමට සිතියම මත ක්ලික් කරන්න',
      driverPinned: 'රියදුරුගේ ස්ථානය සිතියමේ සලකුණු කළා.',
      gpsShared: 'සජීවී GPS ස්ථානය යාවත්කාලීන කළා.',
      gpsStopped: 'සජීවී GPS බෙදාගැනීම නැවැත්වූවා.',
      locationReset: 'ස්ථානය නැවතුමට යළි සකසන ලදී.',
      searchPickupPlaceholder: 'ආරම්භක ස්ථානය සොයන්න...',
      searchDestPlaceholder: 'ගමනාන්තය සොයන්න...',
      standResolving: 'සිතියමේ නැවතුම සොයමින්...',
      showRoute: 'මාර්ගය',
    },
    common: {
      searchPlaceholder: 'රියදුරු, අංකය හෝ තහඩු අංකය...',
      queueNo: 'පෝලිම් අංකය',
      driver: 'රියදුරු',
      vehicle: 'රථ අංකය',
      ridesToday: 'අද ගමන්',
      estWait: 'රැඳී සිටීම',
      recovery: 'ප්‍රතිසාධනය',
      offlineMode: 'නොබැඳි පෝලිම සක්‍රියයි',
      onlineMode: 'සම්බන්ධිතයි',
      signInGoogle: 'Google සමඟ පිවිසෙන්න',
      enterDemo: 'වැඩබිම විවෘත කරන්න',
      stand: 'ක්‍රියාකාරී නැවතුම',
      language: 'භාෂාව',
      min: 'මිනි',
    },
  },
};
