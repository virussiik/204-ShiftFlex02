import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { getDb } from './db/connection.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.js';
import jobsRoutes from './routes/jobs.js';
import applicationsRoutes from './routes/applications.js';
import workerRoutes from './routes/worker.js';
import employerRoutes from './routes/employer.js';
import socialRoutes from './routes/social.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.nodeEnv === 'production' ? env.corsOrigin : true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'shiftflex-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api', applicationsRoutes);
  app.use('/api', workerRoutes);
  app.use('/api', employerRoutes);
  app.use('/api', socialRoutes);
  app.use('/api', adminRoutes);

  // Serve built frontend in production or when dist exists
  const distDir = path.join(env.rootDir, 'frontend', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const db = getDb();
  runMigrations(db);
  seedDatabase(db);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[ShiftFlex API] Running on http://localhost:${env.port}`);
  });
}
