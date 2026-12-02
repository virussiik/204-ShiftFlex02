import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getPlatformSettings } from '../services/payments.js';

const router = Router();

router.use('/admin', requireAuth, requireRole('admin'));

router.get('/admin/overview', (_req, res) => {
  const db = getDb();
  const usersTotal = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
  const workersTotal = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'worker'").get().cnt;
  const employersTotal = db.prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'employer'").get().cnt;
  const jobsOpen = db.prepare("SELECT COUNT(*) AS cnt FROM jobs WHERE status = 'open'").get().cnt;
  const jobsTotal = db.prepare('SELECT COUNT(*) AS cnt FROM jobs').get().cnt;
  const appsTotal = db.prepare('SELECT COUNT(*) AS cnt FROM applications').get().cnt;
  const completedShifts = db.prepare("SELECT COUNT(*) AS cnt FROM applications WHERE status = 'completed'").get().cnt;
  const openReports = db.prepare("SELECT COUNT(*) AS cnt FROM reports WHERE status = 'open'").get().cnt;
  const revenueTotalUah =
    db.prepare("SELECT COALESCE(SUM(amount_uah), 0) AS total FROM payments WHERE status = 'test_succeeded'").get().total;

  const recentLogs = db
    .prepare(
      `SELECT l.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs l LEFT JOIN users u ON u.id = l.actor_id
       ORDER BY l.id DESC LIMIT 20`
    )
    .all();

  const recentPayments = db
    .prepare(
      `SELECT p.*, u.full_name AS user_name, u.email AS user_email
       FROM payments p JOIN users u ON u.id = p.user_id
       ORDER BY p.id DESC LIMIT 15`
    )
    .all();

  res.json({
    stats: {
      usersTotal,
      workersTotal,
      employersTotal,
      jobsOpen,
      jobsTotal,
      appsTotal,
      completedShifts,
      openReports,
      revenueTotalUah,
    },
    settings: getPlatformSettings(db),
    recentLogs,
    recentPayments,
  });
});

router.get('/admin/users', (_req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, u.email, u.role, u.full_name, u.city, u.is_verified, u.is_banned, u.is_demo, u.created_at,
              ep.company_name, ep.subscription_plan, ep.verified_business,
              wp.level, wp.xp, wp.completed_shifts_count
       FROM users u
       LEFT JOIN employer_profiles ep ON ep.user_id = u.id
       LEFT JOIN worker_profiles wp ON wp.user_id = u.id
       ORDER BY u.id DESC`
    )
    .all();
  res.json({
    users: users.map((u) => ({
      ...u,
      is_verified: Boolean(u.is_verified),
      is_banned: Boolean(u.is_banned),
      is_demo: Boolean(u.is_demo),
      verified_business: Boolean(u.verified_business),
    })),
  });
});

router.patch('/admin/users/:id', (req, res) => {
  const userId = Number(req.params.id);
  const schema = z.object({
    is_banned: z.boolean().optional(),
    is_verified: z.boolean().optional(),
    verified_business: z.boolean().optional(),
    subscription_plan: z.enum(['free', 'business']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid admin update' });

  const db = getDb();
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id && parsed.data.is_banned) {
    return res.status(400).json({ error: 'Cannot suspend your own admin account' });
  }

  if (parsed.data.is_banned !== undefined) {
    db.prepare('UPDATE users SET is_banned = ? WHERE id = ?').run(parsed.data.is_banned ? 1 : 0, userId);
  }
  if (parsed.data.is_verified !== undefined) {
    db.prepare('UPDATE users SET is_verified = ? WHERE id = ?').run(parsed.data.is_verified ? 1 : 0, userId);
  }
  if (target.role === 'employer') {
    if (parsed.data.verified_business !== undefined) {
      db.prepare('UPDATE employer_profiles SET verified_business = ? WHERE user_id = ?').run(
        parsed.data.verified_business ? 1 : 0,
        userId
      );
    }
    if (parsed.data.subscription_plan !== undefined) {
      db.prepare(
        `UPDATE employer_profiles SET subscription_plan = ?, subscription_status = 'active' WHERE user_id = ?`
      ).run(parsed.data.subscription_plan, userId);
    }
  }

  db.prepare(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
     VALUES (?, 'admin_user_updated', 'user', ?, ?)`
  ).run(req.user.id, String(userId), JSON.stringify(parsed.data));

  res.json({ ok: true });
});

