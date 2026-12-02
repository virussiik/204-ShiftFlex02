import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { evaluateAndUnlockAchievements } from '../services/quests.js';
import { computeSmartMatch } from '../services/matching.js';
import { getPlatformSettings } from '../services/payments.js';
import { safeJsonParse } from '../utils/cities.js';

const router = Router();

router.post('/jobs/:id/apply', requireAuth, requireRole('worker'), (req, res) => {
  const jobId = Number(req.params.id);
  const schema = z.object({ coverNote: z.string().max(600).optional().default('') });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid application note' });
  }

  const db = getDb();
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job || job.status !== 'open') {
    return res.status(404).json({ error: 'Shift is no longer open' });
  }
  if (job.positions_filled >= job.positions_total) {
    return res.status(409).json({ error: 'All positions for this shift are filled' });
  }

  const existing = db
    .prepare('SELECT id, status FROM applications WHERE job_id = ? AND worker_id = ?')
    .get(jobId, req.user.id);
  if (existing) {
    return res.status(409).json({ error: 'You have already applied to this shift' });
  }

  const result = db
    .prepare(
      `INSERT INTO applications (job_id, worker_id, cover_note, status)
       VALUES (?, ?, ?, 'applied')`
    )
    .run(jobId, req.user.id, parsed.data.coverNote.trim());

  db.prepare(
    `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
     VALUES (?, 'new_application', ?, ?, ?, ?, ?)`
  ).run(
    job.employer_id,
    'Новий відгук на зміну',
    'New shift application',
    `${req.user.full_name} подав(ла) заявку на «${job.title_uk || job.title}».`,
    `${req.user.full_name} applied to "${job.title}".`,
    `/employer/jobs/${job.id}/applicants`
  );

  // Create or find conversation if cover note provided
  db.prepare(
    `INSERT OR IGNORE INTO conversations (job_id, worker_id, employer_id) VALUES (?, ?, ?)`
  ).run(jobId, req.user.id, job.employer_id);

  if (parsed.data.coverNote.trim()) {
    const conv = db
      .prepare('SELECT id FROM conversations WHERE job_id = ? AND worker_id = ? AND employer_id = ?')
      .get(jobId, req.user.id, job.employer_id);
    if (conv) {
      db.prepare('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)').run(
        conv.id,
        req.user.id,
        parsed.data.coverNote.trim()
      );
      db.prepare("UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?").run(conv.id);
    }
  }

  const appRow = db.prepare('SELECT * FROM applications WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ application: appRow });
});

router.get('/applications/mine', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*, j.title, j.title_uk, j.category, j.city, j.district, j.address,
              j.shift_date, j.start_time, j.end_time, j.duration_hours, j.pay_amount, j.pay_per_hour,
              j.employer_id, ep.company_name, ep.logo_url AS employer_logo,
              (SELECT COUNT(*) FROM reviews r WHERE r.application_id = a.id AND r.reviewer_id = ?) AS has_reviewed
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE a.worker_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(req.user.id, req.user.id);

  res.json({
    applications: rows.map((r) => ({ ...r, has_reviewed: Boolean(r.has_reviewed) })),
  });
});

