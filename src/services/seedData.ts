import type {
  AuditLog,
  Complaint,
  Driver,
  MissedTurn,
  NotificationItem,
  RideAllocation,
  RideExchange,
  StandSnapshot,
  ThreeWheelerStand,
} from '../types';

export const HERO_STAND_IMAGE = '/src/assets/images/classic_three_wheel_hero_1798555110028.jpg';
export const KANDY_STAND_IMAGE = '/src/assets/images/stand_kandy_banner_1797783848113.jpg';
export const JAFFNA_STAND_IMAGE = '/src/assets/images/stand_jaffna_banner_1797783849210.jpg';

const nowIso = () => new Date().toISOString();
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

function createColomboStand(): StandSnapshot {
  const standId = 'stand-colombo-fort';
  const createdAt = minsAgo(600);
  const stand: ThreeWheelerStand = {
    id: standId,
    name: 'Colombo Fort Station Stand',
    city: 'Colombo',
    district: 'Western',
    capacity: 20,
    avgRideDurationMin: 16,
    baseFareLkr: 350,
    currentCursorQueueNo: 2,
    totalCompletedRides: 428,
    fairnessWindowRides: 15,
    recoveryPriorityEnabled: true,
    bannerImage: HERO_STAND_IMAGE,
    active: true,
    createdAt,
    updatedAt: minsAgo(4),
  };

  const roster: Array<[string, string, string, Driver['status'], number, number, number, number]> = [
    ['Nimal Perera', 'WP-ABQ-4102', 'Amber Yellow', 'temporarily_absent', 5, 34, 142, 412],
    ['Senthil Kumar', 'WP-ACA-7715', 'Forest Green', 'available', 6, 36, 148, 398],
    ['Mohamed Rizan', 'WP-ABZ-2048', 'Amber Yellow', 'available', 5, 33, 139, 365],
    ['Kasun Jayasinghe', 'WP-ADK-5531', 'Classic Red', 'on_ride', 6, 35, 144, 421],
    ['Tharindu Silva', 'WP-AAW-8912', 'Forest Green', 'available', 5, 32, 135, 310],
    ['Aravinthan Selvam', 'WP-ABK-3320', 'Amber Yellow', 'available', 5, 34, 140, 384],
    ['Dinesh Fernando', 'WP-ACL-6640', 'Royal Blue', 'on_break', 4, 29, 128, 290],
    ['Roshan Bandara', 'WP-ABT-1189', 'Forest Green', 'available', 5, 35, 143, 405],
    ['Pradeep Kumara', 'WP-ADP-9204', 'Amber Yellow', 'available', 5, 33, 137, 352],
    ['Fathim Nawaz', 'WP-ACC-4810', 'Classic Red', 'available', 6, 36, 147, 439],
    ['Suresh Rajapaksa', 'WP-ABM-7032', 'Amber Yellow', 'available', 5, 31, 131, 318],
    ['Chaminda Wijeratne', 'WP-ADE-1567', 'Forest Green', 'offline', 4, 27, 121, 274],
    ['Vigneshwaran Bala', 'WP-ACW-8423', 'Amber Yellow', 'available', 5, 34, 141, 360],
    ['Asela Gunasekara', 'WP-ABN-6129', 'Classic Red', 'available', 5, 32, 134, 328],
    ['Nuwan Bandara', 'WP-ACR-3745', 'Forest Green', 'available', 5, 33, 136, 344],
  ];

  const drivers: Driver[] = roster.map(([fullName, plate, color, status, today, week, month, total], idx) => {
    const q = idx + 1;
    return {
      id: `col-drv-${String(q).padStart(2, '0')}`,
      standId,
      queueNumber: q,
      fullName,
      vehiclePlate: plate,
      vehicleColor: color,
      status,
      completedRidesToday: today,
      completedRidesWeek: week,
      completedRidesMonth: month,
      completedRidesTotal: total,
      missedTurnsCount: q === 1 ? 2 : q === 7 || q === 12 ? 1 : 0,
      pendingRecoveryCount: q === 1 ? 1 : 0,
      exchangeGivenCount: q === 3 ? 1 : 0,
      exchangeTakenCount: q === 5 ? 1 : 0,
      consecutiveRides: q === 4 ? 1 : 0,
      qrToken: `TUK-COL-${String(q).padStart(2, '0')}-${plate.replace(/[^A-Z0-9]/g, '')}`,
      active: true,
      createdAt,
      updatedAt: minsAgo(10 + idx),
    };
  });

  const missedTurns: MissedTurn[] = [
    {
      id: 'col-mt-01',
      standId,
      driverId: 'col-drv-01',
      coveredByDriverId: 'col-drv-02',
      rideId: 'col-ride-101',
      reason: 'temporarily_absent',
      status: 'pending',
      createdAt: minsAgo(28),
      updatedAt: minsAgo(28),
    },
  ];

  const rides: RideAllocation[] = [
    {
      id: 'col-ride-104',
      standId,
      idempotencyKey: 'seed-col-104',
      pickupLocation: 'Fort Railway Station',
      destination: 'Galle Face Hotel',
      passengerCount: 2,
      estimatedFareLkr: 550,
      estimatedDurationMin: 14,
      originalDriverId: 'col-drv-04',
      actualDriverId: 'col-drv-04',
      allocationType: 'normal_queue',
      status: 'in_progress',
      createdByUid: 'demo-operator',
      createdAt: minsAgo(9),
      updatedAt: minsAgo(9),
    },
    {
      id: 'col-ride-103',
      standId,
      idempotencyKey: 'seed-col-103',
      pickupLocation: 'World Trade Center',
      destination: 'Kollupitiya Junction',
      passengerCount: 1,
      estimatedFareLkr: 620,
      estimatedDurationMin: 17,
      originalDriverId: 'col-drv-03',
      actualDriverId: 'col-drv-05',
      allocationType: 'ride_exchange',
      status: 'completed',
      createdByUid: 'demo-operator',
      createdAt: minsAgo(48),
      updatedAt: minsAgo(31),
    },
    {
      id: 'col-ride-102',
      standId,
      idempotencyKey: 'seed-col-102',
      pickupLocation: 'Pettah Market Gate',
      destination: 'Town Hall Park',
      passengerCount: 3,
      estimatedFareLkr: 480,
      estimatedDurationMin: 15,
      originalDriverId: 'col-drv-03',
      actualDriverId: 'col-drv-03',
      allocationType: 'normal_queue',
      status: 'completed',
      createdByUid: 'demo-operator',
      createdAt: minsAgo(75),
      updatedAt: minsAgo(60),
    },
    {
      id: 'col-ride-101',
      standId,
      idempotencyKey: 'seed-col-101',
      pickupLocation: 'Lotus Tower Entrance',
      destination: 'Bambalapitiya Station',
      passengerCount: 2,
      estimatedFareLkr: 790,
      estimatedDurationMin: 20,
      originalDriverId: 'col-drv-01',
      actualDriverId: 'col-drv-02',
      allocationType: 'absence_cover',
      status: 'completed',
      createdByUid: 'demo-operator',
      createdAt: minsAgo(102),
      updatedAt: minsAgo(82),
    },
  ];

  const exchanges: RideExchange[] = [
    {
      id: 'col-ex-01',
      standId,
      rideId: 'col-ride-104',
      fromDriverId: 'col-drv-04',
      toDriverId: 'col-drv-06',
      reason: 'Scheduled brake inspection near Panchikawatta.',
      status: 'pending_approval',
      requestedByUid: 'demo-driver',
      createdAt: minsAgo(6),
      updatedAt: minsAgo(4),
    },
    {
      id: 'col-ex-02',
      standId,
      rideId: 'col-ride-103',
      fromDriverId: 'col-drv-03',
      toDriverId: 'col-drv-05',
      reason: 'Short lunch break — agreed verbally at bay.',
      status: 'approved',
      requestedByUid: 'demo-driver',
      createdAt: minsAgo(52),
      updatedAt: minsAgo(49),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'col-notif-01',
      standId,
      type: 'turn_skipped',
      title: 'Turn #01 skipped & saved',
      message: 'Nimal Perera was temporarily absent. Senthil Kumar (#02) covered Lotus Tower → Bambalapitiya. Opportunity preserved.',
      read: false,
      createdAt: minsAgo(28),
      updatedAt: minsAgo(28),
    },
    {
      id: 'col-notif-02',
      standId,
      type: 'exchange_requested',
      title: 'Exchange awaiting approval (#04 → #06)',
      message: 'Kasun Jayasinghe requested transferring ride to Aravinthan Selvam.',
      read: false,
      createdAt: minsAgo(6),
      updatedAt: minsAgo(6),
    },
    {
      id: 'col-notif-03',
      standId,
      type: 'turn_approaching',
      title: 'Driver #02 is next eligible',
      message: 'Senthil Kumar is at the front of the rotation queue.',
      read: true,
      createdAt: minsAgo(15),
      updatedAt: minsAgo(15),
    },
  ];

  const complaints: Complaint[] = [
    {
      id: 'col-cmp-01',
      standId,
      driverId: 'col-drv-07',
      submittedByUid: 'demo-driver',
      category: 'incorrect_queue',
      subject: 'Break status ended 5 minutes before dispatch',
      description: 'Marked myself available before the previous ride was assigned, please review queue log.',
      status: 'open',
      createdAt: minsAgo(45),
      updatedAt: minsAgo(45),
    },
    {
      id: 'col-cmp-02',
      standId,
      driverId: 'col-drv-03',
      submittedByUid: 'demo-driver',
      category: 'unfair_allocation',
      subject: 'Confirming exchange credit for #03',
      description: 'Transferred ride #103 to Tharindu (#05). Confirming my missed opportunity credit is logged.',
      status: 'resolved',
      resolutionNote: 'Verified ride exchange record col-ex-02. Credit logged accurately.',
      createdAt: minsAgo(120),
      updatedAt: minsAgo(90),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'col-log-01',
      standId,
      actorUid: 'demo-operator',
      action: 'RIDE_ALLOCATED',
      detail: 'Assigned Fort Railway Station → Galle Face Hotel to #04 Kasun Jayasinghe (normal queue).',
      createdAt: minsAgo(9),
    },
    {
      id: 'col-log-02',
      standId,
      actorUid: 'demo-operator',
      action: 'ABSENCE_COVER',
      detail: 'Skipped #01 Nimal Perera (absent). Assigned #02 Senthil Kumar and logged missed turn.',
      createdAt: minsAgo(28),
    },
    {
      id: 'col-log-03',
      standId,
      actorUid: 'demo-admin',
      action: 'EXCHANGE_APPROVED',
      detail: 'Approved transfer of #103 from #03 Mohamed Rizan to #05 Tharindu Silva.',
      createdAt: minsAgo(49),
    },
  ];

  return { stand, drivers, missedTurns, rides, exchanges, notifications, complaints, auditLogs };
}

