import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { computeSmartMatch } from '../services/matching.js';
import { executePayment, getPlatformSettings } from '../services/payments.js';
import { calcDurationHours, getCityCoords, inferScheduleType, safeJsonParse } from '../utils/cities.js';

const router = Router();

const jobSchema = z.object({
  title: z.string().min(3).max(120),
  title_uk: z.string().max(120).optional().default(''),
  description: z.string().min(10).max(2500),
  description_uk: z.string().max(2500).optional().default(''),
  category: z.enum([
    'hospitality',
    'retail',
    'logistics',
    'events',
    'delivery',
    'tech_support',
    'marketing',
    'cleaning',
  ]),
  city: z.string().min(2).max(60),
  district: z.string().max(80).optional().default(''),
  address: z.string().min(3).max(160),
  lat: z.number().optional(),
  lng: z.number().optional(),
  shift_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
  schedule_type: z.enum(['morning', 'day', 'evening', 'night', 'flexible']).optional(),
  pay_amount: z.number().int().min(100).max(50000),
  positions_total: z.number().int().min(1).max(100).default(1),
  experience_required: z.enum(['none', 'basic', 'experienced']).default('none'),
  requirements: z.array(z.string().max(60)).max(12).optional().default([]),
});

function formatJobRow(row) {
  return {
    ...row,
    requirements: safeJsonParse(row.requirements_json, []),
    is_promoted: Boolean(row.is_promoted),
    is_demo: Boolean(row.is_demo),
    employer_verified: Boolean(row.employer_verified),
  };
}

