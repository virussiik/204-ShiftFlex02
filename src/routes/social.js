import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { requireAuth } from '../middleware/auth.js';
import { evaluateAndUnlockAchievements } from '../services/quests.js';
import { getPaymentGatewayStatus, getPlatformSettings } from '../services/payments.js';
import { safeJsonParse } from '../utils/cities.js';

const router = Router();

// Public platform overview for Homepage & Pricing
router.get('/public/overview', (_req, res) => {
  const db = getDb();
  const openShiftsCount = db.prepare("SELECT COUNT(*) AS cnt FROM jobs WHERE status = 'open'").get().cnt;
  const employersCount = db.prepare('SELECT COUNT(*) AS cnt FROM employer_profiles').get().cnt;
  const workersCount = db.prepare('SELECT COUNT(*) AS cnt FROM worker_profiles').get().cnt;
  const completedShiftsCount = db
    .prepare("SELECT COUNT(*) AS cnt FROM applications WHERE status = 'completed'")
    .get().cnt;

  const featuredJobs = db
    .prepare(
      `SELECT j.*, ep.company_name, ep.logo_url AS employer_logo, ep.rating_avg AS employer_rating, ep.verified_business AS employer_verified
       FROM jobs j
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE j.status = 'open'
       ORDER BY j.is_promoted DESC, j.created_at DESC
       LIMIT 6`
    )
    .all()
    .map((j) => ({
      ...j,
      requirements: safeJsonParse(j.requirements_json, []),
      is_promoted: Boolean(j.is_promoted),
      is_demo: Boolean(j.is_demo),
      employer_verified: Boolean(j.employer_verified),
    }));

  const categories = db
    .prepare("SELECT category, COUNT(*) AS count FROM jobs WHERE status = 'open' GROUP BY category")
    .all();

  const partners = db
    .prepare('SELECT * FROM sponsored_partners WHERE is_active = 1 ORDER BY id ASC')
    .all();

  const pricing = getPlatformSettings(db);
  const gateway = getPaymentGatewayStatus();

  res.json({
    stats: {
      openShiftsCount,
      employersCount,
      workersCount,
      completedShiftsCount,
    },
    featuredJobs,
    categories,
    partners,
    pricing,
    gateway,
  });
});

// Conversations & Chat
router.get('/conversations', requireAuth, (req, res) => {
  const db = getDb();
  const uid = req.user.id;
  const rows = db
    .prepare(
      `SELECT c.*,
              j.title AS job_title, j.title_uk AS job_title_uk, j.shift_date,
              wu.full_name AS worker_name, wu.avatar_url AS worker_avatar,
              eu.full_name AS employer_contact_name, ep.company_name, ep.logo_url AS employer_logo,
              (SELECT body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_message,
              (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.is_read = 0) AS unread_count
       FROM conversations c
       LEFT JOIN jobs j ON j.id = c.job_id
       JOIN users wu ON wu.id = c.worker_id
       JOIN users eu ON eu.id = c.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = c.employer_id
       WHERE c.worker_id = ? OR c.employer_id = ?
       ORDER BY c.last_message_at DESC`
    )
    .all(uid, uid, uid);

  res.json({ conversations: rows });
});

