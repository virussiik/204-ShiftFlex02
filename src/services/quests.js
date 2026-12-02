export const LEVEL_THRESHOLDS = [
  { level: 1, minXp: 0, title_uk: 'Новачок', title_en: 'Starter' },
  { level: 2, minXp: 150, title_uk: 'Активатор', title_en: 'Activator' },
  { level: 3, minXp: 350, title_uk: 'Профі Змін', title_en: 'Shift Pro' },
  { level: 4, minXp: 650, title_uk: 'Флекс-Майстер', title_en: 'Flex Master' },
  { level: 5, minXp: 1000, title_uk: 'Еліта Радару', title_en: 'Radar Elite' },
  { level: 6, minXp: 1500, title_uk: 'Легенда ShiftFlex', title_en: 'ShiftFlex Legend' },
];

export function computeLevelInfo(xp) {
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1];
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] || null;
    }
  }
  const xpIntoLevel = xp - current.minXp;
  const xpSpan = next ? next.minXp - current.minXp : 1;
  const progressPercent = next ? Math.min(100, Math.round((xpIntoLevel / xpSpan) * 100)) : 100;

  return {
    level: current.level,
    title_uk: current.title_uk,
    title_en: current.title_en,
    xp,
    currentLevelMinXp: current.minXp,
    nextLevelXp: next ? next.minXp : current.minXp,
    progressPercent,
  };
}

function parseArray(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Evaluates real DB records (completed shifts, reviews, profile completeness, messages)
 * and unlocks any earned achievements + awards XP once per achievement.
 */
export function evaluateAndUnlockAchievements(db, workerId) {
  const profile = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(workerId);
  if (!profile) return [];

  const completedApps = db
    .prepare(`
      SELECT a.id, a.completed_at, j.start_time, j.end_time, j.schedule_type
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      WHERE a.worker_id = ? AND a.status = 'completed'
    `)
    .all(workerId);

  const msgCount = db
    .prepare('SELECT COUNT(*) AS cnt FROM messages WHERE sender_id = ?')
    .get(workerId).cnt;

  const unlockedRows = db
    .prepare('SELECT achievement_code FROM user_achievements WHERE user_id = ?')
    .all(workerId);
  const alreadyUnlocked = new Set(unlockedRows.map((r) => r.achievement_code));

  const skills = parseArray(profile.skills_json);
  const cats = parseArray(profile.preferred_categories_json);

  const checks = {
    first_shift: completedApps.length >= 1,
    early_bird: completedApps.some((a) => {
      const hour = Number((a.start_time || '12:00').split(':')[0]);
      return hour < 9 || a.schedule_type === 'morning';
    }),
    night_owl: completedApps.some((a) => {
      const endHour = Number((a.end_time || '18:00').split(':')[0]);
      const startHour = Number((a.start_time || '12:00').split(':')[0]);
      return startHour >= 18 || endHour >= 20 || endHour < 6 || a.schedule_type === 'night';
    }),
    five_shifts: completedApps.length >= 5,
    ten_shifts: completedApps.length >= 10,
    reliable_worker: profile.rating_count >= 3 && profile.rating_avg >= 4.8,
    profile_pro: skills.length >= 2 && cats.length >= 1 && Boolean(profile.bio && profile.bio.trim().length > 10),
    quick_responder: msgCount >= 3,
  };

  const newlyUnlocked = [];
  const allDefs = db.prepare('SELECT * FROM achievements').all();
  const defMap = new Map(allDefs.map((d) => [d.code, d]));

  for (const [code, passed] of Object.entries(checks)) {
    if (passed && !alreadyUnlocked.has(code)) {
      const def = defMap.get(code);
      if (!def) continue;

      db.prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_code) VALUES (?, ?)').run(
        workerId,
        code
      );

      db.prepare('UPDATE worker_profiles SET xp = xp + ? WHERE user_id = ?').run(def.xp_reward, workerId);

      db.prepare(`
        INSERT INTO notifications (user_id, type, title_uk, title_en, body_uk, body_en, link)
        VALUES (?, 'achievement_unlocked', ?, ?, ?, ?, '/worker/quests')
      `).run(
        workerId,
        `Досягнення розблоковано: ${def.title_uk}!`,
        `Achievement Unlocked: ${def.title_en}!`,
        `+${def.xp_reward} XP нараховано за реальну активність на платформі.`,
        `+${def.xp_reward} XP awarded for your verified platform activity.`
      );

      newlyUnlocked.push(def);
    }
  }

  // Re-sync level based on updated XP
  const updated = db.prepare('SELECT xp FROM worker_profiles WHERE user_id = ?').get(workerId);
  const levelInfo = computeLevelInfo(updated.xp);
  db.prepare('UPDATE worker_profiles SET level = ? WHERE user_id = ?').run(levelInfo.level, workerId);

  return newlyUnlocked;
}

