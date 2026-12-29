export type UserRole = 'admin' | 'operator' | 'driver';
export type Language = 'en' | 'si' | 'ta';
export type ThemeMode = 'light' | 'dark';

export type DriverStatus =
  | 'available'
  | 'temporarily_absent'
  | 'on_ride'
  | 'on_break'
  | 'offline';

export type AllocationType =
  | 'normal_queue'
  | 'turn_recovery'
  | 'absence_cover'
  | 'ride_exchange'
  | 'manual_override';

export type RideStatus =
  | 'requested'
  | 'allocated'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type MissedTurnReason =
  | 'temporarily_absent'
  | 'on_break'
  | 'offline'
  | 'exchange_given';

export type MissedTurnStatus =
  | 'pending'
  | 'restored'
  | 'fulfilled'
  | 'waived';

export type ExchangeStatus =
  | 'pending_peer'
  | 'pending_approval'
  | 'approved'
  | 'rejected';

export type NotificationType =
  | 'turn_approaching'
  | 'ride_allocated'
  | 'turn_skipped'
  | 'opportunity_restored'
  | 'exchange_requested'
  | 'exchange_approved'
  | 'queue_changed';

export type ComplaintCategory =
  | 'unfair_allocation'
  | 'unauthorized_transfer'
  | 'incorrect_queue'
  | 'driver_dispute';

export type ComplaintStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export type LocationSource = 'gps' | 'pin' | 'place' | 'stand';

export interface GeoPoint {
  lat: number;
  lng: number;
  label?: string;
  address?: string;
  placeId?: string;
  source?: LocationSource;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  standId: string;
  driverId?: string;
  language: Language;
  theme?: ThemeMode;
  createdAt: string;
  updatedAt: string;
}

export interface ThreeWheelerStand {
  id: string;
  name: string;
  city: string;
  district: string;
  capacity: number;
  avgRideDurationMin: number;
  baseFareLkr: number;
  currentCursorQueueNo: number;
  totalCompletedRides: number;
  fairnessWindowRides: number;
  recoveryPriorityEnabled: boolean;
  bannerImage?: string;
  location?: GeoPoint;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Driver {
  id: string;
  standId: string;
  ownerUid?: string;
  queueNumber: number;
  fullName: string;
  vehiclePlate: string;
  vehicleColor: string;
  status: DriverStatus;
  completedRidesTotal: number;
  completedRidesToday: number;
  completedRidesWeek: number;
  completedRidesMonth: number;
  missedTurnsCount: number;
  pendingRecoveryCount: number;
  exchangeGivenCount: number;
  exchangeTakenCount: number;
  consecutiveRides: number;
  qrToken: string;
  location?: GeoPoint;
  locationSharingEnabled?: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MissedTurn {
  id: string;
  standId: string;
  driverId: string;
  coveredByDriverId: string;
  rideId: string;
  reason: MissedTurnReason;
  status: MissedTurnStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RideAllocation {
  id: string;
  standId: string;
  idempotencyKey: string;
  pickupLocation: string;
  pickupCoords?: GeoPoint;
  destination: string;
  destinationCoords?: GeoPoint;
  passengerCount: number;
  estimatedFareLkr: number;
  estimatedDurationMin: number;
  originalDriverId: string;
  actualDriverId: string;
  allocationType: AllocationType;
  status: RideStatus;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface RideExchange {
  id: string;
  standId: string;
  rideId: string;
  fromDriverId: string;
  toDriverId: string;
  reason: string;
  status: ExchangeStatus;
  requestedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  standId: string;
  targetUserUid?: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Complaint {
  id: string;
  standId: string;
  driverId: string;
  submittedByUid: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  status: ComplaintStatus;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  standId: string;
  actorUid: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface OfflineAction {
  id: string;
  idempotencyKey: string;
  standId: string;
  type: 'ALLOCATE_RIDE' | 'COMPLETE_RIDE' | 'CHANGE_STATUS' | 'SUBMIT_COMPLAINT';
  summary: string;
  payload: Record<string, unknown>;
  createdAt: string;
  status: 'queued' | 'synced' | 'conflict';
}

export interface StandSnapshot {
  stand: ThreeWheelerStand;
  drivers: Driver[];
  missedTurns: MissedTurn[];
  rides: RideAllocation[];
  exchanges: RideExchange[];
  notifications: NotificationItem[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
}

export interface NextEligibleResult {
  driver: Driver | null;
  allocationType: AllocationType;
  fulfilledMissedTurn: MissedTurn | null;
  skippedDrivers: Array<{ driver: Driver; reason: MissedTurnReason }>;
  nextCursorQueueNo: number;
  explanation: string;
}

export interface DriverWaitEstimate {
  driverId: string;
  queueNumber: number;
  position: number;
  estimatedWaitMin: number;
  hasRecoveryPriority: boolean;
  pendingRecoveries: number;
}

export interface FairnessMetrics {
  averageRides: number;
  minRides: number;
  maxRides: number;
  spread: number;
  stdDeviation: number;
  fairnessScore: number;
  totalRides: number;
}

export interface ScenarioResult {
  id: string;
  title: string;
  passed: boolean;
  detail: string;
  expected: string;
  actual: string;
}

export type AppSection =
  | 'overview'
  | 'locations'
  | 'queue'
  | 'operator'
  | 'driver'
  | 'exchanges'
  | 'analytics'
  | 'complaints'
  | 'stands';
