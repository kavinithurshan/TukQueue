import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import {
  calculateDriverWaitEstimates,
  calculateFairnessMetrics,
  runQueueScenarioSuite,
} from './src/utils/queueAlgorithm';
import type { Driver, MissedTurn, RideAllocation, ThreeWheelerStand } from './src/types';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'TukQueue API', timestamp: new Date().toISOString() });
});

const standSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(120),
  city: z.string().min(1).max(80),
  district: z.string().max(80).default('Western'),
  capacity: z.number().min(1).max(500),
  avgRideDurationMin: z.number().min(1).max(180),
  baseFareLkr: z.number().min(0).max(10000).default(350),
  currentCursorQueueNo: z.number().min(1),
  totalCompletedRides: z.number().min(0),
  fairnessWindowRides: z.number().min(1).max(50).default(15),
  recoveryPriorityEnabled: z.boolean().default(true),
  active: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const driverSchema = z.object({
  id: z.string().min(1).max(128),
  standId: z.string().min(1).max(128),
  queueNumber: z.number().min(1).max(999),
  fullName: z.string().min(1).max(120),
  vehiclePlate: z.string().min(1).max(24),
  vehicleColor: z.string().max(40).default('Amber Yellow'),
  status: z.enum(['available', 'temporarily_absent', 'on_ride', 'on_break', 'offline']),
  completedRidesTotal: z.number().min(0),
  completedRidesToday: z.number().min(0),
  completedRidesWeek: z.number().min(0).default(0),
  completedRidesMonth: z.number().min(0).default(0),
  missedTurnsCount: z.number().min(0).default(0),
  pendingRecoveryCount: z.number().min(0).default(0),
  exchangeGivenCount: z.number().min(0).default(0),
  exchangeTakenCount: z.number().min(0).default(0),
  consecutiveRides: z.number().min(0).default(0),
  qrToken: z.string().min(4).max(128),
  active: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const simulateRequestSchema = z.object({
  stand: standSchema,
  drivers: z.array(driverSchema).min(3).max(100),
});

// Server-side queue algorithm verification endpoint
app.post('/api/queue/simulate', (req, res) => {
  const parsed = simulateRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid queue simulation payload', details: parsed.error.flatten() });
    return;
  }
  const results = runQueueScenarioSuite(
    parsed.data.stand as ThreeWheelerStand,
    parsed.data.drivers as Driver[]
  );
  res.json({
    passedAll: results.every((r) => r.passed),
    total: results.length,
    passed: results.filter((r) => r.passed).length,
    results,
  });
});

const predictRequestSchema = z.object({
  stand: standSchema,
  drivers: z.array(driverSchema).max(200),
  missedTurns: z.array(z.any()).max(500).default([]),
  rides: z.array(z.any()).max(500).default([]),
});

// Server-side queue prediction & fairness metrics endpoint
app.post('/api/queue/predict', (req, res) => {
  const parsed = predictRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prediction payload' });
    return;
  }
  const estimates = calculateDriverWaitEstimates(
    parsed.data.stand as ThreeWheelerStand,
    parsed.data.drivers as Driver[],
    parsed.data.missedTurns as MissedTurn[],
    parsed.data.rides as RideAllocation[]
  );
  const fairness = calculateFairnessMetrics(parsed.data.drivers as Driver[]);
  res.json({ estimates, fairness });
});

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  // Prevent CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Sanitized CSV report export endpoint
app.post('/api/reports/csv', (req, res) => {
  const schema = z.object({
    standName: z.string().min(1).max(120),
    drivers: z.array(driverSchema).max(200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report payload' });
    return;
  }

  const header = [
    'Queue No',
    'Driver Name',
    'Vehicle Plate',
    'Status',
    'Rides Today',
    'Rides This Week',
    'Rides This Month',
    'Total Rides',
    'Missed Turns',
    'Pending Recovery',
    'Exchanges Given',
    'Exchanges Taken',
  ];

  const rows = parsed.data.drivers
    .sort((a, b) => a.queueNumber - b.queueNumber)
    .map((d) =>
      [
        String(d.queueNumber).padStart(2, '0'),
        d.fullName,
        d.vehiclePlate,
        d.status,
        d.completedRidesToday,
        d.completedRidesWeek,
        d.completedRidesMonth,
        d.completedRidesTotal,
        d.missedTurnsCount,
        d.pendingRecoveryCount,
        d.exchangeGivenCount,
        d.exchangeTakenCount,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

  const csv = [header.map(escapeCsvCell).join(','), ...rows].join('\n');
  const fileSlug = parsed.data.standName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="tukqueue-${fileSlug}.csv"`);
  res.send(csv);
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`TukQueue server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TukQueue server:', err);
  process.exit(1);
});