function createKandyStand(): StandSnapshot {
  const standId = 'stand-kandy-clock';
  const createdAt = minsAgo(540);
  const stand: ThreeWheelerStand = {
    id: standId,
    name: 'Kandy Clock Tower Stand',
    city: 'Kandy',
    district: 'Central',
    capacity: 15,
    avgRideDurationMin: 18,
    baseFareLkr: 320,
    currentCursorQueueNo: 1,
    totalCompletedRides: 264,
    fairnessWindowRides: 10,
    recoveryPriorityEnabled: true,
    bannerImage: KANDY_STAND_IMAGE,
    active: true,
    createdAt,
    updatedAt: minsAgo(12),
  };

  const names = [
    ['Ruwan Bandara', 'CP-KY-8814', 'Amber Yellow'],
    ['Saman Kumara', 'CP-AAK-4190', 'Forest Green'],
    ['Mufees Ahamed', 'CP-KY-3209', 'Classic Red'],
    ['Ganeshan Pillai', 'CP-ABG-5571', 'Amber Yellow'],
    ['Indika Herath', 'CP-KY-7742', 'Royal Blue'],
    ['Chathura Rathnayake', 'CP-AAZ-2910', 'Forest Green'],
    ['Lakshman Disanayake', 'CP-KY-6618', 'Amber Yellow'],
    ['Prashanth Nair', 'CP-ABB-1044', 'Classic Red'],
  ];

  const drivers: Driver[] = names.map(([fullName, plate, color], idx) => ({
    id: `kdy-drv-${String(idx + 1).padStart(2, '0')}`,
    standId,
    queueNumber: idx + 1,
    fullName,
    vehiclePlate: plate,
    vehicleColor: color,
    status: idx === 2 ? 'on_ride' : idx === 5 ? 'on_break' : 'available',
    completedRidesToday: 4 + (idx % 2),
    completedRidesWeek: 24 + idx,
    completedRidesMonth: 96 + idx * 3,
    completedRidesTotal: 220 + idx * 14,
    missedTurnsCount: idx === 5 ? 1 : 0,
    pendingRecoveryCount: 0,
    exchangeGivenCount: 0,
    exchangeTakenCount: 0,
    consecutiveRides: 0,
    qrToken: `TUK-KDY-${String(idx + 1).padStart(2, '0')}-${plate.replace(/[^A-Z0-9]/g, '')}`,
    active: true,
    createdAt,
    updatedAt: minsAgo(20),
  }));

  return {
    stand,
    drivers,
    missedTurns: [],
    rides: [
      {
        id: 'kdy-ride-01',
        standId,
        idempotencyKey: 'seed-kdy-01',
        pickupLocation: 'Clock Tower Gate',
        destination: 'Temple of the Tooth',
        passengerCount: 2,
        estimatedFareLkr: 420,
        estimatedDurationMin: 12,
        originalDriverId: 'kdy-drv-03',
        actualDriverId: 'kdy-drv-03',
        allocationType: 'normal_queue',
        status: 'in_progress',
        createdByUid: 'demo-operator',
        createdAt: minsAgo(6),
        updatedAt: minsAgo(6),
      },
    ],
    exchanges: [],
    notifications: [
      {
        id: 'kdy-notif-01',
        standId,
        type: 'turn_approaching',
        title: 'Driver #01 is next up',
        message: 'Ruwan Bandara is ready at Kandy Clock Tower Stand.',
        read: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
    ],
    complaints: [],
    auditLogs: [],
  };
}

function createJaffnaStand(): StandSnapshot {
  const standId = 'stand-jaffna-central';
  const createdAt = minsAgo(480);
  const stand: ThreeWheelerStand = {
    id: standId,
    name: 'Jaffna Central Station Stand',
    city: 'Jaffna',
    district: 'Northern',
    capacity: 14,
    avgRideDurationMin: 14,
    baseFareLkr: 300,
    currentCursorQueueNo: 1,
    totalCompletedRides: 192,
    fairnessWindowRides: 10,
    recoveryPriorityEnabled: true,
    bannerImage: JAFFNA_STAND_IMAGE,
    active: true,
    createdAt,
    updatedAt: minsAgo(15),
  };

  const names = [
    ['Karthikeyan Nadarajah', 'NP-JF-2290', 'Amber Yellow'],
    ['Sivarajah Velupillai', 'NP-AAQ-6721', 'Classic Red'],
    ['Mathushan Sivakumar', 'NP-JF-4418', 'Amber Yellow'],
    ['Tharshan Logendran', 'NP-AAB-9150', 'Forest Green'],
    ['Mohamed Fawzan', 'NP-JF-3302', 'Amber Yellow'],
    ['Kirushanth Mahendran', 'NP-AAC-5811', 'Classic Red'],
  ];

  const drivers: Driver[] = names.map(([fullName, plate, color], idx) => ({
    id: `jaf-drv-${String(idx + 1).padStart(2, '0')}`,
    standId,
    queueNumber: idx + 1,
    fullName,
    vehiclePlate: plate,
    vehicleColor: color,
    status: idx === 1 ? 'temporarily_absent' : 'available',
    completedRidesToday: 5 - (idx % 2),
    completedRidesWeek: 28 + idx,
    completedRidesMonth: 112 + idx * 2,
    completedRidesTotal: 185 + idx * 18,
    missedTurnsCount: idx === 1 ? 1 : 0,
    pendingRecoveryCount: idx === 1 ? 1 : 0,
    exchangeGivenCount: 0,
    exchangeTakenCount: 0,
    consecutiveRides: 0,
    qrToken: `TUK-JAF-${String(idx + 1).padStart(2, '0')}-${plate.replace(/[^A-Z0-9]/g, '')}`,
    active: true,
    createdAt,
    updatedAt: minsAgo(14),
  }));

  return {
    stand,
    drivers,
    missedTurns: [
      {
        id: 'jaf-mt-01',
        standId,
        driverId: 'jaf-drv-02',
        coveredByDriverId: 'jaf-drv-03',
        rideId: 'jaf-ride-01',
        reason: 'temporarily_absent',
        status: 'pending',
        createdAt: minsAgo(22),
        updatedAt: minsAgo(22),
      },
    ],
    rides: [
      {
        id: 'jaf-ride-01',
        standId,
        idempotencyKey: 'seed-jaf-01',
        pickupLocation: 'Jaffna Central Station',
        destination: 'Nallur Kandaswamy Kovil',
        passengerCount: 2,
        estimatedFareLkr: 400,
        estimatedDurationMin: 12,
        originalDriverId: 'jaf-drv-02',
        actualDriverId: 'jaf-drv-03',
        allocationType: 'absence_cover',
        status: 'completed',
        createdByUid: 'demo-operator',
        createdAt: minsAgo(36),
        updatedAt: minsAgo(24),
      },
    ],
    exchanges: [],
    notifications: [
      {
        id: 'jaf-notif-01',
        standId,
        type: 'turn_skipped',
        title: 'Turn #02 skipped & saved',
        message: 'Sivarajah Velupillai missed turn for Nallur Kovil trip. Opportunity preserved.',
        read: false,
        createdAt: minsAgo(22),
        updatedAt: minsAgo(22),
      },
    ],
    complaints: [],
    auditLogs: [],
  };
}

export function createInitialSeedData(): StandSnapshot[] {
  return [createColomboStand(), createKandyStand(), createJaffnaStand()];
}