router.get('/categories', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT category, COUNT(*) AS count
       FROM jobs
       WHERE status = 'open'
       GROUP BY category`
    )
    .all();
  res.json({ categories: rows });
});

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const {
    q = '',
    category = '',
    city = '',
    minPay = '',
    maxPay = '',
    date = '',
    minDuration = '',
    maxDuration = '',
    scheduleType = '',
    experience = '',
    promotedOnly = '',
    sort = 'recommended',
    saveHistory = '',
  } = req.query;

  const conditions = ["j.status = 'open'"];
  const params = [];

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push(
      '(j.title LIKE ? OR j.title_uk LIKE ? OR j.description LIKE ? OR j.description_uk LIKE ? OR ep.company_name LIKE ? OR j.city LIKE ? OR j.district LIKE ?)'
    );
    params.push(like, like, like, like, like, like, like);
  }
  if (category && category !== 'all') {
    conditions.push('j.category = ?');
    params.push(String(category));
  }
  if (city && city !== 'all') {
    conditions.push('j.city = ?');
    params.push(String(city));
  }
  if (minPay) {
    conditions.push('j.pay_amount >= ?');
    params.push(Number(minPay));
  }
  if (maxPay) {
    conditions.push('j.pay_amount <= ?');
    params.push(Number(maxPay));
  }
  if (date) {
    conditions.push('j.shift_date = ?');
    params.push(String(date));
  }
  if (minDuration) {
    conditions.push('j.duration_hours >= ?');
    params.push(Number(minDuration));
  }
  if (maxDuration) {
    conditions.push('j.duration_hours <= ?');
    params.push(Number(maxDuration));
  }
  if (scheduleType && scheduleType !== 'all') {
    conditions.push('j.schedule_type = ?');
    params.push(String(scheduleType));
  }
  if (experience && experience !== 'all') {
    conditions.push('j.experience_required = ?');
    params.push(String(experience));
  }
  if (promotedOnly === 'true' || promotedOnly === '1') {
    conditions.push('j.is_promoted = 1');
  }

  const sql = `
    SELECT j.*,
           ep.company_name, ep.logo_url AS employer_logo, ep.rating_avg AS employer_rating,
           ep.verified_business AS employer_verified, ep.subscription_plan AS employer_plan
    FROM jobs j
    JOIN employer_profiles ep ON ep.user_id = j.employer_id
    JOIN users u ON u.id = j.employer_id
    WHERE ${conditions.join(' AND ')} AND u.is_banned = 0
    ORDER BY j.is_promoted DESC, j.created_at DESC
  `;

  const rows = db.prepare(sql).all(...params);

  // Worker enrichment (saved, applied, smartMatch)
  let workerProfile = null;
  let workerUser = null;
  let savedSet = new Set();
  let appMap = new Map();
  let priorCats = [];

  if (req.user && req.user.role === 'worker') {
    workerUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    workerProfile = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);
    savedSet = new Set(
      db.prepare('SELECT job_id FROM saved_jobs WHERE worker_id = ?').all(req.user.id).map((r) => r.job_id)
    );
    const apps = db
      .prepare(
        `SELECT a.job_id, a.status, j.category
         FROM applications a JOIN jobs j ON j.id = a.job_id
         WHERE a.worker_id = ?`
      )
      .all(req.user.id);
    appMap = new Map(apps.map((a) => [a.job_id, a.status]));
    priorCats = [...new Set(apps.map((a) => a.category))];

    if (saveHistory === '1' && (q || category || city)) {
      db.prepare('INSERT INTO search_history (user_id, query, filters_json) VALUES (?, ?, ?)').run(
        req.user.id,
        String(q || ''),
        JSON.stringify({ category, city, minPay, date, scheduleType, experience })
      );
    }
  }

  let jobs = rows.map((row) => {
    const formatted = formatJobRow(row);
    const smartMatch = workerProfile
      ? computeSmartMatch(row, workerUser, workerProfile, priorCats)
      : null;
    return {
      ...formatted,
      isSaved: savedSet.has(row.id),
      myApplicationStatus: appMap.get(row.id) || null,
      smartMatch,
    };
  });

  if (sort === 'pay_desc') {
    jobs.sort((a, b) => Number(b.is_promoted) - Number(a.is_promoted) || b.pay_amount - a.pay_amount);
  } else if (sort === 'soonest') {
    jobs.sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time));
  } else if (sort === 'recommended' && workerProfile) {
    jobs.sort(
      (a, b) =>
        Number(b.is_promoted) - Number(a.is_promoted) ||
        (b.smartMatch?.score || 0) - (a.smartMatch?.score || 0)
    );
  }

  res.json({ jobs, total: jobs.length });
});

router.get('/recommended', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  const workerUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const workerProfile = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);
  const rows = db
    .prepare(
      `SELECT j.*, ep.company_name, ep.logo_url AS employer_logo, ep.rating_avg AS employer_rating, ep.verified_business AS employer_verified
       FROM jobs j
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE j.status = 'open'`
    )
    .all();

  const apps = db
    .prepare(
      `SELECT a.job_id, a.status, j.category
       FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE a.worker_id = ?`
    )
    .all(req.user.id);
  const appSet = new Set(apps.map((a) => a.job_id));
  const priorCats = [...new Set(apps.map((a) => a.category))];

  const recommended = rows
    .filter((r) => !appSet.has(r.id))
    .map((r) => ({
      ...formatJobRow(r),
      smartMatch: computeSmartMatch(r, workerUser, workerProfile, priorCats),
    }))
    .sort((a, b) => b.smartMatch.score - a.smartMatch.score)
    .slice(0, 6);

  res.json({ jobs: recommended });
});

router.get('/:id', optionalAuth, (req, res) => {
  const db = getDb();
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId)) {
    return res.status(400).json({ error: 'Invalid job ID' });
  }

  const row = db
    .prepare(
      `SELECT j.*, ep.company_name, ep.logo_url AS employer_logo, ep.description AS employer_description,
              ep.industry AS employer_industry, ep.website AS employer_website, ep.rating_avg AS employer_rating,
              ep.rating_count AS employer_rating_count, ep.verified_business AS employer_verified,
              u.full_name AS employer_contact_name
       FROM jobs j
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       JOIN users u ON u.id = j.employer_id
       WHERE j.id = ?`
    )
    .get(jobId);

  if (!row) {
    return res.status(404).json({ error: 'Shift not found' });
  }

  db.prepare('UPDATE jobs SET views_count = views_count + 1 WHERE id = ?').run(jobId);

  const employerReviews = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS reviewer_name, u.avatar_url AS reviewer_avatar
       FROM reviews r
       JOIN users u ON u.id = r.reviewer_id
       WHERE r.reviewee_id = ?
       ORDER BY r.created_at DESC
       LIMIT 6`
    )
    .all(row.employer_id);

  let isSaved = false;
  let myApplication = null;
  let smartMatch = null;

  if (req.user && req.user.role === 'worker') {
    isSaved = Boolean(
      db.prepare('SELECT id FROM saved_jobs WHERE worker_id = ? AND job_id = ?').get(req.user.id, jobId)
    );
    myApplication =
      db.prepare('SELECT * FROM applications WHERE worker_id = ? AND job_id = ?').get(req.user.id, jobId) || null;
    const workerUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const workerProfile = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);
    const priorCats = db
      .prepare('SELECT DISTINCT j.category FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.worker_id = ?')
      .all(req.user.id)
      .map((x) => x.category);
    smartMatch = computeSmartMatch(row, workerUser, workerProfile, priorCats);
  }

  res.json({
    job: {
      ...formatJobRow(row),
      views_count: row.views_count + 1,
      isSaved,
      myApplication,
      smartMatch,
    },
    employerReviews,
  });
});

