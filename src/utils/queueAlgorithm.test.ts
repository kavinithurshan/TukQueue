import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allocateRideToQueue,
  approveRideExchangeInQueue,
  calculateDriverWaitEstimates,
  calculateFairnessMetrics,
  changeDriverStatus,
  completeRideInQueue,
  getNextEligibleDriver,
  runQueueScenarioSuite,
} from './queueAlgorithm';
import type { Driver, RideExchange, ThreeWheelerStand } from '../types';

function makeFixtures() {
  const now = '2026-12-20T08:00:00.000Z';
  const stand: ThreeWheelerStand = {
    id: 'stand-colombo',
    name: 'Colombo Fort Stand',
    city: 'Colombo',
    district: 'Western',
    capacity: 20,
    avgRideDurationMin: 15,
    baseFareLkr: 350,
    currentCursorQueueNo: 1,
    totalCompletedRides: 0,
    fairnessWindowRides: 15,
    recoveryPriorityEnabled: true,
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  const drivers: Driver[] = Array.from({ length: 15 }, (_, i) => ({
    id: `drv-${String(i + 1).padStart(2, '0')}`,
    standId: stand.id,
    queueNumber: i + 1,
    fullName: `Driver ${i + 1}`,
    vehiclePlate: `WP-ABC-${1000 + i}`,
    vehicleColor: i % 2 === 0 ? 'Amber Yellow' : 'Forest Green',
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
    qrToken: `TUK-COL-${String(i + 1).padStart(2, '0')}`,
    active: true,
    createdAt: now,
    updatedAt: now,
  }));

  return { stand, drivers };
}

test('round-robin wraps cleanly from driver 15 back to driver 01', () => {
  const { stand, drivers } = makeFixtures();
  stand.currentCursorQueueNo = 15;
  const pick = getNextEligibleDriver(stand, drivers, []);
  assert.equal(pick.driver?.queueNumber, 15);
  assert.equal(pick.nextCursorQueueNo, 1);
});

test('absence skips driver 01, assigns 02, records missed turn, and restores priority on return', () => {
  const { stand, drivers } = makeFixtures();
  drivers[0].status = 'temporarily_absent';

  const r1 = allocateRideToQueue(stand, drivers, [], [], {
    idempotencyKey: 't-abs-1',
    pickupLocation: 'Fort Station',
    destination: 'Galle Face',
    passengerCount: 2,
    estimatedFareLkr: 400,
    createdByUid: 'op-1',
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.assignedDriver?.queueNumber, 2);
  assert.equal(r1.createdMissedTurns.length, 1);
  assert.equal(r1.createdMissedTurns[0].driverId, 'drv-01');
  assert.equal(r1.allocatedRide?.originalDriverId, 'drv-01');
  assert.equal(r1.allocatedRide?.actualDriverId, 'drv-02');

  const back = changeDriverStatus(r1.stand, r1.drivers, r1.missedTurns, 'drv-01', 'available');
  assert.equal(back.restoredCount, 1);

  const r2 = allocateRideToQueue(r1.stand, back.drivers, back.missedTurns, r1.rides, {
    idempotencyKey: 't-abs-2',
    pickupLocation: 'Pettah',
    destination: 'Bambalapitiya',
    passengerCount: 1,
    estimatedFareLkr: 600,
    createdByUid: 'op-1',
  });
  assert.equal(r2.assignedDriver?.queueNumber, 1);
  assert.equal(r2.allocatedRide?.allocationType, 'turn_recovery');
  assert.equal(r2.stand.currentCursorQueueNo, 3); // normal cursor preserved
});

test('duplicate idempotencyKey is rejected safely', () => {
  const { stand, drivers } = makeFixtures();
  const r1 = allocateRideToQueue(stand, drivers, [], [], {
    idempotencyKey: 'dup-check-1',
    pickupLocation: 'Fort',
    destination: 'Town Hall',
    passengerCount: 1,
    estimatedFareLkr: 450,
    createdByUid: 'op-1',
  });
  const r2 = allocateRideToQueue(r1.stand, r1.drivers, r1.missedTurns, r1.rides, {
    idempotencyKey: 'dup-check-1',
    pickupLocation: 'Fort',
    destination: 'Town Hall',
    passengerCount: 1,
    estimatedFareLkr: 450,
    createdByUid: 'op-1',
  });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
  assert.equal(r2.duplicate, true);
  assert.equal(r2.rides.length, 1);
});

test('ride exchange approval tracks both drivers and creates compensation turn', () => {
  const { stand, drivers } = makeFixtures();
  const r1 = allocateRideToQueue(stand, drivers, [], [], {
    idempotencyKey: 'ex-flow-1',
    pickupLocation: 'Fort',
    destination: 'Kollupitiya',
    passengerCount: 2,
    estimatedFareLkr: 500,
    createdByUid: 'op-1',
  });
  const ex: RideExchange = {
    id: 'ex-1',
    standId: stand.id,
    rideId: r1.allocatedRide!.id,
    fromDriverId: 'drv-01',
    toDriverId: 'drv-03',
    reason: 'Fuel stop',
    status: 'pending_approval',
    requestedByUid: 'drv-01',
    createdAt: '2026-12-20T08:05:00.000Z',
    updatedAt: '2026-12-20T08:05:00.000Z',
  };
  const out = approveRideExchangeInQueue(
    r1.stand,
    r1.drivers,
    r1.missedTurns,
    r1.rides,
    [ex],
    'ex-1'
  );
  assert.equal(out.ok, true);
  const updatedRide = out.rides.find((r) => r.id === r1.allocatedRide!.id);
  assert.equal(updatedRide?.originalDriverId, 'drv-01');
  assert.equal(updatedRide?.actualDriverId, 'drv-03');
  assert.equal(out.missedTurns[0].reason, 'exchange_given');
  assert.equal(out.missedTurns[0].driverId, 'drv-01');
});

test('complete ride increments totals and returns driver to available', () => {
  const { stand, drivers } = makeFixtures();
  const r1 = allocateRideToQueue(stand, drivers, [], [], {
    idempotencyKey: 'cmp-1',
    pickupLocation: 'Fort',
    destination: 'Dehiwala',
    passengerCount: 1,
    estimatedFareLkr: 950,
    createdByUid: 'op-1',
  });
  const done = completeRideInQueue(r1.stand, r1.drivers, r1.rides, r1.allocatedRide!.id, 18);
  assert.equal(done.ok, true);
  assert.equal(done.drivers[0].status, 'available');
  assert.equal(done.drivers[0].completedRidesToday, 1);
  assert.equal(done.stand.totalCompletedRides, 1);
});

test('fairness metrics and ETA predictions behave accurately', () => {
  const { stand, drivers } = makeFixtures();
  drivers.forEach((d) => {
    d.completedRidesToday = 5;
  });
  const perfect = calculateFairnessMetrics(drivers);
  assert.equal(perfect.fairnessScore, 100);
  assert.equal(perfect.spread, 0);

  const etas = calculateDriverWaitEstimates(stand, drivers, [], []);
  assert.equal(etas[0].estimatedWaitMin, 0);
  assert.ok(etas[4].estimatedWaitMin > etas[1].estimatedWaitMin);
});

test('all 9 built-in verification scenarios pass', () => {
  const { stand, drivers } = makeFixtures();
  const suite = runQueueScenarioSuite(stand, drivers);
  assert.equal(suite.length, 9);
  for (const s of suite) {
    assert.equal(s.passed, true, `Scenario failed: ${s.title} (${s.actual} vs ${s.expected})`);
  }
});
