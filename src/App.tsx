import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AlertTriangle, Bell, Menu, Moon, Plus, Sun } from 'lucide-react';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MapsProvider } from './components/MapsProvider';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { LocationsView } from './components/LocationsView';
import { QueueView } from './components/QueueView';
import { OperatorView } from './components/OperatorView';
import { DriverView } from './components/DriverView';
import { ExchangesView } from './components/ExchangesView';
import { AnalyticsView } from './components/AnalyticsView';
import { ComplaintsView } from './components/ComplaintsView';
import { StandsView } from './components/StandsView';
import { NewRideModal } from './components/NewRideModal';
import { QrCodeModal } from './components/QrCodeModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  signInWithGoogle,
  signOutFirebase,
  testFirestoreConnection,
} from './services/firebase';
import {
  createDemoUserProfile,
  loadLocalState,
  loadOfflineActions,
  saveLocalState,
  saveOfflineActions,
  syncFirebaseUserProfile,
  syncStandMetaToFirestore,
  type PersistedState,
} from './services/store';
import {
  allocateRideToQueue,
  approveRideExchangeInQueue,
  changeDriverStatus,
  completeRideInQueue,
  formatQueueNo,
  getNextEligibleDriver,
} from './utils/queueAlgorithm';
import { TRANSLATIONS } from './i18n/translations';
import type {
  AppSection,
  AuditLog,
  ComplaintCategory,
  Driver,
  DriverStatus,
  GeoPoint,
  Language,
  OfflineAction,
  RideExchange,
  StandSnapshot,
  ThemeMode,
  UserProfile,
  UserRole,
} from './types';

function makeLog(standId: string, actorUid: string, action: string, detail: string): AuditLog {
  return {
    id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    standId,
    actorUid,
    action,
    detail,
    createdAt: new Date().toISOString(),
  };
}