router.post('/', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const parsed = jobSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid shift listing data', details: parsed.error.flatten() });
  }
  const d = parsed.data;
  const db = getDb();

  const durationHours = calcDurationHours(d.start_time, d.end_time);
  const payPerHour = Math.round(d.pay_amount / durationHours);
  const scheduleType = d.schedule_type || inferScheduleType(d.start_time);
  const fallbackCoords = getCityCoords(d.city);
  const lat = d.lat ?? fallbackCoords.lat;
  const lng = d.lng ?? fallbackCoords.lng;

  const result = db
    .prepare(
      `INSERT INTO jobs (
        employer_id, title, title_uk, description, description_uk, category,
        city, district, address, lat, lng, shift_date, start_time, end_time,
        duration_hours, schedule_type, pay_amount, pay_per_hour, positions_total,
        experience_required, requirements_json, status, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0)`
    )
    .run(
      req.user.id,
      d.title,
      d.title_uk || d.title,
      d.description,
      d.description_uk || d.description,
      d.category,
      d.city,
      d.district,
      d.address,
      lat,
      lng,
      d.shift_date,
      d.start_time,
      d.end_time,
      durationHours,
      scheduleType,
      d.pay_amount,
      payPerHour,
      d.positions_total,
      d.experience_required,
      JSON.stringify(d.requirements)
    );

  const created = db.prepare('SELECT * FROM jobs WHERE id = ?').get(result.lastInsertRowid);
  db.prepare(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
     VALUES (?, 'job_created', 'job', ?, ?)`
  ).run(req.user.id, String(created.id), JSON.stringify({ title: d.title, city: d.city }));

  res.status(201).json({ job: formatJobRow(created) });
});

router.patch('/:id', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const jobId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!existing) return res.status(404).json({ error: 'Shift not found' });
  if (req.user.role !== 'admin' && existing.employer_id !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed to edit this shift' });
  }

  const partialSchema = jobSchema.partial().extend({
    status: z.enum(['open', 'in_progress', 'completed', 'closed']).optional(),
  });
  const parsed = partialSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update data', details: parsed.error.flatten() });
  }

  const d = parsed.data;
  const start = d.start_time ?? existing.start_time;
  const end = d.end_time ?? existing.end_time;
  const payAmount = d.pay_amount ?? existing.pay_amount;
  const durationHours = calcDurationHours(start, end);
  const payPerHour = Math.round(payAmount / durationHours);

  db.prepare(
    `UPDATE jobs SET
      title = ?, title_uk = ?, description = ?, description_uk = ?, category = ?,
      city = ?, district = ?, address = ?, lat = ?, lng = ?,
      shift_date = ?, start_time = ?, end_time = ?, duration_hours = ?,
      schedule_type = ?, pay_amount = ?, pay_per_hour = ?, positions_total = ?,
      experience_required = ?, requirements_json = ?, status = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.title ?? existing.title,
    d.title_uk ?? existing.title_uk,
    d.description ?? existing.description,
    d.description_uk ?? existing.description_uk,
    d.category ?? existing.category,
    d.city ?? existing.city,
    d.district ?? existing.district,
    d.address ?? existing.address,
    d.lat ?? existing.lat,
    d.lng ?? existing.lng,
    d.shift_date ?? existing.shift_date,
    start,
    end,
    durationHours,
    d.schedule_type ?? existing.schedule_type,
    payAmount,
    payPerHour,
    d.positions_total ?? existing.positions_total,
    d.experience_required ?? existing.experience_required,
    d.requirements ? JSON.stringify(d.requirements) : existing.requirements_json,
    d.status ?? existing.status,
    jobId
  );

  const updated = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  res.json({ job: formatJobRow(updated) });
});

router.delete('/:id', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const jobId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!existing) return res.status(404).json({ error: 'Shift not found' });
  if (req.user.role !== 'admin' && existing.employer_id !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed to delete this shift' });
  }

  db.prepare('DELETE FROM jobs WHERE id = ?').run(jobId);
  res.json({ ok: true });
});

router.post('/:id/promote', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const jobId = Number(req.params.id);
  const db = getDb();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Shift not found' });
  if (req.user.role !== 'admin' && job.employer_id !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }

  const settings = getPlatformSettings(db);
  const price = settings.promoted_job_price_uah;
  const until = new Date();
  until.setDate(until.getDate() + 7);
  const untilStr = until.toISOString().slice(0, 10);

  const payment = executePayment(db, {
    userId: req.user.id,
    type: 'promoted_job',
    referenceId: jobId,
    amountUah: price,
    descriptionUk: `Просування зміни «${job.title_uk || job.title}» на 7 днів`,
    descriptionEn: `7-day Boost for "${job.title}"`,
    cardLast4: req.body?.cardLast4 || '4242',
  });

  db.prepare('UPDATE jobs SET is_promoted = 1, promoted_until = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
    untilStr,
    jobId
  );

  res.json({
    ok: true,
    payment,
    promoted_until: untilStr,
    price_uah: price,
  });
});

export default router;
