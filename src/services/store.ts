import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { createInitialSeedData } from './seedData';
import type { OfflineAction, StandSnapshot, UserProfile, UserRole } from '../types';

const STORAGE_KEY = 'tukqueue_state_v1';
const OFFLINE_KEY = 'tukqueue_offline_queue_v1';

export interface PersistedState {
  stands: StandSnapshot[];
  activeStandId: string;
}

export function loadLocalState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.stands) && parsed.stands.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const seed = createInitialSeedData();
  const initial: PersistedState = {
    stands: seed,
    activeStandId: seed[0].stand.id,
  };
  saveLocalState(initial);
  return initial;
}

export function saveLocalState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadOfflineActions(): OfflineAction[] {
  try {
    const raw = localStorage.getItem(OFFLINE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveOfflineActions(actions: OfflineAction[]): void {
  try {
    localStorage.setItem(OFFLINE_KEY, JSON.stringify(actions));
  } catch {
    // ignore
  }
}

/**
 * Ensures the authenticated user has a profile document in Firestore.
 * Preserves immutable createdAt when updating an existing profile so
 * Firestore security rules (incoming().createdAt == existing().createdAt) pass.
 */
export async function syncFirebaseUserProfile(
  uid: string,
  displayName: string,
  role: UserRole,
  standId: string,
  language: 'en' | 'si' | 'ta'
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const safeDisplayName = displayName.trim().slice(0, 120) || 'TukQueue User';

  let existingData: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingData = snap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingData) {
    try {
      await setDoc(userRef, {
        uid,
        displayName: safeDisplayName,
        role,
        standId,
        language,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const updatePayload: Record<string, unknown> = {};
  if (existingData.displayName !== safeDisplayName) {
    updatePayload.displayName = safeDisplayName;
  }
  if (existingData.standId !== standId) {
    updatePayload.standId = standId;
  }
  if (existingData.language !== language) {
    updatePayload.language = language;
  }
  // Only allow admin promotion when role actually differs; non-admins must not touch role.
  if (role === 'admin' && existingData.role !== 'admin') {
    updatePayload.role = 'admin';
  }

  if (Object.keys(updatePayload).length === 0) {
    return;
  }

  updatePayload.updatedAt = serverTimestamp();

  try {
    await updateDoc(userRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Attempts to push a stand snapshot summary to Firestore when authenticated as Admin.
 * Uses create-vs-update so existing stand documents keep their immutable createdAt timestamp.
 */
export async function syncStandMetaToFirestore(snapshot: StandSnapshot): Promise<void> {
  const s = snapshot.stand;
  const path = `stands/${s.id}`;
  const standRef = doc(db, 'stands', s.id);
  const fields = {
    id: s.id,
    name: s.name.slice(0, 120),
    city: s.city.slice(0, 80),
    district: (s.district || 'Western').slice(0, 80),
    capacity: s.capacity,
    avgRideDurationMin: s.avgRideDurationMin,
    baseFareLkr: s.baseFareLkr,
    currentCursorQueueNo: s.currentCursorQueueNo,
    totalCompletedRides: s.totalCompletedRides,
    fairnessWindowRides: s.fairnessWindowRides,
    recoveryPriorityEnabled: s.recoveryPriorityEnabled,
    active: s.active,
  };

  let exists = false;
  try {
    const snap = await getDoc(standRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!exists) {
    try {
      await setDoc(standRef, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(standRef, {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserCountCheck(): Promise<number> {
  const path = 'stands';
  try {
    const q = query(collection(db, 'stands'), limit(20));
    const snap = await getDocs(q);
    return snap.size;
  } catch {
    return 0;
  }
}

export function createDemoUserProfile(role: UserRole, standId: string): UserProfile {
  const now = new Date().toISOString();
  const names: Record<UserRole, string> = {
    admin: 'Kavini Prabakaran',
    operator: 'Pradeep Jayalath',
    driver: 'Senthil Kumar (#02)',
  };
  return {
    uid: `demo-${role}`,
    displayName: names[role],
    role,
    standId,
    driverId: role === 'driver' ? 'col-drv-02' : undefined,
    language: 'en',
    createdAt: now,
    updatedAt: now,
  };
}
