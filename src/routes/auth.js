import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/connection.js';
import { hashPassword, verifyPassword, signAuthToken } from '../utils/security.js';
import { requireAuth } from '../middleware/auth.js';
import { getCityCoords, safeJsonParse } from '../utils/cities.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(6).max(128),
  role: z.enum(['worker', 'employer']),
  fullName: z.string().min(2).max(100),
  phone: z.string().max(30).optional().default(''),
  city: z.string().min(2).max(60).optional().default('Kyiv'),
  language: z.enum(['uk', 'en']).optional().default('uk'),
  theme: z.enum(['dark', 'light']).optional().default('dark'),
  companyName: z.string().max(120).optional(),
  industry: z.string().max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export function buildUserPayload(db, userId) {
  const user = db
    .prepare(
      `SELECT id, email, role, full_name, avatar_url, phone, city, district, lat, lng,
              language, theme, is_verified, is_banned, is_demo, created_at
       FROM users WHERE id = ?`
    )
    .get(userId);
  if (!user) return null;

  let workerProfile = null;
  let employerProfile = null;

  if (user.role === 'worker') {
    const wp = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(userId);
    if (wp) {
      workerProfile = {
        ...wp,
        skills: safeJsonParse(wp.skills_json, []),
        preferred_categories: safeJsonParse(wp.preferred_categories_json, []),
        preferred_locations: safeJsonParse(wp.preferred_locations_json, []),
        work_schedule_prefs: safeJsonParse(wp.work_schedule_prefs_json, []),
        availability: safeJsonParse(wp.availability_json, {}),
        leaderboard_visible: Boolean(wp.leaderboard_visible),
        show_real_name_on_leaderboard: Boolean(wp.show_real_name_on_leaderboard),
      };
    }
  } else if (user.role === 'employer') {
    const ep = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(userId);
    if (ep) {
      employerProfile = {
        ...ep,
        verified_business: Boolean(ep.verified_business),
      };
    }
  }

  const unreadNotifications = db
    .prepare('SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(userId).cnt;

  const unreadMessages = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE (c.worker_id = ? OR c.employer_id = ?) AND m.sender_id != ? AND m.is_read = 0`
    )
    .get(userId, userId, userId).cnt;

  return {
    ...user,
    is_verified: Boolean(user.is_verified),
    is_demo: Boolean(user.is_demo),
    workerProfile,
    employerProfile,
    unreadNotifications,
    unreadMessages,
  };
}

router.post('/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid registration data', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const email = data.email.trim().toLowerCase();
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const coords = getCityCoords(data.city);
  const avatarSeed = encodeURIComponent(data.fullName);
  const avatarUrl =
    data.role === 'employer'
      ? `https://api.dicebear.com/9.x/shapes/svg?seed=${avatarSeed}&backgroundColor=c8f169`
      : `https://api.dicebear.com/9.x/notionists/svg?seed=${avatarSeed}&backgroundColor=c8f169`;

  const passwordHash = hashPassword(data.password);

  db.exec('BEGIN;');
  try {
    const userRes = db
      .prepare(
        `INSERT INTO users (email, password_hash, role, full_name, avatar_url, phone, city, lat, lng, language, theme, is_verified, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`
      )
      .run(
        email,
        passwordHash,
        data.role,
        data.fullName.trim(),
        avatarUrl,
        data.phone,
        data.city,
        coords.lat,
        coords.lng,
        data.language,
        data.theme
      );

    const userId = Number(userRes.lastInsertRowid);

    if (data.role === 'worker') {
      db.prepare(
        `INSERT INTO worker_profiles (user_id, preferred_locations_json) VALUES (?, ?)`
      ).run(userId, JSON.stringify([data.city]));
    } else {
      const compName = (data.companyName || '').trim() || `${data.fullName.trim()} Team`;
      db.prepare(
        `INSERT INTO employer_profiles (user_id, company_name, logo_url, industry, city, lat, lng)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(userId, compName, avatarUrl, data.industry || 'Hospitality', data.city, coords.lat, coords.lng);
    }

    db.prepare(
      `INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
       VALUES (?, 'welcome', ?, ?, ?, ?, ?)`
    ).run(
      userId,
      'Ласкаво просимо до ShiftFlex!',
      'Welcome to ShiftFlex!',
      data.role === 'worker'
        ? 'Заповніть профіль та відкрийте Shift Radar, щоб знайти першу зміну.'
        : 'Створіть профіль компанії та опублікуйте свою першу зміну за 60 секунд.',
      data.role === 'worker'
        ? 'Complete your profile and explore Shift Radar to land your first shift.'
        : 'Set up your company profile and post your first shift in 60 seconds.',
      data.role === 'worker' ? '/worker/profile' : '/employer/jobs/new'
    );

    db.prepare(
      `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details_json)
       VALUES (?, 'user_registered', 'user', ?, ?)`
    ).run(userId, String(userId), JSON.stringify({ role: data.role, city: data.city }));

    db.exec('COMMIT;');

    const userPayload = buildUserPayload(db, userId);
    const token = signAuthToken(userPayload);
    return res.status(201).json({ token, user: userPayload });
  } catch (err) {
    db.exec('ROLLBACK;');
    console.error(err);
    return res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid credentials format' });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const db = getDb();
  const user = db.prepare('SELECT id, password_hash, is_banned FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (user.is_banned) {
    return res.status(403).json({ error: 'Account is suspended' });
  }

  const userPayload = buildUserPayload(db, user.id);
  const token = signAuthToken(userPayload);
  return res.json({ token, user: userPayload });
});

router.get('/me', requireAuth, (req, res) => {
  const db = getDb();
  const user = buildUserPayload(db, req.user.id);
  return res.json({ user });
});

router.patch('/preferences', requireAuth, (req, res) => {
  const schema = z.object({
    language: z.enum(['uk', 'en']).optional(),
    theme: z.enum(['dark', 'light']).optional(),
    city: z.string().min(2).max(60).optional(),
    district: z.string().max(60).optional(),
    lat: z.number().optional(),
    lng: z.number().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid preferences' });
  }
  const db = getDb();
  const d = parsed.data;
  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  db.prepare(
    `UPDATE users SET language = ?, theme = ?, city = ?, district = ?, lat = ?, lng = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    d.language ?? current.language,
    d.theme ?? current.theme,
    d.city ?? current.city,
    d.district ?? current.district,
    d.lat ?? current.lat,
    d.lng ?? current.lng,
    req.user.id
  );
  return res.json({ user: buildUserPayload(db, req.user.id) });
});

router.patch('/password', requireAuth, (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6).max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid password payload' });
  }
  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    hashPassword(parsed.data.newPassword),
    req.user.id
  );
  return res.json({ ok: true });
});

export default router;
