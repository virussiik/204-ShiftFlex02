import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { computeSmartMatch } from '../services/matching.js';
import { computeLevelInfo, evaluateAndUnlockAchievements, getWorkerQuestsSummary } from '../services/quests.js';
import { getCityCoords, safeJsonParse } from '../utils/cities.js';
import { buildUserPayload } from './auth.js';

const router = Router();

router.get('/worker/dashboard', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  evaluateAndUnlockAchievements(db, req.user.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const wp = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);

  const apps = db
    .prepare(
      `SELECT a.*, j.title, j.title_uk, j.category, j.city, j.shift_date, j.start_time, j.end_time,
              j.pay_amount, j.pay_per_hour, ep.company_name, ep.logo_url AS employer_logo
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE a.worker_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(req.user.id);

  const completed = apps.filter((a) => a.status === 'completed');
  const active = apps.filter((a) => ['applied', 'accepted', 'upcoming', 'in_progress'].includes(a.status));
  const totalEarnedUah = completed.reduce((acc, a) => acc + (a.pay_amount || 0), 0);
  const savedCount = db.prepare('SELECT COUNT(*) AS cnt FROM saved_jobs WHERE worker_id = ?').get(req.user.id).cnt;

  const openJobs = db
    .prepare(
      `SELECT j.*, ep.company_name, ep.logo_url AS employer_logo, ep.rating_avg AS employer_rating, ep.verified_business AS employer_verified
       FROM jobs j
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE j.status = 'open'`
    )
    .all();

  const appliedIds = new Set(apps.map((a) => a.job_id));
  const priorCats = [...new Set(apps.map((a) => a.category))];

  const smartMatches = openJobs
    .filter((j) => !appliedIds.has(j.id))
    .map((j) => ({
      ...j,
      requirements: safeJsonParse(j.requirements_json, []),
      is_promoted: Boolean(j.is_promoted),
      is_demo: Boolean(j.is_demo),
      smartMatch: computeSmartMatch(j, user, wp, priorCats),
    }))
    .sort((a, b) => b.smartMatch.score - a.smartMatch.score)
    .slice(0, 4);

  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6')
    .all(req.user.id);

  res.json({
    stats: {
      totalApplications: apps.length,
      activeCount: active.length,
      completedShifts: wp.completed_shifts_count,
      totalEarnedUah,
      savedCount,
      ratingAvg: wp.rating_avg,
      streakDays: wp.streak_days,
    },
    levelInfo: computeLevelInfo(wp.xp),
    activeApplications: active.slice(0, 5),
    completedHistory: completed.slice(0, 6),
    smartMatches,
    notifications: notifications.map((n) => ({ ...n, is_read: Boolean(n.is_read) })),
  });
});

router.put('/worker/profile', requireAuth, requireRole('worker'), (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2).max(100).optional(),
    avatarUrl: z.string().max(1500000).optional(),
    phone: z.string().max(30).optional(),
    city: z.string().min(2).max(60).optional(),
    district: z.string().max(60).optional(),
    headline: z.string().max(140).optional(),
    bio: z.string().max(1000).optional(),
    skills: z.array(z.string().max(50)).max(25).optional(),
    preferredCategories: z.array(z.string().max(40)).max(12).optional(),
    preferredLocations: z.array(z.string().max(60)).max(15).optional(),
    experienceYears: z.number().min(0).max(50).optional(),
    experienceSummary: z.string().max(600).optional(),
    desiredHourlyRate: z.number().int().min(50).max(5000).optional(),
    workSchedulePrefs: z.array(z.enum(['morning', 'day', 'evening', 'night', 'weekend', 'flexible'])).optional(),
    availability: z.record(z.array(z.string())).optional(),
    leaderboardVisible: z.boolean().optional(),
    showRealNameOnLeaderboard: z.boolean().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid profile data', details: parsed.error.flatten() });
  }
  const d = parsed.data;
  const db = getDb();

  const curUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const curWp = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(req.user.id);

  const nextCity = d.city ?? curUser.city;
  const coords = d.city && d.city !== curUser.city ? getCityCoords(d.city) : { lat: curUser.lat, lng: curUser.lng };

  db.prepare(
    `UPDATE users SET full_name = ?, avatar_url = ?, phone = ?, city = ?, district = ?, lat = ?, lng = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.fullName ?? curUser.full_name,
    d.avatarUrl ?? curUser.avatar_url,
    d.phone ?? curUser.phone,
    nextCity,
    d.district ?? curUser.district,
    coords.lat,
    coords.lng,
    req.user.id
  );

  db.prepare(
    `UPDATE worker_profiles SET
      headline = ?, bio = ?, skills_json = ?, preferred_categories_json = ?, preferred_locations_json = ?,
      experience_years = ?, experience_summary = ?, desired_hourly_rate = ?, work_schedule_prefs_json = ?,
      availability_json = ?, leaderboard_visible = ?, show_real_name_on_leaderboard = ?, updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    d.headline ?? curWp.headline,
    d.bio ?? curWp.bio,
    d.skills ? JSON.stringify(d.skills) : curWp.skills_json,
    d.preferredCategories ? JSON.stringify(d.preferredCategories) : curWp.preferred_categories_json,
    d.preferredLocations ? JSON.stringify(d.preferredLocations) : curWp.preferred_locations_json,
    d.experienceYears ?? curWp.experience_years,
    d.experienceSummary ?? curWp.experience_summary,
    d.desiredHourlyRate ?? curWp.desired_hourly_rate,
    d.workSchedulePrefs ? JSON.stringify(d.workSchedulePrefs) : curWp.work_schedule_prefs_json,
    d.availability ? JSON.stringify(d.availability) : curWp.availability_json,
    d.leaderboardVisible === undefined ? curWp.leaderboard_visible : d.leaderboardVisible ? 1 : 0,
    d.showRealNameOnLeaderboard === undefined
      ? curWp.show_real_name_on_leaderboard
      : d.showRealNameOnLeaderboard
      ? 1
      : 0,
    req.user.id
  );

  const newlyUnlocked = evaluateAndUnlockAchievements(db, req.user.id);
  return res.json({ user: buildUserPayload(db, req.user.id), newlyUnlocked });
});

router.get('/worker/saved', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT j.*, ep.company_name, ep.logo_url AS employer_logo, ep.rating_avg AS employer_rating, s.created_at AS saved_at
       FROM saved_jobs s
       JOIN jobs j ON j.id = s.job_id
       JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE s.worker_id = ?
       ORDER BY s.created_at DESC`
    )
    .all(req.user.id);
  res.json({
    jobs: rows.map((r) => ({
      ...r,
      requirements: safeJsonParse(r.requirements_json, []),
      is_promoted: Boolean(r.is_promoted),
      is_demo: Boolean(r.is_demo),
      isSaved: true,
    })),
  });
});