export function getWorkerQuestsSummary(db, workerId) {
  evaluateAndUnlockAchievements(db, workerId);

  const profile = db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(workerId);
  const levelInfo = computeLevelInfo(profile.xp);

  const allAchievements = db.prepare('SELECT * FROM achievements ORDER BY xp_reward ASC').all();
  const userAch = db
    .prepare('SELECT achievement_code, unlocked_at FROM user_achievements WHERE user_id = ?')
    .all(workerId);
  const unlockedMap = new Map(userAch.map((u) => [u.achievement_code, u.unlocked_at]));

  const achievements = allAchievements.map((a) => ({
    ...a,
    unlocked: unlockedMap.has(a.code),
    unlocked_at: unlockedMap.get(a.code) || null,
  }));

  // Real activity counts for Daily & Weekly Challenges
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoStr = weekAgo.toISOString().slice(0, 10);

  const appsToday = db
    .prepare("SELECT COUNT(*) AS cnt FROM applications WHERE worker_id = ? AND date(created_at) = ?")
    .get(workerId, todayStr).cnt;

  const savedToday = db
    .prepare("SELECT COUNT(*) AS cnt FROM saved_jobs WHERE worker_id = ? AND date(created_at) = ?")
    .get(workerId, todayStr).cnt;

  const msgsToday = db
    .prepare("SELECT COUNT(*) AS cnt FROM messages WHERE sender_id = ? AND date(created_at) = ?")
    .get(workerId, todayStr).cnt;

  const completedThisWeek = db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM applications WHERE worker_id = ? AND status = 'completed' AND date(completed_at) >= ?"
    )
    .get(workerId, weekAgoStr).cnt;

  const totalAppsThisWeek = db
    .prepare("SELECT COUNT(*) AS cnt FROM applications WHERE worker_id = ? AND date(created_at) >= ?")
    .get(workerId, weekAgoStr).cnt;

  const dailyChallenges = [
    {
      id: 'daily_apply',
      title_uk: 'Відгук дня',
      title_en: 'Daily Application',
      desc_uk: 'Подайте заявку на 1 зміну сьогодні',
      desc_en: 'Apply to at least 1 shift today',
      progress: Math.min(1, appsToday),
      target: 1,
      xp_reward: 35,
      completed: appsToday >= 1,
    },
    {
      id: 'daily_save',
      title_uk: 'Закладка на майбутнє',
      title_en: 'Radar Scout',
      desc_uk: 'Збережіть 1 цікаву зміну в обране сьогодні',
      desc_en: 'Bookmark 1 interesting shift today',
      progress: Math.min(1, savedToday),
      target: 1,
      xp_reward: 20,
      completed: savedToday >= 1,
    },
    {
      id: 'daily_msg',
      title_uk: 'Живий діалог',
      title_en: 'Active Communicator',
      desc_uk: 'Напишіть 1 повідомлення роботодавцю сьогодні',
      desc_en: 'Send 1 message to an employer today',
      progress: Math.min(1, msgsToday),
      target: 1,
      xp_reward: 25,
      completed: msgsToday >= 1,
    },
  ];

  const weeklyChallenges = [
    {
      id: 'weekly_complete_2',
      title_uk: 'Дві зміни за тиждень',
      title_en: 'Two-Shift Streak',
      desc_uk: 'Завершіть 2 зміни протягом останніх 7 днів',
      desc_en: 'Complete 2 shifts within the last 7 days',
      progress: Math.min(2, completedThisWeek),
      target: 2,
      xp_reward: 150,
      completed: completedThisWeek >= 2,
    },
    {
      id: 'weekly_apply_3',
      title_uk: 'Активний пошук',
      title_en: 'Momentum Builder',
      desc_uk: 'Подайте 3 заявки за цей тиждень',
      desc_en: 'Submit 3 shift applications this week',
      progress: Math.min(3, totalAppsThisWeek),
      target: 3,
      xp_reward: 80,
      completed: totalAppsThisWeek >= 3,
    },
  ];

  // Leaderboard respecting privacy controls
  const rawLeaders = db
    .prepare(`
      SELECT
        u.id,
        u.full_name,
        u.avatar_url,
        u.city,
        u.is_demo,
        wp.xp,
        wp.level,
        wp.completed_shifts_count,
        wp.rating_avg,
        wp.leaderboard_visible,
        wp.show_real_name_on_leaderboard
      FROM worker_profiles wp
      JOIN users u ON u.id = wp.user_id
      WHERE u.role = 'worker' AND u.is_banned = 0 AND (wp.leaderboard_visible = 1 OR u.id = ?)
      ORDER BY wp.xp DESC, wp.completed_shifts_count DESC
      LIMIT 15
    `)
    .all(workerId);

  const leaderboard = rawLeaders.map((row, idx) => {
    const isSelf = row.id === workerId;
    const displayName =
      isSelf || row.show_real_name_on_leaderboard
        ? row.full_name
        : `Flexer #${String(row.id).padStart(3, '0')}`;
    return {
      rank: idx + 1,
      user_id: row.id,
      display_name: displayName,
      avatar_url: row.show_real_name_on_leaderboard || isSelf ? row.avatar_url : '',
      city: row.city,
      xp: row.xp,
      level: row.level,
      completed_shifts_count: row.completed_shifts_count,
      rating_avg: row.rating_avg,
      is_self: isSelf,
      is_demo: Boolean(row.is_demo),
    };
  });

  return {
    levelInfo,
    stats: {
      completed_shifts_count: profile.completed_shifts_count,
      streak_days: profile.streak_days,
      rating_avg: profile.rating_avg,
      rating_count: profile.rating_count,
      leaderboard_visible: Boolean(profile.leaderboard_visible),
      show_real_name_on_leaderboard: Boolean(profile.show_real_name_on_leaderboard),
    },
    achievements,
    dailyChallenges,
    weeklyChallenges,
    leaderboard,
  };
}
