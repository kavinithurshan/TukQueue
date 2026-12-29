import type {
  AllocationType,
  Driver,
  DriverStatus,
  DriverWaitEstimate,
  FairnessMetrics,
  GeoPoint,
  MissedTurn,
  MissedTurnReason,
  NextEligibleResult,
  NotificationItem,
  RideAllocation,
  RideExchange,
  ScenarioResult,
  ThreeWheelerStand,
} from '../types';

function makeId(prefix: string, seed?: string): string {
  const clean = (seed ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}-${clean}`.slice(0, 64);
}

export function formatQueueNo(n: number): string {
  return String(n).padStart(2, '0');
}

export function sortDriversByQueue(drivers: Driver[]): Driver[] {
  return [...drivers].filter((d) => d.active).sort((a, b) => a.queueNumber - b.queueNumber);
}

function getSkipReason(status: DriverStatus): MissedTurnReason | null {
  if (status === 'temporarily_absent') return 'temporarily_absent';
  if (status === 'on_break') return 'on_break';
  if (status === 'offline') return 'offline';
  return null;
}

/**
 * Intelligent Fair Ride Allocation selector.
 * Rules:
 * 1. Never permanently remove unavailable drivers from their permanent queue number.
 * 2. Prioritize restored/pending missed turns (FIFO) when recoveryPriorityEnabled is true,
 *    with anti-monopoly fairness cap (defer 1 turn if consecutiveRides >= 2 and another
 *    available driver has fewer completed rides).
 * 3. Otherwise rotate strictly from stand.currentCursorQueueNo across active drivers.
 * 4. Track unavailable drivers skipped so MissedTurn compensation records are created.
 */
export function getNextEligibleDriver(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  missedTurns: MissedTurn[]
): NextEligibleResult {
  const activeDrivers = sortDriversByQueue(drivers);
  if (activeDrivers.length === 0) {
    return {
      driver: null,
      allocationType: 'normal_queue',
      fulfilledMissedTurn: null,
      skippedDrivers: [],
      nextCursorQueueNo: stand.currentCursorQueueNo,
      explanation: 'No active drivers registered at this stand.',
    };
  }

  const availableDrivers = activeDrivers.filter((d) => d.status === 'available');
  if (availableDrivers.length === 0) {
    return {
      driver: null,
      allocationType: 'normal_queue',
      fulfilledMissedTurn: null,
      skippedDrivers: [],
      nextCursorQueueNo: stand.currentCursorQueueNo,
      explanation: 'No drivers are currently available at this stand.',
    };
  }

  // Step 1: Check Turn Recovery Queue (pending or restored missed turns, FIFO)
  if (stand.recoveryPriorityEnabled) {
    const driverMap = new Map(activeDrivers.map((d) => [d.id, d]));
    const pendingRecoveries = missedTurns
      .filter((t) => t.standId === stand.id && (t.status === 'pending' || t.status === 'restored'))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    for (const turn of pendingRecoveries) {
      const candidate = driverMap.get(turn.driverId);
      if (!candidate || candidate.status !== 'available') continue;

      // Fairness safeguard: prevent one returning driver from monopolizing back-to-back rides
      const hasLowerRidePeer = availableDrivers.some(
        (d) => d.id !== candidate.id && d.completedRidesToday < candidate.completedRidesToday
      );
      if (candidate.consecutiveRides >= 2 && hasLowerRidePeer) {
        continue;
      }

      return {
        driver: candidate,
        allocationType: 'turn_recovery',
        fulfilledMissedTurn: turn,
        skippedDrivers: [],
        nextCursorQueueNo: stand.currentCursorQueueNo, // preserve normal cursor position
        explanation: `Driver #${formatQueueNo(candidate.queueNumber)} (${candidate.fullName}) prioritized to recover a missed turn.`,
      };
    }
  }

  // Step 2: Normal round-robin rotation starting from currentCursorQueueNo
  const totalCount = activeDrivers.length;
  let startIdx = activeDrivers.findIndex((d) => d.queueNumber >= stand.currentCursorQueueNo);
  if (startIdx === -1) startIdx = 0;

  const skippedDrivers: Array<{ driver: Driver; reason: MissedTurnReason }> = [];
  let selected: Driver | null = null;
  let selectedIdx = -1;

  for (let offset = 0; offset < totalCount; offset++) {
    const idx = (startIdx + offset) % totalCount;
    const candidate = activeDrivers[idx];
    if (candidate.status === 'available') {
      selected = candidate;
      selectedIdx = idx;
      break;
    }
    const reason = getSkipReason(candidate.status);
    if (reason) {
      skippedDrivers.push({ driver: candidate, reason });
    }
  }

  if (!selected) {
    return {
      driver: null,
      allocationType: 'normal_queue',
      fulfilledMissedTurn: null,
      skippedDrivers,
      nextCursorQueueNo: stand.currentCursorQueueNo,
      explanation: 'No eligible driver found in rotation.',
    };
  }

  const nextIdx = (selectedIdx + 1) % totalCount;
  const nextCursorQueueNo = activeDrivers[nextIdx].queueNumber;
  const allocationType: AllocationType =
    skippedDrivers.length > 0 ? 'absence_cover' : 'normal_queue';

  const explanation =
    skippedDrivers.length > 0
      ? `Driver #${formatQueueNo(selected.queueNumber)} covers for ${skippedDrivers
          .map((s) => `#${formatQueueNo(s.driver.queueNumber)}`)
          .join(', ')}. Missed turns recorded automatically.`
      : `Driver #${formatQueueNo(selected.queueNumber)} (${selected.fullName}) is next in normal queue rotation.`;

  return {
    driver: selected,
    allocationType,
    fulfilledMissedTurn: null,
    skippedDrivers,
    nextCursorQueueNo,
    explanation,
  };
}

