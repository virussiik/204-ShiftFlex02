import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { executePayment, getPaymentGatewayStatus, getPlatformSettings } from '../services/payments.js';
import { getCityCoords, safeJsonParse } from '../utils/cities.js';
import { buildUserPayload } from './auth.js';

const router = Router();

router.get('/employer/dashboard', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  const empId = req.user.id;

  const jobs = db.prepare('SELECT * FROM jobs WHERE employer_id = ? ORDER BY created_at DESC').all(empId);
  const activeVacancies = jobs.filter((j) => j.status === 'open').length;

  const apps = db
    .prepare(
      `SELECT a.*, j.title, j.title_uk, j.shift_date, j.pay_amount, u.full_name AS worker_name, u.avatar_url AS worker_avatar
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN users u ON u.id = a.worker_id
       WHERE j.employer_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(empId);

  const totalApplications = apps.length;
  const acceptedCandidates = apps.filter((a) => ['accepted', 'upcoming', 'in_progress'].includes(a.status)).length;
  const completedShifts = apps.filter((a) => a.status === 'completed').length;
  const pendingReview = apps.filter((a) => a.status === 'applied').length;

  const profile = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(empId);
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(empId);

  // Build 7-day hiring activity series from real DB applications
  const activityMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    activityMap.set(key, { date: key, applications: 0, accepted: 0 });
  }
  for (const a of apps) {
    const day = String(a.created_at || '').slice(0, 10);
    if (activityMap.has(day)) {
      const entry = activityMap.get(day);
      entry.applications += 1;
      if (['accepted', 'upcoming', 'in_progress', 'completed'].includes(a.status)) {
        entry.accepted += 1;
      }
    }
  }

  res.json({
    stats: {
      activeVacancies,
      totalApplications,
      pendingReview,
      acceptedCandidates,
      completedShifts,
      promotedCount: jobs.filter((j) => j.is_promoted).length,
      ratingAvg: profile?.rating_avg || 0,
    },
    profile,
    recentApplicants: apps.slice(0, 6),
    activitySeries: Array.from(activityMap.values()),
    notifications: notifications.map((n) => ({ ...n, is_read: Boolean(n.is_read) })),
  });
});

router.get('/employer/jobs', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT j.*,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS total_applicants,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'applied') AS pending_applicants,
        (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status IN ('accepted','upcoming','in_progress')) AS active_workers
       FROM jobs j
       WHERE j.employer_id = ?
       ORDER BY j.is_promoted DESC, j.created_at DESC`
    )
    .all(req.user.id);

  res.json({
    jobs: rows.map((r) => ({
      ...r,
      requirements: safeJsonParse(r.requirements_json, []),
      is_promoted: Boolean(r.is_promoted),
      is_demo: Boolean(r.is_demo),
    })),
  });
});

router.put('/employer/profile', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2).max(100).optional(),
    phone: z.string().max(30).optional(),
    companyName: z.string().min(2).max(120).optional(),
    logoUrl: z.string().max(1500000).optional(),
    industry: z.string().max(80).optional(),
    description: z.string().max(1200).optional(),
    website: z.string().max(200).optional(),
    city: z.string().min(2).max(60).optional(),
    address: z.string().max(180).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid company profile data' });
  }
  const d = parsed.data;
  const db = getDb();
  const curUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const curEp = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(req.user.id);
  const nextCity = d.city ?? curEp.city;
  const coords = d.city && d.city !== curEp.city ? getCityCoords(d.city) : { lat: curEp.lat, lng: curEp.lng };

  db.prepare("UPDATE users SET full_name = ?, phone = ?, city = ?, updated_at = datetime('now') WHERE id = ?").run(
    d.fullName ?? curUser.full_name,
    d.phone ?? curUser.phone,
    nextCity,
    req.user.id
  );

  db.prepare(
    `UPDATE employer_profiles SET
      company_name = ?, logo_url = ?, industry = ?, description = ?, website = ?,
      city = ?, address = ?, lat = ?, lng = ?, updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    d.companyName ?? curEp.company_name,
    d.logoUrl ?? curEp.logo_url,
    d.industry ?? curEp.industry,
    d.description ?? curEp.description,
    d.website ?? curEp.website,
    nextCity,
    d.address ?? curEp.address,
    coords.lat,
    coords.lng,
    req.user.id
  );

  res.json({ user: buildUserPayload(db, req.user.id) });
});

router.get('/employer/billing', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  const profile = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(req.user.id);
  const settings = getPlatformSettings(db);
  const gateway = getPaymentGatewayStatus();
  const payments = db
    .prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
    .all(req.user.id);
  const jobs = db
    .prepare("SELECT id, title, title_uk, status, is_promoted, promoted_until, city, shift_date FROM jobs WHERE employer_id = ? AND status = 'open' ORDER BY created_at DESC")
    .all(req.user.id);

  res.json({
    plan: profile?.subscription_plan || 'free',
    status: profile?.subscription_status || 'active',
    expiresAt: profile?.subscription_expires_at || null,
    pricing: settings,
    gateway,
    payments,
    openJobs: jobs.map((j) => ({ ...j, is_promoted: Boolean(j.is_promoted) })),
  });
});

router.post('/employer/billing/subscribe', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  const settings = getPlatformSettings(db);
  const price = settings.business_plan_price_uah;
  const expires = new Date();
  expires.setMonth(expires.getMonth() + 1);
  const expiresStr = expires.toISOString().slice(0, 10);

  const payment = executePayment(db, {
    userId: req.user.id,
    type: 'business_subscription',
    referenceId: 'business',
    amountUah: price,
    descriptionUk: 'Підписка ShiftFlex Business (1 місяць)',
    descriptionEn: 'ShiftFlex Business Monthly Subscription',
    cardLast4: req.body?.cardLast4 || '4242',
  });

  db.prepare(
    `UPDATE employer_profiles
     SET subscription_plan = 'business', subscription_status = 'active', subscription_expires_at = ?, updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(expiresStr, req.user.id);

  db.prepare(
    `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
     VALUES (?, 'subscription_active', ?, ?, ?, ?, '/employer/billing')`
  ).run(
    req.user.id,
    'ShiftFlex Business активовано!',
    'ShiftFlex Business Activated!',
    `Підписка активна до ${expiresStr}. Проведено тестовий платіж на ${price} ₴.`,
    `Subscription active until ${expiresStr}. Test payment of ${price} UAH recorded.`
  );

  res.json({ ok: true, payment, plan: 'business', expiresAt: expiresStr });
});

router.post('/employer/billing/cancel', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  db.prepare(
    `UPDATE employer_profiles
     SET subscription_status = 'canceled', updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(req.user.id);
  res.json({ ok: true, status: 'canceled' });
});

export default router;
