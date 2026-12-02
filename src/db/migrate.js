import { getDb } from './connection.js';

const MIGRATIONS = [
  {
    version: 1,
    name: 'initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('worker', 'employer', 'admin')),
        full_name TEXT NOT NULL,
        avatar_url TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        city TEXT DEFAULT 'Kyiv',
        district TEXT DEFAULT '',
        lat REAL,
        lng REAL,
        language TEXT NOT NULL DEFAULT 'uk' CHECK (language IN ('uk', 'en')),
        theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
        is_verified INTEGER NOT NULL DEFAULT 0,
        is_banned INTEGER NOT NULL DEFAULT 0,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS worker_profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        headline TEXT DEFAULT '',
        bio TEXT DEFAULT '',
        skills_json TEXT NOT NULL DEFAULT '[]',
        preferred_categories_json TEXT NOT NULL DEFAULT '[]',
        preferred_locations_json TEXT NOT NULL DEFAULT '[]',
        experience_years REAL NOT NULL DEFAULT 0,
        experience_summary TEXT DEFAULT '',
        desired_hourly_rate INTEGER NOT NULL DEFAULT 150,
        work_schedule_prefs_json TEXT NOT NULL DEFAULT '["day","evening","weekend"]',
        availability_json TEXT NOT NULL DEFAULT '{}',
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        streak_days INTEGER NOT NULL DEFAULT 0,
        completed_shifts_count INTEGER NOT NULL DEFAULT 0,
        rating_avg REAL NOT NULL DEFAULT 0,
        rating_count INTEGER NOT NULL DEFAULT 0,
        leaderboard_visible INTEGER NOT NULL DEFAULT 1,
        show_real_name_on_leaderboard INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS employer_profiles (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        company_name TEXT NOT NULL,
        logo_url TEXT DEFAULT '',
        industry TEXT DEFAULT 'Hospitality',
        description TEXT DEFAULT '',
        website TEXT DEFAULT '',
        city TEXT DEFAULT 'Kyiv',
        address TEXT DEFAULT '',
        lat REAL,
        lng REAL,
        subscription_plan TEXT NOT NULL DEFAULT 'free' CHECK (subscription_plan IN ('free', 'business')),
        subscription_status TEXT NOT NULL DEFAULT 'active' CHECK (subscription_status IN ('active', 'canceled', 'past_due')),
        subscription_expires_at TEXT,
        rating_avg REAL NOT NULL DEFAULT 0,
        rating_count INTEGER NOT NULL DEFAULT 0,
        verified_business INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        employer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        title_uk TEXT DEFAULT '',
        description TEXT NOT NULL,
        description_uk TEXT DEFAULT '',
        category TEXT NOT NULL,
        city TEXT NOT NULL,
        district TEXT DEFAULT '',
        address TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        shift_date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        duration_hours REAL NOT NULL,
        schedule_type TEXT NOT NULL DEFAULT 'day' CHECK (schedule_type IN ('morning', 'day', 'evening', 'night', 'flexible')),
        pay_amount INTEGER NOT NULL,
        pay_per_hour INTEGER NOT NULL,
        positions_total INTEGER NOT NULL DEFAULT 1,
        positions_filled INTEGER NOT NULL DEFAULT 0,
        experience_required TEXT NOT NULL DEFAULT 'none' CHECK (experience_required IN ('none', 'basic', 'experienced')),
        requirements_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'closed', 'moderated')),
        is_promoted INTEGER NOT NULL DEFAULT 0,
        promoted_until TEXT,
        is_demo INTEGER NOT NULL DEFAULT 0,
        views_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_jobs_status_city ON jobs(status, city);
      CREATE INDEX IF NOT EXISTS idx_jobs_category ON jobs(category);
      CREATE INDEX IF NOT EXISTS idx_jobs_employer ON jobs(employer_id);

      CREATE TABLE IF NOT EXISTS saved_jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        worker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(worker_id, job_id)
      );

      CREATE TABLE IF NOT EXISTS search_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        query TEXT DEFAULT '',
        filters_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        worker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        cover_note TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'accepted', 'rejected', 'upcoming', 'in_progress', 'completed', 'withdrawn')),
        worker_checked_in_at TEXT,
        completed_at TEXT,
        xp_awarded INTEGER NOT NULL DEFAULT 0,
        commission_fee_uah INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(job_id, worker_id)
      );

      CREATE INDEX IF NOT EXISTS idx_apps_worker ON applications(worker_id);
      CREATE INDEX IF NOT EXISTS idx_apps_job ON applications(job_id);

      CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
        worker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        employer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(job_id, worker_id, employer_id)
      );

      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        body TEXT NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        title_uk TEXT NOT NULL,
        title_en TEXT NOT NULL,
        body_uk TEXT NOT NULL,
        body_en TEXT NOT NULL,
        link TEXT DEFAULT '',
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        reviewee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(application_id, reviewer_id)
      );

      CREATE TABLE IF NOT EXISTS achievements (
        code TEXT PRIMARY KEY,
        title_uk TEXT NOT NULL,
        title_en TEXT NOT NULL,
        description_uk TEXT NOT NULL,
        description_en TEXT NOT NULL,
        icon TEXT NOT NULL,
        xp_reward INTEGER NOT NULL DEFAULT 50,
        tier TEXT NOT NULL DEFAULT 'bronze' CHECK (tier IN ('bronze', 'silver', 'gold', 'lime'))
      );

      CREATE TABLE IF NOT EXISTS user_achievements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        achievement_code TEXT NOT NULL REFERENCES achievements(code) ON DELETE CASCADE,
        unlocked_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(user_id, achievement_code)
      );

      CREATE TABLE IF NOT EXISTS platform_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK (type IN ('promoted_job', 'business_subscription', 'hiring_commission')),
        reference_id TEXT DEFAULT '',
        amount_uah INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'UAH',
        status TEXT NOT NULL DEFAULT 'test_succeeded' CHECK (status IN ('test_succeeded', 'pending', 'failed', 'refunded')),
        provider TEXT NOT NULL DEFAULT 'test_sandbox',
        description_uk TEXT NOT NULL,
        description_en TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        target_type TEXT NOT NULL CHECK (target_type IN ('job', 'user', 'review')),
        target_id INTEGER NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
        admin_note TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS sponsored_partners (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category_uk TEXT NOT NULL,
        category_en TEXT NOT NULL,
        headline_uk TEXT NOT NULL,
        headline_en TEXT NOT NULL,
        offer_uk TEXT NOT NULL,
        offer_en TEXT NOT NULL,
        cta_url TEXT NOT NULL,
        badge_text TEXT NOT NULL DEFAULT 'PARTNER',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT DEFAULT '',
        details_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
];

export function runMigrations(db = getDb()) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set(
    db.prepare('SELECT version FROM migrations').all().map((row) => row.version)
  );

  for (const migration of MIGRATIONS) {
    if (!applied.has(migration.version)) {
      db.exec('BEGIN;');
      try {
        db.exec(migration.sql);
        db.prepare('INSERT INTO migrations (version, name) VALUES (?, ?)').run(
          migration.version,
          migration.name
        );
        db.exec('COMMIT;');
        console.log(`[Migrate] Applied v${migration.version}: ${migration.name}`);
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      }
    }
  }
}

if (process.argv[1] && process.argv[1].endsWith('migrate.js')) {
  runMigrations();
  console.log('[Migrate] Done.');
}