router.post('/worker/saved/:jobId', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  const jobId = Number(req.params.jobId);
  const job = db.prepare('SELECT id FROM jobs WHERE id = ?').get(jobId);
  if (!job) return res.status(404).json({ error: 'Shift not found' });
  db.prepare('INSERT OR IGNORE INTO saved_jobs (worker_id, job_id) VALUES (?, ?)').run(req.user.id, jobId);
  res.json({ ok: true, isSaved: true });
});

router.delete('/worker/saved/:jobId', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM saved_jobs WHERE worker_id = ? AND job_id = ?').run(req.user.id, Number(req.params.jobId));
  res.json({ ok: true, isSaved: false });
});

router.get('/worker/quests', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  res.json(getWorkerQuestsSummary(db, req.user.id));
});

router.get('/worker/search-history', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT id, query, filters_json, created_at FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 12')
    .all(req.user.id);
  res.json({
    history: rows.map((r) => ({ ...r, filters: safeJsonParse(r.filters_json, {}) })),
  });
});

router.delete('/worker/search-history', requireAuth, requireRole('worker'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM search_history WHERE user_id = ?').run(req.user.id);
  res.json({ ok: true });
});

router.get('/users/:id/public-profile', (req, res) => {
  const db = getDb();
  const userId = Number(req.params.id);
  const user = db
    .prepare('SELECT id, role, full_name, avatar_url, city, district, is_verified, is_demo, created_at FROM users WHERE id = ? AND is_banned = 0')
    .get(userId);
  if (!user) return res.status(404).json({ error: 'Profile not found' });

  let profile = null;
  let openJobs = [];
  if (user.role === 'worker') {
    const wp = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(userId);
    if (wp) {
      profile = {
        headline: wp.headline,
        bio: wp.bio,
        skills: safeJsonParse(wp.skills_json, []),
        preferred_categories: safeJsonParse(wp.preferred_categories_json, []),
        experience_years: wp.experience_years,
        xp: wp.xp,
        level: wp.level,
        completed_shifts_count: wp.completed_shifts_count,
        rating_avg: wp.rating_avg,
        rating_count: wp.rating_count,
      };
    }
  } else if (user.role === 'employer') {
    profile = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(userId);
    openJobs = db.prepare("SELECT * FROM jobs WHERE employer_id = ? AND status = 'open' ORDER BY created_at DESC").all(userId);
  }

  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.full_name AS reviewer_name, u.avatar_url AS reviewer_avatar
       FROM reviews r JOIN users u ON u.id = r.reviewer_id
       WHERE r.reviewee_id = ?
       ORDER BY r.created_at DESC LIMIT 10`
    )
    .all(userId);

  res.json({
    user: { ...user, is_verified: Boolean(user.is_verified), is_demo: Boolean(user.is_demo) },
    profile,
    openJobs,
    reviews,
  });
});

export default router;