router.get('/employer/jobs/:jobId/applicants', requireAuth, requireRole('employer', 'admin'), (req, res) => {
  const db = getDb();
  const jobId = Number(req.params.jobId);
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Shift not found' });
  if (req.user.role !== 'admin' && job.employer_id !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }

  const rows = db
    .prepare(
      `SELECT a.*, u.full_name, u.avatar_url, u.email, u.phone, u.city, u.district,
              wp.headline, wp.bio, wp.skills_json, wp.preferred_categories_json,
              wp.preferred_locations_json, wp.desired_hourly_rate, wp.work_schedule_prefs_json,
              wp.availability_json, wp.experience_years, wp.xp, wp.level,
              wp.completed_shifts_count, wp.rating_avg, wp.rating_count,
              (SELECT COUNT(*) FROM reviews r WHERE r.application_id = a.id AND r.reviewer_id = ?) AS has_reviewed
       FROM applications a
       JOIN users u ON u.id = a.worker_id
       JOIN worker_profiles wp ON wp.user_id = a.worker_id
       WHERE a.job_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(req.user.id, jobId);

  const applicants = rows.map((r) => ({
    ...r,
    skills: safeJsonParse(r.skills_json, []),
    has_reviewed: Boolean(r.has_reviewed),
    smartMatch: computeSmartMatch(job, r, r, []),
  }));

  res.json({ job, applicants });
});

router.patch('/applications/:id/status', requireAuth, (req, res) => {
  const appId = Number(req.params.id);
  const schema = z.object({
    action: z.enum(['accept', 'reject', 'mark_upcoming', 'start_shift', 'complete', 'withdraw']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid status action' });
  }

  const db = getDb();
  const appRow = db
    .prepare(
      `SELECT a.*, j.employer_id, j.title, j.title_uk, j.pay_amount, j.duration_hours, j.positions_total, j.positions_filled
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id = ?`
    )
    .get(appId);

  if (!appRow) return res.status(404).json({ error: 'Application not found' });

  const { action } = parsed.data;
  const isWorkerOwner = req.user.role === 'worker' && appRow.worker_id === req.user.id;
  const isEmployerOwner =
    (req.user.role === 'employer' && appRow.employer_id === req.user.id) || req.user.role === 'admin';

  if (action === 'withdraw') {
    if (!isWorkerOwner) return res.status(403).json({ error: 'Only applicant can withdraw' });
    if (appRow.status !== 'applied') {
      return res.status(400).json({ error: 'Can only withdraw pending applications' });
    }
    db.prepare("UPDATE applications SET status = 'withdrawn', updated_at = datetime('now') WHERE id = ?").run(appId);
    return res.json({ application: db.prepare('SELECT * FROM applications WHERE id = ?').get(appId) });
  }

  if (action === 'start_shift') {
    if (!isWorkerOwner && !isEmployerOwner) return res.status(403).json({ error: 'Forbidden' });
    if (!['accepted', 'upcoming'].includes(appRow.status)) {
      return res.status(400).json({ error: 'Shift must be accepted or upcoming to start' });
    }
    db.prepare(
      "UPDATE applications SET status = 'in_progress', worker_checked_in_at = datetime('now'), updated_at = datetime('now') WHERE id = ?"
    ).run(appId);
    return res.json({ application: db.prepare('SELECT * FROM applications WHERE id = ?').get(appId) });
  }

  if (!isEmployerOwner) {
    return res.status(403).json({ error: 'Only the employer can perform this transition' });
  }

  if (action === 'accept') {
    if (appRow.status !== 'applied') return res.status(400).json({ error: 'Application is not pending' });
    db.prepare("UPDATE applications SET status = 'accepted', updated_at = datetime('now') WHERE id = ?").run(appId);
    db.prepare(
      `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
       VALUES (?, 'application_accepted', ?, ?, ?, ?, '/worker/applications')`
    ).run(
      appRow.worker_id,
      'Заявку підтверджено!',
      'Application accepted!',
      `Вас обрано на зміну «${appRow.title_uk || appRow.title}».`,
      `You were accepted for "${appRow.title}".`
    );
  } else if (action === 'reject') {
    if (!['applied', 'accepted'].includes(appRow.status)) {
      return res.status(400).json({ error: 'Cannot reject at this stage' });
    }
    db.prepare("UPDATE applications SET status = 'rejected', updated_at = datetime('now') WHERE id = ?").run(appId);
    db.prepare(
      `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
       VALUES (?, 'application_rejected', ?, ?, ?, ?, '/worker/applications')`
    ).run(
      appRow.worker_id,
      'Оновлення статусу заявки',
      'Application status update',
      `Роботодавець обрав інших кандидатів для «${appRow.title_uk || appRow.title}».`,
      `The employer selected other candidates for "${appRow.title}".`
    );
  } else if (action === 'mark_upcoming') {
    if (appRow.status !== 'accepted') return res.status(400).json({ error: 'Must be accepted first' });
    db.prepare("UPDATE applications SET status = 'upcoming', updated_at = datetime('now') WHERE id = ?").run(appId);
  } else if (action === 'complete') {
    if (!['accepted', 'upcoming', 'in_progress'].includes(appRow.status)) {
      return res.status(400).json({ error: 'Shift must be accepted or in progress to complete' });
    }

    const settings = getPlatformSettings(db);
    const commissionFee =
      Math.round((appRow.pay_amount * settings.hiring_commission_percent) / 100) +
      settings.hiring_commission_flat_uah;
    const shiftXp = 100 + Math.round(appRow.duration_hours * 10);

    db.exec('BEGIN;');
    try {
      db.prepare(
        `UPDATE applications
         SET status = 'completed', completed_at = datetime('now'), xp_awarded = ?, commission_fee_uah = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(shiftXp, commissionFee, appId);

      db.prepare(
        `UPDATE worker_profiles
         SET xp = xp + ?, completed_shifts_count = completed_shifts_count + 1, streak_days = streak_days + 1, updated_at = datetime('now')
         WHERE user_id = ?`
      ).run(shiftXp, appRow.worker_id);

      db.prepare(
        `UPDATE jobs
         SET positions_filled = MIN(positions_total, positions_filled + 1),
             status = CASE WHEN positions_filled + 1 >= positions_total THEN 'completed' ELSE status END,
             updated_at = datetime('now')
         WHERE id = ?`
      ).run(appRow.job_id);

      // Record employer-side hiring commission (workers are NEVER charged)
      if (commissionFee > 0) {
        db.prepare(
          `INSERT INTO payments (user_id, type, reference_id, amount_uah, currency, status, provider, description_uk, description_en)
           VALUES (?, 'hiring_commission', ?, ?, 'UAH', 'test_succeeded', 'test_sandbox', ?, ?)`
        ).run(
          appRow.employer_id,
          String(appId),
          commissionFee,
          `Комісія за успішно завершену зміну «${appRow.title_uk || appRow.title}» (${settings.hiring_commission_percent}%)`,
          `Successful hiring commission for "${appRow.title}" (${settings.hiring_commission_percent}%)`
        );
      }

      db.prepare(
        `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
         VALUES (?, 'shift_completed', ?, ?, ?, ?, '/worker/quests')`
      ).run(
        appRow.worker_id,
        `Зміну завершено! +${shiftXp} XP`,
        `Shift Completed! +${shiftXp} XP`,
        `Вітаємо з завершенням «${appRow.title_uk || appRow.title}». Отримано +${shiftXp} XP.`,
        `Congrats on completing "${appRow.title}". Earned +${shiftXp} XP.`
      );

      const newlyUnlocked = evaluateAndUnlockAchievements(db, appRow.worker_id);
      db.exec('COMMIT;');

      return res.json({
        application: db.prepare('SELECT * FROM applications WHERE id = ?').get(appId),
        xpAwarded: shiftXp,
        commissionFeeUah: commissionFee,
        newlyUnlocked,
      });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  return res.json({ application: db.prepare('SELECT * FROM applications WHERE id = ?').get(appId) });
});

export default router;