router.get('/admin/jobs', (_req, res) => {
  const db = getDb();
  const jobs = db
    .prepare(
      `SELECT j.*, ep.company_name, u.email AS employer_email
       FROM jobs j
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       JOIN users u ON u.id = j.employer_id
       ORDER BY j.id DESC`
    )
    .all();
  res.json({
    jobs: jobs.map((j) => ({
      ...j,
      is_promoted: Boolean(j.is_promoted),
      is_demo: Boolean(j.is_demo),
    })),
  });
});

router.patch('/admin/jobs/:id', (req, res) => {
  const jobId = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['open', 'in_progress', 'completed', 'closed', 'moderated']).optional(),
    is_promoted: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid job moderation payload' });

  const db = getDb();
  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });

  if (parsed.data.status !== undefined) {
    db.prepare('UPDATE jobs SET status = ?, updated_at = datetime(\'now\') WHERE id = ?').run(parsed.data.status, jobId);
  }
  if (parsed.data.is_promoted !== undefined) {
    db.prepare('UPDATE jobs SET is_promoted = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
      parsed.data.is_promoted ? 1 : 0,
      jobId
    );
  }

  db.prepare(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
     VALUES (?, 'admin_job_updated', 'job', ?, ?)`
  ).run(req.user.id, String(jobId), JSON.stringify(parsed.data));

  res.json({ ok: true });
});

router.get('/admin/reports', (_req, res) => {
  const db = getDb();
  const reports = db
    .prepare(
      `SELECT r.*, u.full_name AS reporter_name, u.email AS reporter_email
       FROM reports r JOIN users u ON u.id = r.reporter_id
       ORDER BY r.id DESC`
    )
    .all();
  res.json({ reports });
});

router.patch('/admin/reports/:id', (req, res) => {
  const reportId = Number(req.params.id);
  const schema = z.object({
    status: z.enum(['open', 'resolved', 'dismissed']),
    admin_note: z.string().max(400).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid report update' });

  const db = getDb();
  db.prepare('UPDATE reports SET status = ?, admin_note = ? WHERE id = ?').run(
    parsed.data.status,
    parsed.data.admin_note,
    reportId
  );
  res.json({ ok: true });
});

router.get('/admin/settings', (_req, res) => {
  const db = getDb();
  res.json({ settings: getPlatformSettings(db) });
});

router.put('/admin/settings', (req, res) => {
  const schema = z.object({
    promoted_job_price_uah: z.number().int().min(0).max(10000),
    business_plan_price_uah: z.number().int().min(0).max(50000),
    hiring_commission_percent: z.number().min(0).max(50),
    hiring_commission_flat_uah: z.number().int().min(0).max(5000),
    maintenance_mode: z.boolean().optional().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid pricing configuration' });

  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO platform_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );
  for (const [k, v] of Object.entries(parsed.data)) {
    upsert.run(k, String(v));
  }

  db.prepare(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
     VALUES (?, 'pricing_updated', 'platform_settings', 'global', ?)`
  ).run(req.user.id, JSON.stringify(parsed.data));

  res.json({ settings: getPlatformSettings(db) });
});

router.get('/admin/partners', (_req, res) => {
  const db = getDb();
  res.json({ partners: db.prepare('SELECT * FROM sponsored_partners ORDER BY id ASC').all() });
});

router.post('/admin/partners', (req, res) => {
  const schema = z.object({
    name: z.string().min(2).max(100),
    category_uk: z.string().min(2).max(60),
    category_en: z.string().min(2).max(60),
    headline_uk: z.string().min(4).max(140),
    headline_en: z.string().min(4).max(140),
    offer_uk: z.string().min(4).max(260),
    offer_en: z.string().min(4).max(260),
    cta_url: z.string().url(),
    badge_text: z.string().max(24).default('PARTNER'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid partner offer' });

  const db = getDb();
  const d = parsed.data;
  const resInsert = db
    .prepare(
      `INSERT INTO sponsored_partners (name, category_uk, category_en, headline_uk, headline_en, offer_uk, offer_en, cta_url, badge_text)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(d.name, d.category_uk, d.category_en, d.headline_uk, d.headline_en, d.offer_uk, d.offer_en, d.cta_url, d.badge_text);

  res.status(201).json({ partner: db.prepare('SELECT * FROM sponsored_partners WHERE id = ?').get(resInsert.lastInsertRowid) });
});

router.patch('/admin/partners/:id', (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const isActive = req.body?.is_active ? 1 : 0;
  db.prepare('UPDATE sponsored_partners SET is_active = ? WHERE id = ?').run(isActive, id);
  res.json({ ok: true });
});

export default router;