export interface AllocationInput {
  idempotencyKey: string;
  pickupLocation: string;
  pickupCoords?: GeoPoint;
  destination: string;
  destinationCoords?: GeoPoint;
  passengerCount: number;
  estimatedFareLkr: number;
  estimatedDurationMin?: number;
  createdByUid: string;
  manualDriverId?: string;
  nowIso?: string;
}

export interface AllocationOutcome {
  ok: boolean;
  duplicate: boolean;
  reason?: string;
  stand: ThreeWheelerStand;
  drivers: Driver[];
  missedTurns: MissedTurn[];
  rides: RideAllocation[];
  notifications: NotificationItem[];
  allocatedRide?: RideAllocation;
  assignedDriver?: Driver;
  createdMissedTurns: MissedTurn[];
}

export function allocateRideToQueue(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  missedTurns: MissedTurn[],
  rides: RideAllocation[],
  input: AllocationInput
): AllocationOutcome {
  const now = input.nowIso ?? new Date().toISOString();

  // Duplicate allocation prevention via idempotency key
  const existingByKey = rides.find(
    (r) => r.standId === stand.id && r.idempotencyKey === input.idempotencyKey
  );
  if (existingByKey) {
    return {
      ok: false,
      duplicate: true,
      reason: `Duplicate allocation blocked for key "${input.idempotencyKey}".`,
      stand,
      drivers,
      missedTurns,
      rides,
      notifications: [],
      allocatedRide: existingByKey,
      createdMissedTurns: [],
    };
  }

  let selectedDriver: Driver | null = null;
  let allocationType: AllocationType = 'normal_queue';
  let fulfilledTurn: MissedTurn | null = null;
  let skippedDrivers: Array<{ driver: Driver; reason: MissedTurnReason }> = [];
  let nextCursorQueueNo = stand.currentCursorQueueNo;

  if (input.manualDriverId) {
    const manual = drivers.find((d) => d.id === input.manualDriverId && d.active);
    if (!manual || manual.status !== 'available') {
      return {
        ok: false,
        duplicate: false,
        reason: 'Selected driver is not currently available.',
        stand,
        drivers,
        missedTurns,
        rides,
        notifications: [],
        createdMissedTurns: [],
      };
    }
    selectedDriver = manual;
    allocationType = 'manual_override';
  } else {
    const decision = getNextEligibleDriver(stand, drivers, missedTurns);
    selectedDriver = decision.driver;
    allocationType = decision.allocationType;
    fulfilledTurn = decision.fulfilledMissedTurn;
    skippedDrivers = decision.skippedDrivers;
    nextCursorQueueNo = decision.nextCursorQueueNo;
  }

  if (!selectedDriver) {
    return {
      ok: false,
      duplicate: false,
      reason: 'No available drivers in the queue right now.',
      stand,
      drivers,
      missedTurns,
      rides,
      notifications: [],
      createdMissedTurns: [],
    };
  }

  const rideId = makeId('ride', `${stand.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`);
  const originalDriverId =
    skippedDrivers.length > 0 ? skippedDrivers[0].driver.id : selectedDriver.id;

  const newRide: RideAllocation = {
    id: rideId,
    standId: stand.id,
    idempotencyKey: input.idempotencyKey,
    pickupLocation: input.pickupLocation.trim(),
    ...(input.pickupCoords ? { pickupCoords: input.pickupCoords } : {}),
    destination: input.destination.trim(),
    ...(input.destinationCoords ? { destinationCoords: input.destinationCoords } : {}),
    passengerCount: Math.max(1, Math.min(5, input.passengerCount || 1)),
    estimatedFareLkr: Math.max(0, input.estimatedFareLkr || stand.baseFareLkr),
    estimatedDurationMin: Math.max(1, input.estimatedDurationMin ?? stand.avgRideDurationMin),
    originalDriverId,
    actualDriverId: selectedDriver.id,
    allocationType,
    status: 'in_progress',
    createdByUid: input.createdByUid,
    createdAt: now,
    updatedAt: now,
  };

  // Build new missed turns for every skipped unavailable driver
  const createdMissedTurns: MissedTurn[] = skippedDrivers.map((skip, idx) => ({
    id: makeId('mt', `${skip.driver.queueNumber}-${Date.now().toString(36)}-${idx}`),
    standId: stand.id,
    driverId: skip.driver.id,
    coveredByDriverId: selectedDriver!.id,
    rideId,
    reason: skip.reason,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  }));

  const skippedIds = new Set(skippedDrivers.map((s) => s.driver.id));

  // Update missedTurns list (mark fulfilled if recovery)
  const updatedMissedTurns: MissedTurn[] = [
    ...createdMissedTurns,
    ...missedTurns.map((t) =>
      fulfilledTurn && t.id === fulfilledTurn.id
        ? { ...t, status: 'fulfilled' as const, updatedAt: now }
        : t
    ),
  ];

  // Update drivers atomically
  const updatedDrivers: Driver[] = drivers.map((d) => {
    if (d.id === selectedDriver!.id) {
      return {
        ...d,
        status: 'on_ride' as const,
        consecutiveRides: d.consecutiveRides + 1,
        pendingRecoveryCount: fulfilledTurn
          ? Math.max(0, d.pendingRecoveryCount - 1)
          : d.pendingRecoveryCount,
        updatedAt: now,
      };
    }
    if (skippedIds.has(d.id)) {
      return {
        ...d,
        missedTurnsCount: d.missedTurnsCount + 1,
        pendingRecoveryCount: d.pendingRecoveryCount + 1,
        consecutiveRides: 0,
        updatedAt: now,
      };
    }
    // Reset consecutive streak when someone else takes a turn
    if (d.consecutiveRides > 0 && d.status === 'available') {
      return { ...d, consecutiveRides: 0, updatedAt: now };
    }
    return d;
  });

  const updatedStand: ThreeWheelerStand = {
    ...stand,
    currentCursorQueueNo: nextCursorQueueNo,
    updatedAt: now,
  };

  // Emit Notifications
  const notifications: NotificationItem[] = [
    {
      id: makeId('notif', `alloc-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'ride_allocated',
      title: `Ride allocated to #${formatQueueNo(selectedDriver.queueNumber)}`,
      message: `${selectedDriver.fullName} assigned ${newRide.pickupLocation} → ${newRide.destination} (${allocationType.replace('_', ' ')}).`,
      read: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const skip of skippedDrivers) {
    notifications.push({
      id: makeId('notif', `skip-${skip.driver.queueNumber}-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'turn_skipped',
      title: `Turn #${formatQueueNo(skip.driver.queueNumber)} skipped & saved`,
      message: `${skip.driver.fullName} was ${skip.reason.replace('_', ' ')}. Covered by #${formatQueueNo(selectedDriver.queueNumber)}. Recovery opportunity preserved.`,
      read: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Notify next approaching driver
  const upcoming = getNextEligibleDriver(updatedStand, updatedDrivers, updatedMissedTurns);
  if (upcoming.driver) {
    notifications.push({
      id: makeId('notif', `next-${upcoming.driver.queueNumber}-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'turn_approaching',
      title: `Driver #${formatQueueNo(upcoming.driver.queueNumber)} is next up`,
      message: upcoming.explanation,
      read: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    ok: true,
    duplicate: false,
    stand: updatedStand,
    drivers: updatedDrivers,
    missedTurns: updatedMissedTurns,
    rides: [newRide, ...rides],
    notifications,
    allocatedRide: newRide,
    assignedDriver: updatedDrivers.find((d) => d.id === selectedDriver!.id),
    createdMissedTurns,
  };
}

export function completeRideInQueue(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  rides: RideAllocation[],
  rideId: string,
  actualDurationMin?: number,
  nowIso?: string
): {
  ok: boolean;
  stand: ThreeWheelerStand;
  drivers: Driver[];
  rides: RideAllocation[];
} {
  const now = nowIso ?? new Date().toISOString();
  const target = rides.find((r) => r.id === rideId);
  if (!target || target.status === 'completed' || target.status === 'cancelled') {
    return { ok: false, stand, drivers, rides };
  }

  const duration = actualDurationMin ?? target.estimatedDurationMin;
  const newAvg =
    stand.totalCompletedRides === 0
      ? duration
      : Math.round(((stand.avgRideDurationMin * 9 + duration) / 10) * 10) / 10;

  const updatedRides = rides.map((r) =>
    r.id === rideId
      ? { ...r, status: 'completed' as const, estimatedDurationMin: duration, updatedAt: now }
      : r
  );

  const updatedDrivers = drivers.map((d) => {
    if (d.id === target.actualDriverId) {
      return {
        ...d,
        status: d.status === 'on_ride' ? ('available' as const) : d.status,
        completedRidesTotal: d.completedRidesTotal + 1,
        completedRidesToday: d.completedRidesToday + 1,
        completedRidesWeek: d.completedRidesWeek + 1,
        completedRidesMonth: d.completedRidesMonth + 1,
        updatedAt: now,
      };
    }
    return d;
  });

  const updatedStand: ThreeWheelerStand = {
    ...stand,
    avgRideDurationMin: Math.max(4, Math.min(120, newAvg)),
    totalCompletedRides: stand.totalCompletedRides + 1,
    updatedAt: now,
  };

  return { ok: true, stand: updatedStand, drivers: updatedDrivers, rides: updatedRides };
}

export function changeDriverStatus(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  missedTurns: MissedTurn[],
  driverId: string,
  newStatus: DriverStatus,
  nowIso?: string
): {
  drivers: Driver[];
  missedTurns: MissedTurn[];
  notifications: NotificationItem[];
  restoredCount: number;
} {
  const now = nowIso ?? new Date().toISOString();
  const target = drivers.find((d) => d.id === driverId);
  if (!target) {
    return { drivers, missedTurns, notifications: [], restoredCount: 0 };
  }

  const returningFromAway =
    newStatus === 'available' &&
    (target.status === 'temporarily_absent' ||
      target.status === 'on_break' ||
      target.status === 'offline');

  let restoredCount = 0;
  const updatedMissedTurns = missedTurns.map((t) => {
    if (returningFromAway && t.driverId === driverId && t.status === 'pending') {
      restoredCount += 1;
      return { ...t, status: 'restored' as const, updatedAt: now };
    }
    return t;
  });

  const pendingForDriver = updatedMissedTurns.filter(
    (t) => t.driverId === driverId && (t.status === 'pending' || t.status === 'restored')
  ).length;

  const updatedDrivers = drivers.map((d) =>
    d.id === driverId
      ? {
          ...d,
          status: newStatus,
          pendingRecoveryCount: pendingForDriver,
          updatedAt: now,
        }
      : d
  );

  const notifications: NotificationItem[] = [];
  if (returningFromAway && restoredCount > 0) {
    notifications.push({
      id: makeId('notif', `restore-${target.queueNumber}-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'opportunity_restored',
      title: `Missed turn restored for #${formatQueueNo(target.queueNumber)}`,
      message: `${target.fullName} returned from absence. ${restoredCount} pending opportunity(ies) restored with recovery priority.`,
      read: false,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    notifications.push({
      id: makeId('notif', `status-${target.queueNumber}-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'queue_changed',
      title: `Driver #${formatQueueNo(target.queueNumber)} status updated`,
      message: `${target.fullName} is now ${newStatus.replace('_', ' ')}.`,
      read: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { drivers: updatedDrivers, missedTurns: updatedMissedTurns, notifications, restoredCount };
}

export function approveRideExchangeInQueue(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  missedTurns: MissedTurn[],
  rides: RideAllocation[],
  exchanges: RideExchange[],
  exchangeId: string,
  nowIso?: string
): {
  ok: boolean;
  reason?: string;
  drivers: Driver[];
  missedTurns: MissedTurn[];
  rides: RideAllocation[];
  exchanges: RideExchange[];
  notifications: NotificationItem[];
} {
  const now = nowIso ?? new Date().toISOString();
  const ex = exchanges.find((item) => item.id === exchangeId);
  if (!ex || ex.status === 'approved' || ex.status === 'rejected') {
    return {
      ok: false,
      reason: 'Exchange cannot be approved in its current state.',
      drivers,
      missedTurns,
      rides,
      exchanges,
      notifications: [],
    };
  }

  const fromDriver = drivers.find((d) => d.id === ex.fromDriverId);
  const toDriver = drivers.find((d) => d.id === ex.toDriverId);
  const ride = rides.find((r) => r.id === ex.rideId);

  if (!fromDriver || !toDriver || !ride) {
    return {
      ok: false,
      reason: 'Associated driver or ride record not found.',
      drivers,
      missedTurns,
      rides,
      exchanges,
      notifications: [],
    };
  }

  const compensationTurn: MissedTurn = {
    id: makeId('mt', `ex-${fromDriver.queueNumber}-${Date.now().toString(36)}`),
    standId: stand.id,
    driverId: fromDriver.id,
    coveredByDriverId: toDriver.id,
    rideId: ride.id,
    reason: 'exchange_given',
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  const updatedExchanges = exchanges.map((item) =>
    item.id === exchangeId ? { ...item, status: 'approved' as const, updatedAt: now } : item
  );

  const updatedRides = rides.map((r) =>
    r.id === ride.id
      ? {
          ...r,
          originalDriverId: r.originalDriverId || fromDriver.id,
          actualDriverId: toDriver.id,
          allocationType: 'ride_exchange' as const,
          updatedAt: now,
        }
      : r
  );

  const updatedDrivers = drivers.map((d) => {
    if (d.id === fromDriver.id) {
      return {
        ...d,
        status: d.status === 'on_ride' ? ('temporarily_absent' as const) : d.status,
        exchangeGivenCount: d.exchangeGivenCount + 1,
        missedTurnsCount: d.missedTurnsCount + 1,
        pendingRecoveryCount: d.pendingRecoveryCount + 1,
        updatedAt: now,
      };
    }
    if (d.id === toDriver.id) {
      return {
        ...d,
        status: ride.status === 'in_progress' || ride.status === 'allocated' ? ('on_ride' as const) : d.status,
        exchangeTakenCount: d.exchangeTakenCount + 1,
        updatedAt: now,
      };
    }
    return d;
  });

  const notifications: NotificationItem[] = [
    {
      id: makeId('notif', `exok-${Date.now().toString(36)}`),
      standId: stand.id,
      type: 'exchange_approved',
      title: `Exchange approved: #${formatQueueNo(fromDriver.queueNumber)} → #${formatQueueNo(toDriver.queueNumber)}`,
      message: `${toDriver.fullName} takes ${ride.pickupLocation} → ${ride.destination}. Recovery opportunity logged for ${fromDriver.fullName}.`,
      read: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    ok: true,
    drivers: updatedDrivers,
    missedTurns: [compensationTurn, ...missedTurns],
    rides: updatedRides,
    exchanges: updatedExchanges,
    notifications,
  };
}

/**
 * Queue Prediction Engine: Estimates waiting time for every active driver
 * based on average ride duration, active rides in progress, pending recovery turns,
 * and position behind the current queue cursor.
 */
export function calculateDriverWaitEstimates(
  stand: ThreeWheelerStand,
  drivers: Driver[],
  missedTurns: MissedTurn[],
  rides: RideAllocation[]
): DriverWaitEstimate[] {
  const activeDrivers = sortDriversByQueue(drivers);
  if (activeDrivers.length === 0) return [];

  const available = activeDrivers.filter((d) => d.status === 'available');
  const activeRideCount = rides.filter((r) => r.status === 'in_progress').length;
  const avgDuration = stand.avgRideDurationMin || 15;
  // Estimate ride demand pace: ~1 dispatch every avgDuration / max(1, activeRideCount || 1.5) minutes
  const dispatchIntervalMin = Math.max(
    4,
    Math.round(avgDuration / Math.max(1.2, Math.min(4, activeRideCount * 0.8 + 1)))
  );

  const recoveryIds = new Set(
    missedTurns
      .filter((t) => t.standId === stand.id && (t.status === 'pending' || t.status === 'restored'))
      .map((t) => t.driverId)
  );

  const recoveryCounts = new Map<string, number>();
  for (const t of missedTurns) {
    if (t.standId === stand.id && (t.status === 'pending' || t.status === 'restored')) {
      recoveryCounts.set(t.driverId, (recoveryCounts.get(t.driverId) ?? 0) + 1);
    }
  }

  let startIdx = activeDrivers.findIndex((d) => d.queueNumber >= stand.currentCursorQueueNo);
  if (startIdx === -1) startIdx = 0;

  const rotated: Driver[] = [];
  for (let i = 0; i < activeDrivers.length; i++) {
    rotated.push(activeDrivers[(startIdx + i) % activeDrivers.length]);
  }

  // Order available drivers: recovery drivers first (FIFO by pending count/queue), then normal rotation
  const priorityAvailable = rotated.filter((d) => d.status === 'available' && recoveryIds.has(d.id));
  const normalAvailable = rotated.filter((d) => d.status === 'available' && !recoveryIds.has(d.id));
  const dispatchOrder = [...priorityAvailable, ...normalAvailable];

  const estimates: DriverWaitEstimate[] = activeDrivers.map((d) => {
    const posIndex = dispatchOrder.findIndex((item) => item.id === d.id);
    if (posIndex === -1) {
      return {
        driverId: d.id,
        queueNumber: d.queueNumber,
        position: available.length + 1,
        estimatedWaitMin: d.status === 'on_ride' ? Math.round(avgDuration * 0.5) : 0,
        hasRecoveryPriority: recoveryIds.has(d.id),
        pendingRecoveries: recoveryCounts.get(d.id) ?? 0,
      };
    }
    return {
      driverId: d.id,
      queueNumber: d.queueNumber,
      position: posIndex + 1,
      estimatedWaitMin: posIndex * dispatchIntervalMin,
      hasRecoveryPriority: recoveryIds.has(d.id),
      pendingRecoveries: recoveryCounts.get(d.id) ?? 0,
    };
  });

  return estimates;
}

export function calculateFairnessMetrics(drivers: Driver[]): FairnessMetrics {
  const active = drivers.filter((d) => d.active);
  if (active.length === 0) {
    return {
      averageRides: 0,
      minRides: 0,
      maxRides: 0,
      spread: 0,
      stdDeviation: 0,
      fairnessScore: 100,
      totalRides: 0,
    };
  }

  const counts = active.map((d) => d.completedRidesToday);
  const totalRides = counts.reduce((sum, v) => sum + v, 0);
  const averageRides = totalRides / active.length;
  const minRides = Math.min(...counts);
  const maxRides = Math.max(...counts);
  const spread = maxRides - minRides;
  const variance =
    counts.reduce((sum, v) => sum + Math.pow(v - averageRides, 2), 0) / active.length;
  const stdDeviation = Math.sqrt(variance);
  // Fairness score: 100 when variance is 0, decreases smoothly with coefficient of variation
  const cv = averageRides > 0 ? stdDeviation / averageRides : 0;
  const fairnessScore = Math.max(0, Math.min(100, Math.round((1 - cv * 0.75) * 100)));

  return {
    averageRides: Math.round(averageRides * 10) / 10,
    minRides,
    maxRides,
    spread,
    stdDeviation: Math.round(stdDeviation * 100) / 100,
    fairnessScore,
    totalRides,
  };
}

/**
 * Runs all 9 core fairness & queue verification scenarios on fresh cloned data.
 */
export function runQueueScenarioSuite(
  baseStand: ThreeWheelerStand,
  baseDrivers: Driver[]
): ScenarioResult[] {
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
  const reset = () => {
    const stand: ThreeWheelerStand = {
      ...clone(baseStand),
      currentCursorQueueNo: 1,
      recoveryPriorityEnabled: true,
    };
    const drivers: Driver[] = clone(baseDrivers)
      .slice(0, 15)
      .sort((a: Driver, b: Driver) => a.queueNumber - b.queueNumber)
      .map((d: Driver, i: number) => ({
        ...d,
        queueNumber: i + 1,
        status: 'available' as const,
        completedRidesToday: 0,
        missedTurnsCount: 0,
        pendingRecoveryCount: 0,
        consecutiveRides: 0,
      }));
    return { stand, drivers };
  };

  const results: ScenarioResult[] = [];

  // 1. All drivers available
  {
    const { stand, drivers } = reset();
    const r1 = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-all-1',
      pickupLocation: 'Fort Station',
      destination: 'Galle Face',
      passengerCount: 2,
      estimatedFareLkr: 450,
      createdByUid: 'sim',
    });
    const r2 = allocateRideToQueue(r1.stand, r1.drivers, r1.missedTurns, r1.rides, {
      idempotencyKey: 'sim-all-2',
      pickupLocation: 'Pettah',
      destination: 'Kollupitiya',
      passengerCount: 1,
      estimatedFareLkr: 520,
      createdByUid: 'sim',
    });
    const actual = `#${formatQueueNo(r1.assignedDriver?.queueNumber ?? 0)} → #${formatQueueNo(r2.assignedDriver?.queueNumber ?? 0)}`;
    results.push({
      id: 'all-available',
      title: '1. All drivers available (round-robin order)',
      passed: r1.assignedDriver?.queueNumber === 1 && r2.assignedDriver?.queueNumber === 2,
      expected: '#01 → #02',
      actual,
      detail: 'Allocates strictly in permanent queue number order.',
    });
  }

  // 2. First driver absent
  {
    const { stand, drivers } = reset();
    drivers[0].status = 'temporarily_absent';
    const r = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-abs-1',
      pickupLocation: 'Fort',
      destination: 'Bambalapitiya',
      passengerCount: 1,
      estimatedFareLkr: 600,
      createdByUid: 'sim',
    });
    results.push({
      id: 'first-absent',
      title: '2. First driver temporarily absent',
      passed:
        r.assignedDriver?.queueNumber === 2 &&
        r.createdMissedTurns.length === 1 &&
        r.createdMissedTurns[0].driverId === drivers[0].id,
      expected: '#02 assigned, #01 missed turn saved',
      actual: `#${formatQueueNo(r.assignedDriver?.queueNumber ?? 0)} assigned, ${r.createdMissedTurns.length} missed turn saved`,
      detail: 'Skips absent driver #01 without removing them and records missed turn.',
    });
  }

  // 3. Multiple drivers absent
  {
    const { stand, drivers } = reset();
    drivers[0].status = 'temporarily_absent';
    drivers[1].status = 'temporarily_absent';
    const r = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-multi-abs',
      pickupLocation: 'Fort',
      destination: 'Wellawatte',
      passengerCount: 2,
      estimatedFareLkr: 850,
      createdByUid: 'sim',
    });
    results.push({
      id: 'multiple-absent',
      title: '3. Multiple drivers absent (#01 & #02)',
      passed: r.assignedDriver?.queueNumber === 3 && r.createdMissedTurns.length === 2,
      expected: '#03 assigned, 2 missed turns saved',
      actual: `#${formatQueueNo(r.assignedDriver?.queueNumber ?? 0)} assigned, ${r.createdMissedTurns.length} missed turns saved`,
      detail: 'Saves missed opportunities for every absent driver simultaneously.',
    });
  }

  // 4. Driver returns after absence (Turn Recovery)
  {
    const { stand, drivers } = reset();
    drivers[0].status = 'temporarily_absent';
    const r1 = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-ret-1',
      pickupLocation: 'Fort',
      destination: 'Slave Island',
      passengerCount: 1,
      estimatedFareLkr: 350,
      createdByUid: 'sim',
    });
    const back = changeDriverStatus(r1.stand, r1.drivers, r1.missedTurns, drivers[0].id, 'available');
    const r2 = allocateRideToQueue(r1.stand, back.drivers, back.missedTurns, r1.rides, {
      idempotencyKey: 'sim-ret-2',
      pickupLocation: 'Fort',
      destination: 'Town Hall',
      passengerCount: 1,
      estimatedFareLkr: 480,
      createdByUid: 'sim',
    });
    results.push({
      id: 'driver-return',
      title: '4. Driver returns after absence (Turn Recovery)',
      passed:
        back.restoredCount === 1 &&
        r2.assignedDriver?.queueNumber === 1 &&
        r2.allocatedRide?.allocationType === 'turn_recovery',
      expected: '#01 restored with turn_recovery priority',
      actual: `#${formatQueueNo(r2.assignedDriver?.queueNumber ?? 0)} (${r2.allocatedRide?.allocationType})`,
      detail: 'Returning driver receives priority replacement ride without shifting normal cursor.',
    });
  }

  // 5. One driver covers another's ride
  {
    const { stand, drivers } = reset();
    drivers[0].status = 'temporarily_absent';
    const r = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-cover-1',
      pickupLocation: 'Fort',
      destination: 'Maradana',
      passengerCount: 1,
      estimatedFareLkr: 380,
      createdByUid: 'sim',
    });
    const match =
      r.allocatedRide?.originalDriverId === drivers[0].id &&
      r.allocatedRide?.actualDriverId === drivers[1].id;
    results.push({
      id: 'driver-cover',
      title: '5. Driver #02 covers Driver #01 ride',
      passed: match,
      expected: 'original=#01, actual=#02',
      actual: `original=#${formatQueueNo(drivers.find((d) => d.id === r.allocatedRide?.originalDriverId)?.queueNumber ?? 0)}, actual=#${formatQueueNo(drivers.find((d) => d.id === r.allocatedRide?.actualDriverId)?.queueNumber ?? 0)}`,
      detail: 'Permanent record distinguishes original vs actual driver.',
    });
  }

  // 6. Ride exchange preserves missed opportunity
  {
    const { stand, drivers } = reset();
    const r1 = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-ex-1',
      pickupLocation: 'Fort',
      destination: 'Union Place',
      passengerCount: 1,
      estimatedFareLkr: 400,
      createdByUid: 'sim',
    });
    const exchange: RideExchange = {
      id: 'ex-sim-1',
      standId: stand.id,
      rideId: r1.allocatedRide!.id,
      fromDriverId: drivers[0].id,
      toDriverId: drivers[1].id,
      reason: 'Tyre check',
      status: 'pending_approval',
      requestedByUid: 'sim',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const exOut = approveRideExchangeInQueue(
      r1.stand,
      r1.drivers,
      r1.missedTurns,
      r1.rides,
      [exchange],
      exchange.id
    );
    const exchangedRide = exOut.rides.find((r) => r.id === r1.allocatedRide!.id);
    results.push({
      id: 'ride-exchange',
      title: '6. Digital ride exchange & compensation',
      passed:
        exOut.ok &&
        exchangedRide?.actualDriverId === drivers[1].id &&
        exOut.missedTurns.some((t) => t.driverId === drivers[0].id && t.reason === 'exchange_given'),
      expected: '#02 executes ride, #01 receives exchange_given credit',
      actual: exOut.ok
        ? `#${formatQueueNo(drivers.find((d) => d.id === exchangedRide?.actualDriverId)?.queueNumber ?? 0)} executes, credit saved`
        : 'Failed',
      detail: 'Approved exchange records both drivers and preserves opportunity fairness.',
    });
  }

  // 7. Driver on break is skipped
  {
    const { stand, drivers } = reset();
    drivers[0].status = 'on_break';
    const r = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'sim-break-1',
      pickupLocation: 'Fort',
      destination: 'Cinnamon Gardens',
      passengerCount: 2,
      estimatedFareLkr: 550,
      createdByUid: 'sim',
    });
    results.push({
      id: 'on-break',
      title: '7. Driver goes on break',
      passed:
        r.assignedDriver?.queueNumber === 2 &&
        r.createdMissedTurns[0]?.reason === 'on_break',
      expected: '#02 assigned, reason=on_break',
      actual: `#${formatQueueNo(r.assignedDriver?.queueNumber ?? 0)} assigned, reason=${r.createdMissedTurns[0]?.reason}`,
      detail: 'Break status safely pauses turn without losing permanent queue position.',
    });
  }

  // 8. Duplicate ride allocation prevented
  {
    const { stand, drivers } = reset();
    const r1 = allocateRideToQueue(stand, drivers, [], [], {
      idempotencyKey: 'idem-lock-99',
      pickupLocation: 'Fort',
      destination: 'Dehiwala',
      passengerCount: 1,
      estimatedFareLkr: 1100,
      createdByUid: 'sim',
    });
    const r2 = allocateRideToQueue(r1.stand, r1.drivers, r1.missedTurns, r1.rides, {
      idempotencyKey: 'idem-lock-99',
      pickupLocation: 'Fort',
      destination: 'Dehiwala',
      passengerCount: 1,
      estimatedFareLkr: 1100,
      createdByUid: 'sim',
    });
    results.push({
      id: 'duplicate-guard',
      title: '8. Duplicate allocation & offline replay guard',
      passed: r1.ok && !r2.ok && r2.duplicate && r2.rides.length === 1,
      expected: 'Second request blocked (duplicate=true)',
      actual: `ok=${r2.ok}, duplicate=${r2.duplicate}, totalRides=${r2.rides.length}`,
      detail: 'Idempotency key guarantees safe offline queue synchronization.',
    });
  }

  // 9. Queue prediction ETA math
  {
    const { stand, drivers } = reset();
    const estimates = calculateDriverWaitEstimates(stand, drivers, [], []);
    const first = estimates.find((e) => e.queueNumber === 1);
    const fifth = estimates.find((e) => e.queueNumber === 5);
    results.push({
      id: 'eta-prediction',
      title: '9. Queue wait-time prediction engine',
      passed:
        first?.estimatedWaitMin === 0 &&
        typeof fifth?.estimatedWaitMin === 'number' &&
        fifth.estimatedWaitMin > 0,
      expected: '#01 wait=0 min, #05 wait > 0 min',
      actual: `#01 wait=${first?.estimatedWaitMin} min, #05 wait=${fifth?.estimatedWaitMin} min`,
      detail: 'Computes live ETA per driver using ride duration and queue position.',
    });
  }

  return results;
}