function WorkspaceApp({
  language,
  setLanguage,
}: {
  language: Language;
  setLanguage: (lang: Language) => void;
}) {
  const [state, setState] = useState<PersistedState>(() => loadLocalState());
  const [offlineActions, setOfflineActions] = useState<OfflineAction[]>(() => loadOfflineActions());
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>('light');
  const [user, setUser] = useState<UserProfile | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return createDemoUserProfile('admin', loadLocalState().activeStandId);
    }
    return null;
  });
  const [isFirebaseAuthed, setIsFirebaseAuthed] = useState(false);

  const [activeSection, setActiveSection] = useState<AppSection>('overview');
  const [selectedDriverId, setSelectedDriverId] = useState('col-drv-02');
  const [focusedRideId, setFocusedRideId] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [showNewRideModal, setShowNewRideModal] = useState(false);
  const [qrModalState, setQrModalState] = useState<{ mode: 'view' | 'scan'; driver?: Driver | null } | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = (message: string, kind: 'success' | 'error' | 'info' = 'success') => {
    setToast({ kind, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  // Sync Tailwind v4 dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Persist selected language and update document lang
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('tukqueue_lang', language);
    } catch {
      // ignore
    }
  }, [language]);

  // Persist local state & offline queue
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  useEffect(() => {
    saveOfflineActions(offlineActions);
  }, [offlineActions]);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Firebase boot check + Auth listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const isOwnerAdmin =
          fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
        const role: UserRole = isOwnerAdmin ? 'admin' : 'driver';
        const profile: UserProfile = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email || 'TukQueue User',
          role,
          standId: state.activeStandId,
          language,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setIsFirebaseAuthed(true);
        setUser(profile);
        try {
          await syncFirebaseUserProfile(
            profile.uid,
            profile.displayName,
            profile.role,
            profile.standId,
            language
          );
          if (isOwnerAdmin) {
            const current = state.stands.find((s) => s.stand.id === state.activeStandId);
            if (current) {
              await syncStandMetaToFirestore(current);
            }
          }
        } catch {
          // Graceful local continuity if rules reject
        }
      }
    });
    return unsub;
  }, []);

  const t = TRANSLATIONS[language];
  const activeSnapshot =
    state.stands.find((s) => s.stand.id === state.activeStandId) ?? state.stands[0];

  const nextEligible = useMemo(
    () =>
      getNextEligibleDriver(
        activeSnapshot.stand,
        activeSnapshot.drivers,
        activeSnapshot.missedTurns
      ),
    [activeSnapshot]
  );

  const updateActiveStand = (updater: (snap: StandSnapshot) => StandSnapshot) => {
    setState((prev) => ({
      ...prev,
      stands: prev.stands.map((s) =>
        s.stand.id === prev.activeStandId ? updater(s) : s
      ),
    }));
  };

  // Core Actions
  const handleAllocateRide = (payload: {
    pickupLocation: string;
    pickupCoords?: GeoPoint;
    destination: string;
    destinationCoords?: GeoPoint;
    passengerCount: number;
    estimatedFareLkr: number;
    manualDriverId?: string;
    idempotencyKey: string;
  }) => {
    if (isOfflineSimulated) {
      const action: OfflineAction = {
        id: `off-${Date.now().toString(36)}`,
        idempotencyKey: payload.idempotencyKey,
        standId: activeSnapshot.stand.id,
        type: 'ALLOCATE_RIDE',
        summary: `Allocate ${payload.pickupLocation} → ${payload.destination}`,
        payload,
        createdAt: new Date().toISOString(),
        status: 'queued',
      };
      setOfflineActions((prev) => [action, ...prev]);
      showToast('Offline mode: ride allocation queued safely for sync.', 'info');
      return;
    }

    const out = allocateRideToQueue(
      activeSnapshot.stand,
      activeSnapshot.drivers,
      activeSnapshot.missedTurns,
      activeSnapshot.rides,
      {
        ...payload,
        createdByUid: user?.uid ?? 'demo-operator',
      }
    );

    if (!out.ok) {
      showToast(out.reason || 'Could not allocate ride.', 'error');
      return;
    }

    const detail = `Assigned ${payload.pickupLocation} → ${payload.destination} to #${formatQueueNo(
      out.assignedDriver!.queueNumber
    )} ${out.assignedDriver!.fullName} (${out.allocatedRide!.allocationType.replace('_', ' ')}).`;

    updateActiveStand((snap) => ({
      ...snap,
      stand: out.stand,
      drivers: out.drivers,
      missedTurns: out.missedTurns,
      rides: out.rides,
      notifications: [...out.notifications, ...snap.notifications].slice(0, 60),
      auditLogs: [
        makeLog(snap.stand.id, user?.uid ?? 'demo-operator', 'RIDE_ALLOCATED', detail),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));

    showToast(
      `Ride allocated to #${formatQueueNo(out.assignedDriver!.queueNumber)} ${out.assignedDriver!.fullName}.`
    );
  };

  const handleCompleteRide = (rideId: string) => {
    const out = completeRideInQueue(
      activeSnapshot.stand,
      activeSnapshot.drivers,
      activeSnapshot.rides,
      rideId
    );
    if (!out.ok) return;
    const ride = out.rides.find((r) => r.id === rideId);
    const drv = out.drivers.find((d) => d.id === ride?.actualDriverId);
    updateActiveStand((snap) => ({
      ...snap,
      stand: out.stand,
      drivers: out.drivers,
      rides: out.rides,
      auditLogs: [
        makeLog(
          snap.stand.id,
          user?.uid ?? 'demo-operator',
          'RIDE_COMPLETED',
          `Completed ${ride?.pickupLocation} → ${ride?.destination} (${drv?.fullName ?? 'driver'}).`
        ),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    showToast(`Ride completed for ${drv ? `#${formatQueueNo(drv.queueNumber)} ${drv.fullName}` : 'driver'}.`);
  };

  const handleChangeDriverStatus = (driverId: string, status: DriverStatus) => {
    const out = changeDriverStatus(
      activeSnapshot.stand,
      activeSnapshot.drivers,
      activeSnapshot.missedTurns,
      driverId,
      status
    );
    const drv = out.drivers.find((d) => d.id === driverId);
    updateActiveStand((snap) => ({
      ...snap,
      drivers: out.drivers,
      missedTurns: out.missedTurns,
      notifications: [...out.notifications, ...snap.notifications].slice(0, 60),
      auditLogs: [
        makeLog(
          snap.stand.id,
          user?.uid ?? 'demo-admin',
          'STATUS_CHANGED',
          `Driver #${drv ? formatQueueNo(drv.queueNumber) : '--'} ${drv?.fullName ?? ''} set to ${status.replace('_', ' ')}.${
            out.restoredCount > 0 ? ` Restored ${out.restoredCount} missed turn(s).` : ''
          }`
        ),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    if (out.restoredCount > 0) {
      showToast(
        `${drv?.fullName ?? 'Driver'} returned — ${out.restoredCount} missed turn(s) restored with priority!`
      );
    } else {
      showToast(`${drv?.fullName ?? 'Driver'} status updated to ${status.replace('_', ' ')}.`, 'info');
    }
  };

  const handleAddDriver = (payload: {
    fullName: string;
    vehiclePlate: string;
    vehicleColor: string;
  }) => {
    const maxQ = activeSnapshot.drivers.reduce((m, d) => Math.max(m, d.queueNumber), 0);
    const nextQ = maxQ + 1;
    const now = new Date().toISOString();
    const newDriver: Driver = {
      id: `${activeSnapshot.stand.id.slice(0, 5)}-drv-${Date.now().toString(36)}`,
      standId: activeSnapshot.stand.id,
      queueNumber: nextQ,
      fullName: payload.fullName,
      vehiclePlate: payload.vehiclePlate,
      vehicleColor: payload.vehicleColor,
      status: 'available',
      completedRidesTotal: 0,
      completedRidesToday: 0,
      completedRidesWeek: 0,
      completedRidesMonth: 0,
      missedTurnsCount: 0,
      pendingRecoveryCount: 0,
      exchangeGivenCount: 0,
      exchangeTakenCount: 0,
      consecutiveRides: 0,
      qrToken: `TUK-${activeSnapshot.stand.city.slice(0, 3).toUpperCase()}-${formatQueueNo(
        nextQ
      )}-${payload.vehiclePlate.replace(/[^A-Z0-9]/g, '')}`,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    updateActiveStand((snap) => ({
      ...snap,
      drivers: [...snap.drivers, newDriver],
      auditLogs: [
        makeLog(
          snap.stand.id,
          user?.uid ?? 'demo-admin',
          'DRIVER_REGISTERED',
          `Registered ${newDriver.fullName} (${newDriver.vehiclePlate}) at Queue #${formatQueueNo(nextQ)}.`
        ),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    showToast(`Registered ${newDriver.fullName} at permanent Queue #${formatQueueNo(nextQ)}.`);
  };

  const handleRemoveDriver = (driverId: string) => {
    const drv = activeSnapshot.drivers.find((d) => d.id === driverId);
    updateActiveStand((snap) => ({
      ...snap,
      drivers: snap.drivers.map((d) => (d.id === driverId ? { ...d, active: false } : d)),
      auditLogs: [
        makeLog(
          snap.stand.id,
          user?.uid ?? 'demo-admin',
          'DRIVER_DEACTIVATED',
          `Deactivated ${drv?.fullName ?? driverId}.`
        ),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    showToast(`${drv?.fullName ?? 'Driver'} deactivated from active rotation.`, 'info');
  };

  const handleUpdateDriverLocation = (
    driverId: string,
    location: GeoPoint | null,
    sharingEnabled: boolean
  ) => {
    const now = new Date().toISOString();
    updateActiveStand((snap) => ({
      ...snap,
      drivers: snap.drivers.map((d) =>
        d.id === driverId
          ? {
              ...d,
              location: location ?? undefined,
              locationSharingEnabled: sharingEnabled,
              updatedAt: now,
            }
          : d
      ),
    }));
  };

  const handleStandLocationResolved = (point: GeoPoint) => {
    updateActiveStand((snap) => {
      const existing = snap.stand.location;
      if (
        existing &&
        Math.abs(existing.lat - point.lat) < 0.00001 &&
        Math.abs(existing.lng - point.lng) < 0.00001
      ) {
        return snap;
      }
      return {
        ...snap,
        stand: {
          ...snap.stand,
          location: point,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleRequestExchange = (payload: {
    rideId: string;
    fromDriverId: string;
    toDriverId: string;
    reason: string;
  }) => {
    const now = new Date().toISOString();
    const newEx: RideExchange = {
      id: `ex-${Date.now().toString(36)}`,
      standId: activeSnapshot.stand.id,
      ...payload,
      status: 'pending_approval',
      requestedByUid: user?.uid ?? 'demo-driver',
      createdAt: now,
      updatedAt: now,
    };
    const from = activeSnapshot.drivers.find((d) => d.id === payload.fromDriverId);
    const to = activeSnapshot.drivers.find((d) => d.id === payload.toDriverId);
    updateActiveStand((snap) => ({
      ...snap,
      exchanges: [newEx, ...snap.exchanges],
      notifications: [
        {
          id: `notif-${Date.now().toString(36)}`,
          standId: snap.stand.id,
          type: 'exchange_requested',
          title: `Exchange requested (#${from ? formatQueueNo(from.queueNumber) : '--'} → #${
            to ? formatQueueNo(to.queueNumber) : '--'
          })`,
          message: `${from?.fullName ?? ''} asked ${to?.fullName ?? ''} to cover ride: ${payload.reason}`,
          read: false,
          createdAt: now,
          updatedAt: now,
        },
        ...snap.notifications,
      ],
    }));
    showToast('Ride exchange request submitted for approval.');
  };

  const handleApproveExchange = (exchangeId: string) => {
    const out = approveRideExchangeInQueue(
      activeSnapshot.stand,
      activeSnapshot.drivers,
      activeSnapshot.missedTurns,
      activeSnapshot.rides,
      activeSnapshot.exchanges,
      exchangeId
    );
    if (!out.ok) {
      showToast(out.reason || 'Exchange approval failed.', 'error');
      return;
    }
    updateActiveStand((snap) => ({
      ...snap,
      drivers: out.drivers,
      missedTurns: out.missedTurns,
      rides: out.rides,
      exchanges: out.exchanges,
      notifications: [...out.notifications, ...snap.notifications].slice(0, 60),
      auditLogs: [
        makeLog(
          snap.stand.id,
          user?.uid ?? 'demo-admin',
          'EXCHANGE_APPROVED',
          out.notifications[0]?.message || 'Ride exchange approved.'
        ),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    showToast('Ride exchange approved and opportunity credit saved.');
  };

  const handleRejectExchange = (exchangeId: string) => {
    const now = new Date().toISOString();
    updateActiveStand((snap) => ({
      ...snap,
      exchanges: snap.exchanges.map((ex) =>
        ex.id === exchangeId ? { ...ex, status: 'rejected', updatedAt: now } : ex
      ),
    }));
    showToast('Ride exchange rejected.', 'info');
  };

  const handleSubmitComplaint = (payload: {
    driverId: string;
    category: ComplaintCategory;
    subject: string;
    description: string;
  }) => {
    const now = new Date().toISOString();
    updateActiveStand((snap) => ({
      ...snap,
      complaints: [
        {
          id: `cmp-${Date.now().toString(36)}`,
          standId: snap.stand.id,
          ...payload,
          submittedByUid: user?.uid ?? 'demo-driver',
          status: 'open',
          createdAt: now,
          updatedAt: now,
        },
        ...snap.complaints,
      ],
    }));
    showToast('Complaint submitted to stand administrator.');
  };

  const handleResolveComplaint = (complaintId: string, resolutionNote: string) => {
    const now = new Date().toISOString();
    updateActiveStand((snap) => ({
      ...snap,
      complaints: snap.complaints.map((c) =>
        c.id === complaintId
          ? { ...c, status: 'resolved', resolutionNote, updatedAt: now }
          : c
      ),
      auditLogs: [
        makeLog(snap.stand.id, user?.uid ?? 'demo-admin', 'COMPLAINT_RESOLVED', resolutionNote),
        ...snap.auditLogs,
      ].slice(0, 80),
    }));
    showToast('Complaint marked as resolved.');
  };

  const handleCreateStand = (payload: {
    name: string;
    city: string;
    district: string;
    capacity: number;
    avgRideDurationMin: number;
    baseFareLkr: number;
  }) => {
    const now = new Date().toISOString();
    const id = `stand-${payload.city.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()
      .toString(36)
      .slice(-4)}`;
    const newSnap: StandSnapshot = {
      stand: {
        id,
        ...payload,
        currentCursorQueueNo: 1,
        totalCompletedRides: 0,
        fairnessWindowRides: 10,
        recoveryPriorityEnabled: true,
        active: true,
        createdAt: now,
        updatedAt: now,
      },
      drivers: [],
      missedTurns: [],
      rides: [],
      exchanges: [],
      notifications: [],
      complaints: [],
      auditLogs: [],
    };
    setState((prev) => ({
      stands: [...prev.stands, newSnap],
      activeStandId: id,
    }));
    showToast(`Created ${payload.name} and switched active stand.`);
  };

  const handleSyncOfflineQueue = () => {
    const queued = offlineActions.filter((a) => a.status === 'queued');
    if (queued.length === 0) return;

    let synced = 0;
    let duplicates = 0;

    setState((prev) => {
      const stands = prev.stands.map((snap) => {
        const relevant = queued.filter((a) => a.standId === snap.stand.id);
        if (relevant.length === 0) return snap;
        let current = snap;
        for (const act of relevant) {
          if (act.type === 'ALLOCATE_RIDE') {
            const p = act.payload as {
              pickupLocation: string;
              destination: string;
              passengerCount: number;
              estimatedFareLkr: number;
              manualDriverId?: string;
              idempotencyKey: string;
            };
            const out = allocateRideToQueue(
              current.stand,
              current.drivers,
              current.missedTurns,
              current.rides,
              { ...p, createdByUid: user?.uid ?? 'offline-sync' }
            );
            if (out.duplicate) {
              duplicates += 1;
            } else if (out.ok) {
              synced += 1;
              current = {
                ...current,
                stand: out.stand,
                drivers: out.drivers,
                missedTurns: out.missedTurns,
                rides: out.rides,
                notifications: [...out.notifications, ...current.notifications].slice(0, 60),
              };
            }
          }
        }
        return current;
      });
      return { ...prev, stands };
    });

    setOfflineActions((prev) =>
      prev.map((a) => (a.status === 'queued' ? { ...a, status: 'synced' } : a))
    );
    showToast(
      `Synced ${synced} offline action(s)${duplicates > 0 ? ` (${duplicates} duplicate(s) safely skipped)` : ''}.`
    );
  };

  const handleSwitchRole = (role: UserRole) => {
    if (!user) return;
    setUser({ ...user, role });
    if (role === 'driver') setActiveSection('driver');
    else if (role === 'operator') setActiveSection('operator');
    else setActiveSection('overview');
  };

  const handleSignOut = async () => {
    if (isFirebaseAuthed) {
      await signOutFirebase().catch(() => undefined);
      setIsFirebaseAuthed(false);
    }
    setUser(null);
  };

  if (!user) {
    return (
      <LoginView
        language={language}
        theme={theme}
        onChangeLanguage={setLanguage}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onGoogleLogin={async () => {
          await signInWithGoogle();
        }}
        onDemoLogin={(role) => {
          setUser(createDemoUserProfile(role, state.activeStandId));
          if (role === 'driver') setActiveSection('driver');
          else if (role === 'operator') setActiveSection('operator');
          else setActiveSection('overview');
        }}
      />
    );
  }

  const unreadNotifs = activeSnapshot.notifications.filter((n) => !n.read).length;
  const pendingOfflineCount = offlineActions.filter((a) => a.status === 'queued').length;
  const openComplaintsCount = activeSnapshot.complaints.filter(
    (c) => c.status === 'open' || c.status === 'reviewing'
  ).length;
  const pendingExchangesCount = activeSnapshot.exchanges.filter(
    (e) => e.status === 'pending_approval' || e.status === 'pending_peer'
  ).length;

  const sectionTitles: Record<AppSection, string> = {
    overview: t.nav.overview,
    locations: t.nav.locations,
    queue: t.nav.queue,
    operator: t.nav.operator,
    driver: t.nav.driver,
    exchanges: t.nav.exchanges,
    analytics: t.nav.analytics,
    complaints: t.nav.complaints,
    stands: t.nav.stands,
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        user={user}
        onSwitchRole={handleSwitchRole}
        stands={state.stands}
        activeStandId={state.activeStandId}
        onSelectStand={(id) => {
          setState((prev) => ({ ...prev, activeStandId: id }));
          const snap = state.stands.find((s) => s.stand.id === id);
          if (snap?.drivers[0]) setSelectedDriverId(snap.drivers[0].id);
        }}
        language={language}
        onChangeLanguage={setLanguage}
        isOfflineSimulated={isOfflineSimulated}
        onToggleOffline={() => {
          const next = !isOfflineSimulated;
          setIsOfflineSimulated(next);
          if (!next && pendingOfflineCount > 0) {
            showToast('Back online! Open Notifications to sync queued actions.', 'info');
          }
        }}
        pendingOfflineCount={pendingOfflineCount}
        openComplaintsCount={openComplaintsCount}
        pendingExchangesCount={pendingExchangesCount}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Header */}
        <header className="h-16 px-4 sm:px-6 lg:px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {sectionTitles[activeSection]}
              </h1>
              <p className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-live-dot shrink-0" />
                {activeSnapshot.stand.name} · {activeSnapshot.stand.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <LanguageSwitcher language={language} onChange={setLanguage} />
            </div>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label="Open notifications"
              className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {(unreadNotifs > 0 || pendingOfflineCount > 0) && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-amber-600 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs + pendingOfflineCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowNewRideModal(true)}
              aria-label={t.actions.newRide}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t.actions.newRide}</span>
            </button>
          </div>
        </header>

        {/* Demo Key Quota Exceeded Banner (Google Maps Platform Case A) */}
        {mapsQuotaExceeded && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-800 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 dark:text-amber-100"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>
                <strong>{t.locations.quotaExceededTitle}:</strong> {t.locations.quotaExceededBody}
              </span>
            </div>
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline whitespace-nowrap text-amber-900 dark:text-amber-300"
            >
              {t.locations.quotaExceededLink}
            </a>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <div key={activeSection} className="animate-page-enter">
          {activeSection === 'overview' && (
            <OverviewView
              snapshot={activeSnapshot}
              nextEligible={nextEligible}
              language={language}
              onOpenNewRide={() => setShowNewRideModal(true)}
              onOpenQrScan={() => setQrModalState({ mode: 'scan' })}
              onNavigate={setActiveSection}
              onQuickCompleteRide={handleCompleteRide}
            />
          )}

          {activeSection === 'locations' && (
            <LocationsView
              stand={activeSnapshot.stand}
              drivers={activeSnapshot.drivers}
              rides={activeSnapshot.rides}
              language={language}
              role={user.role}
              activeDriverId={selectedDriverId}
              focusedRideId={focusedRideId}
              onFocusRide={setFocusedRideId}
              onUpdateDriverLocation={handleUpdateDriverLocation}
              onStandLocationResolved={handleStandLocationResolved}
              onOpenNewRide={() => setShowNewRideModal(true)}
            />
          )}

          {activeSection === 'queue' && (
            <QueueView
              snapshot={activeSnapshot}
              nextEligible={nextEligible}
              language={language}
              onChangeDriverStatus={handleChangeDriverStatus}
              onAddDriver={handleAddDriver}
              onRemoveDriver={handleRemoveDriver}
              onShowDriverQr={(driver) => setQrModalState({ mode: 'view', driver })}
              onToggleRecoveryPriority={(enabled) =>
                updateActiveStand((snap) => ({
                  ...snap,
                  stand: { ...snap.stand, recoveryPriorityEnabled: enabled },
                }))
              }
              onOpenNewRide={() => setShowNewRideModal(true)}
            />
          )}

          {activeSection === 'operator' && (
            <OperatorView
              snapshot={activeSnapshot}
              nextEligible={nextEligible}
              language={language}
              onOpenNewRide={() => setShowNewRideModal(true)}
              onOpenQrScan={() => setQrModalState({ mode: 'scan' })}
              onCompleteRide={handleCompleteRide}
              onApproveExchange={handleApproveExchange}
              onRejectExchange={handleRejectExchange}
              onViewRideOnMap={(rideId) => {
                setFocusedRideId(rideId);
                setActiveSection('locations');
              }}
            />
          )}

          {activeSection === 'driver' && (
            <DriverView
              snapshot={activeSnapshot}
              nextEligible={nextEligible}
              language={language}
              selectedDriverId={selectedDriverId}
              onSelectDriver={setSelectedDriverId}
              onChangeDriverStatus={handleChangeDriverStatus}
              onShowDriverQr={(driver) => setQrModalState({ mode: 'view', driver })}
              onRequestExchange={handleRequestExchange}
              onUpdateDriverLocation={handleUpdateDriverLocation}
              onStandLocationResolved={handleStandLocationResolved}
            />
          )}

          {activeSection === 'exchanges' && (
            <ExchangesView
              snapshot={activeSnapshot}
              language={language}
              onApproveExchange={handleApproveExchange}
              onRejectExchange={handleRejectExchange}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView snapshot={activeSnapshot} language={language} />
          )}

          {activeSection === 'complaints' && (
            <ComplaintsView
              snapshot={activeSnapshot}
              language={language}
              onSubmitComplaint={handleSubmitComplaint}
              onResolveComplaint={handleResolveComplaint}
            />
          )}

          {activeSection === 'stands' && (
            <StandsView
              stands={state.stands}
              activeStandId={state.activeStandId}
              language={language}
              onSelectStand={(id) => {
                setState((prev) => ({ ...prev, activeStandId: id }));
                setActiveSection('overview');
              }}
              onCreateStand={handleCreateStand}
            />
          )}
          </div>
        </main>
      </div>

      {/* Modals & Drawers */}
      {showNewRideModal && (
        <NewRideModal
          stand={activeSnapshot.stand}
          drivers={activeSnapshot.drivers}
          nextEligible={nextEligible}
          language={language}
          onClose={() => setShowNewRideModal(false)}
          onSubmit={handleAllocateRide}
        />
      )}

      {qrModalState && (
        <QrCodeModal
          mode={qrModalState.mode}
          driver={qrModalState.driver}
          drivers={activeSnapshot.drivers}
          standName={activeSnapshot.stand.name}
          language={language}
          onClose={() => setQrModalState(null)}
          onVerifiedDriver={(driver) => {
            showToast(`Verified #${formatQueueNo(driver.queueNumber)} ${driver.fullName} (${driver.status.replace('_', ' ')}).`);
          }}
        />
      )}

      <NotificationsDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={activeSnapshot.notifications}
        language={language}
        onMarkAllRead={() =>
          updateActiveStand((snap) => ({
            ...snap,
            notifications: snap.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        offlineActions={offlineActions}
        isOffline={isOfflineSimulated}
        onSyncOffline={handleSyncOfflineQueue}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-fade-up fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border text-sm font-medium shadow-lg transition-all ${
            toast.kind === 'error'
              ? 'bg-rose-950 border-rose-800 text-rose-100'
              : toast.kind === 'info'
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : 'bg-emerald-950 border-emerald-800 text-emerald-100'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('tukqueue_lang');
      if (saved === 'en' || saved === 'ta' || saved === 'si') return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  return (
    <ErrorBoundary>
      <MapsProvider language={language}>
        <WorkspaceApp language={language} setLanguage={setLanguage} />
      </MapsProvider>
    </ErrorBoundary>
  );
}