router.post('/conversations', requireAuth, (req, res) => {
  const schema = z.object({
    peerId: z.number().int().positive(),
    jobId: z.number().int().positive().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid conversation request' });

  const db = getDb();
  const peer = db.prepare('SELECT id, role FROM users WHERE id = ?').get(parsed.data.peerId);
  if (!peer) return res.status(404).json({ error: 'User not found' });

  let workerId, employerId;
  if (req.user.role === 'worker' && peer.role === 'employer') {
    workerId = req.user.id;
    employerId = peer.id;
  } else if (req.user.role === 'employer' && peer.role === 'worker') {
    workerId = peer.id;
    employerId = req.user.id;
  } else {
    return res.status(400).json({ error: 'Conversations connect a worker and an employer' });
  }

  const jobId = parsed.data.jobId ?? null;
  let conv = db
    .prepare(
      jobId
        ? 'SELECT * FROM conversations WHERE job_id = ? AND worker_id = ? AND employer_id = ?'
        : 'SELECT * FROM conversations WHERE job_id IS NULL AND worker_id = ? AND employer_id = ?'
    )
    .get(...(jobId ? [jobId, workerId, employerId] : [workerId, employerId]));

  if (!conv) {
    const info = db
      .prepare('INSERT INTO conversations (job_id, worker_id, employer_id) VALUES (?, ?, ?)')
      .run(jobId, workerId, employerId);
    conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(info.lastInsertRowid);
  }

  res.json({ conversation: conv });
});

router.get('/conversations/:id/messages', requireAuth, (req, res) => {
  const db = getDb();
  const convId = Number(req.params.id);
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(convId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });
  if (conv.worker_id !== req.user.id && conv.employer_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }

  db.prepare('UPDATE messages SET is_read = 1 WHERE conversation_id = ? AND sender_id != ?').run(
    convId,
    req.user.id
  );

  const messages = db
    .prepare(
      `SELECT m.*, u.full_name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.id ASC`
    )
    .all(convId);

  res.json({ conversation: conv, messages });
});

router.post('/conversations/:id/messages', requireAuth, (req, res) => {
  const schema = z.object({ body: z.string().min(1).max(2000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Message cannot be empty' });

  const db = getDb();
  const convId = Number(req.params.id);
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(convId);
  if (!conv) return res.status(404).json({ error: 'Conversation not found' });
  if (conv.worker_id !== req.user.id && conv.employer_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const info = db
    .prepare('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)')
    .run(convId, req.user.id, parsed.data.body.trim());

  db.prepare("UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?").run(convId);

  const recipientId = conv.worker_id === req.user.id ? conv.employer_id : conv.worker_id;
  db.prepare(
    `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
     VALUES (?, 'new_message', ?, ?, ?, ?, '/messages')`
  ).run(
    recipientId,
    `Нове повідомлення від ${req.user.full_name}`,
    `New message from ${req.user.full_name}`,
    parsed.data.body.trim().slice(0, 120),
    parsed.data.body.trim().slice(0, 120)
  );

  if (req.user.role === 'worker') {
    evaluateAndUnlockAchievements(db, req.user.id);
  }

  const msg = db
    .prepare(
      `SELECT m.*, u.full_name AS sender_name, u.avatar_url AS sender_avatar
       FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?`
    )
    .get(info.lastInsertRowid);

  res.status(201).json({ message: msg });
});

// Notifications
router.get('/notifications', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40')
    .all(req.user.id);
  res.json({ notifications: rows.map((r) => ({ ...r, is_read: Boolean(r.is_read) })) });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user.id
  );
  res.json({ ok: true });
});

router.post('/notifications/read-all', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

// Reviews
router.post('/reviews', requireAuth, (req, res) => {
  const schema = z.object({
    applicationId: z.number().int().positive(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(800).optional().default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid review data' });

  const db = getDb();
  const appRow = db
    .prepare(
      `SELECT a.*, j.employer_id
       FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE a.id = ?`
    )
    .get(parsed.data.applicationId);

  if (!appRow) return res.status(404).json({ error: 'Application not found' });
  if (appRow.status !== 'completed') {
    return res.status(400).json({ error: 'Reviews can only be submitted after shift completion' });
  }

  let revieweeId;
  if (req.user.id === appRow.worker_id) {
    revieweeId = appRow.employer_id;
  } else if (req.user.id === appRow.employer_id) {
    revieweeId = appRow.worker_id;
  } else {
    return res.status(403).json({ error: 'Not part of this shift' });
  }

  try {
    db.prepare(
      `INSERT INTO reviews (job_id, application_id, reviewer_id, reviewee_id, rating, comment)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(appRow.job_id, appRow.id, req.user.id, revieweeId, parsed.data.rating, parsed.data.comment.trim());
  } catch {
    return res.status(409).json({ error: 'You already reviewed this shift' });
  }

  const agg = db
    .prepare('SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE reviewee_id = ?')
    .get(revieweeId);
  const roundedAvg = Math.round((agg.avg_rating || 0) * 100) / 100;

  const reviewee = db.prepare('SELECT role FROM users WHERE id = ?').get(revieweeId);
  if (reviewee?.role === 'worker') {
    db.prepare('UPDATE worker_profiles SET rating_avg = ?, rating_count = ? WHERE user_id = ?').run(
      roundedAvg,
      agg.cnt,
      revieweeId
    );
    evaluateAndUnlockAchievements(db, revieweeId);
  } else if (reviewee?.role === 'employer') {
    db.prepare('UPDATE employer_profiles SET rating_avg = ?, rating_count = ? WHERE user_id = ?').run(
      roundedAvg,
      agg.cnt,
      revieweeId
    );
  }

  res.status(201).json({ ok: true, ratingAvg: roundedAvg, ratingCount: agg.cnt });
});

// Content Moderation Reports
router.post('/reports', requireAuth, (req, res) => {
  const schema = z.object({
    targetType: z.enum(['job', 'user', 'review']),
    targetId: z.number().int().positive(),
    reason: z.string().min(5).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid report payload' });

  const db = getDb();
  db.prepare(
    `INSERT INTO reports (reporter_id, target_type, target_id, reason)
     VALUES (?, ?, ?, ?)`
  ).run(req.user.id, parsed.data.targetType, parsed.data.targetId, parsed.data.reason.trim());

  res.status(201).json({ ok: true });
});

export default router;
