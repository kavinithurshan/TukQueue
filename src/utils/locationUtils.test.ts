import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  deriveRelativeStandOffset,
  estimateFareFromDistance,
  estimateTravelMinutes,
  formatCoords,
  formatDistance,
  isGmpQuotaError,
  isValidGeoPoint,
  resolveDriverMapPosition,
} from './locationUtils';
import type { Driver } from '../types';

test('calculateDistanceKm computes accurate distance between two points', () => {
  const colombo = { lat: 6.9344, lng: 79.8428 };
  const galleFace = { lat: 6.9271, lng: 79.8453 };
  const km = calculateDistanceKm(colombo, galleFace);
  assert.ok(km > 0.7 && km < 1.0, `Expected ~0.85 km, got ${km}`);
  assert.equal(calculateDistanceKm(colombo, colombo), 0);
});

test('estimateTravelMinutes and estimateFareFromDistance return reasonable LKR and ETA values', () => {
  assert.equal(estimateTravelMinutes(0), 0);
  assert.equal(estimateTravelMinutes(4, 24), 10);
  assert.equal(estimateFareFromDistance(350, 0.8), 350);
  assert.equal(estimateFareFromDistance(350, 3), 590);
});

test('formatDistance and formatCoords format cleanly', () => {
  assert.equal(formatDistance(0.42), '420 m');
  assert.equal(formatDistance(2.34), '2.3 km');
  assert.equal(formatCoords({ lat: 6.9344123, lng: 79.8428991 }), '6.93441, 79.84290');
});

test('isValidGeoPoint validates coordinate ranges', () => {
  assert.equal(isValidGeoPoint({ lat: 6.93, lng: 79.84 }), true);
  assert.equal(isValidGeoPoint({ lat: 95, lng: 79.84 }), false);
  assert.equal(isValidGeoPoint({ lat: Number.NaN, lng: 79.84 }), false);
  assert.equal(isValidGeoPoint(undefined), false);
});

test('deriveRelativeStandOffset keeps drivers separated and near stand', () => {
  const anchor = { lat: 6.9344, lng: 79.8428 };
  const p1 = deriveRelativeStandOffset(anchor, 1, 'available');
  const p2 = deriveRelativeStandOffset(anchor, 2, 'available');
  const pOnRide = deriveRelativeStandOffset(anchor, 4, 'on_ride');
  assert.notDeepEqual(p1, p2);
  assert.ok(calculateDistanceKm(anchor, p1) < 0.25);
  assert.ok(calculateDistanceKm(anchor, pOnRide) > calculateDistanceKm(anchor, p1));
});

test('resolveDriverMapPosition prefers exact saved GPS over stand offset', () => {
  const anchor = { lat: 6.9344, lng: 79.8428 };
  const baseDriver: Driver = {
    id: 'd1',
    standId: 's1',
    queueNumber: 1,
    fullName: 'Test Driver',
    vehiclePlate: 'WP-1234',
    vehicleColor: 'Yellow',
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
    qrToken: 'qr-1',
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  const fallback = resolveDriverMapPosition(baseDriver, anchor);
  assert.equal(fallback?.isExact, false);

  const withGps = resolveDriverMapPosition(
    { ...baseDriver, location: { lat: 6.9123, lng: 79.8511, source: 'gps' } },
    anchor
  );
  assert.deepEqual(withGps, { position: { lat: 6.9123, lng: 79.8511 }, isExact: true });
});

test('isGmpQuotaError catches real quota failures without false positives', () => {
  assert.equal(isGmpQuotaError(new Error('RESOURCE_EXHAUSTED: quota exceeded')), true);
  assert.equal(isGmpQuotaError(new Error('OverQuotaMapError')), true);
  assert.equal(isGmpQuotaError(new Error('HTTP 429')), true);
  assert.equal(isGmpQuotaError(new Error('No results found')), false);
  assert.equal(isGmpQuotaError(new Error('Network offline')), false);
});
