/**
 * Transparent rule-based Smart Match engine.
 * Evaluates each job against a worker's profile, preferences, availability,
 * desired hourly rate, and prior application categories.
 */

function parseJsonSafe(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function computeSmartMatch(job, workerUser, workerProfile, priorCategories = []) {
  if (!workerProfile) {
    return { score: 0, reasons: [], algorithm: 'rule_based' };
  }

  let score = 0;
  const reasons = [];

  const preferredCategories = parseJsonSafe(workerProfile.preferred_categories_json, []);
  const workerSkills = parseJsonSafe(workerProfile.skills_json, []).map((s) => s.toLowerCase());
  const preferredLocations = parseJsonSafe(workerProfile.preferred_locations_json, []).map((l) => l.toLowerCase());
  const schedulePrefs = parseJsonSafe(workerProfile.work_schedule_prefs_json, []);
  const availability = parseJsonSafe(workerProfile.availability_json, {});
  const jobReqs = parseJsonSafe(job.requirements_json, []).map((r) => r.toLowerCase());

  // 1. Category affinity (25 pts)
  if (preferredCategories.includes(job.category)) {
    score += 25;
    reasons.push({
      key: 'category',
      uk: `Збігається з обраною категорією`,
      en: `Matches preferred category`,
      points: 25,
    });
  }

  // 2. Skills overlap (up to 25 pts)
  const jobText = `${job.title} ${job.description} ${jobReqs.join(' ')}`.toLowerCase();
  const matchedSkills = workerSkills.filter((skill) => jobText.includes(skill) || jobReqs.some((r) => r.includes(skill) || skill.includes(r)));
  if (jobReqs.length === 0 && workerSkills.length > 0) {
    score += 15;
    reasons.push({
      key: 'skills_open',
      uk: `Не вимагає вузької спеціалізації`,
      en: `Open to your skill set`,
      points: 15,
    });
  } else if (matchedSkills.length > 0) {
    const skillPts = Math.min(25, Math.round((matchedSkills.length / Math.max(1, jobReqs.length)) * 25));
    score += skillPts;
    reasons.push({
      key: 'skills',
      uk: `Підходять навички (${matchedSkills.slice(0, 2).join(', ')})`,
      en: `Matches skills (${matchedSkills.slice(0, 2).join(', ')})`,
      points: skillPts,
    });
  }

  // 3. Location / City & District match (20 pts)
  const jobCity = (job.city || '').toLowerCase();
  const jobDistrict = (job.district || '').toLowerCase();
  const userCity = (workerUser?.city || '').toLowerCase();
  if (preferredLocations.includes(jobDistrict) && jobDistrict) {
    score += 20;
    reasons.push({
      key: 'district',
      uk: `У вашому районі: ${job.district}`,
      en: `In your preferred district: ${job.district}`,
      points: 20,
    });
  } else if (preferredLocations.includes(jobCity) || (userCity && userCity === jobCity)) {
    score += 16;
    reasons.push({
      key: 'city',
      uk: `У вашому місті: ${job.city}`,
      en: `In your city: ${job.city}`,
      points: 16,
    });
  }

  // 4. Availability / Schedule overlap (15 pts)
  const dateSlots = availability[job.shift_date];
  if (Array.isArray(dateSlots) && dateSlots.includes(job.schedule_type)) {
    score += 15;
    reasons.push({
      key: 'calendar',
      uk: `Вільні у вашому календарі на ${job.shift_date}`,
      en: `Fits your calendar on ${job.shift_date}`,
      points: 15,
    });
  } else if (schedulePrefs.includes(job.schedule_type)) {
    score += 11;
    reasons.push({
      key: 'schedule',
      uk: `Зручний графік (${job.schedule_type})`,
      en: `Fits your ${job.schedule_type} schedule`,
      points: 11,
    });
  }

  // 5. Desired payment fit (10 pts)
  const desiredRate = Number(workerProfile.desired_hourly_rate || 0);
  if (desiredRate <= 0 || job.pay_per_hour >= desiredRate) {
    score += 10;
    reasons.push({
      key: 'pay',
      uk: `Ставка ${job.pay_per_hour} ₴/год відповідає вашій цілі`,
      en: `${job.pay_per_hour} UAH/hr meets your target rate`,
      points: 10,
    });
  } else if (job.pay_per_hour >= desiredRate * 0.85) {
    score += 5;
  }

  // 6. Prior application history affinity (5 pts)
  if (priorCategories.includes(job.category)) {
    score += 5;
    reasons.push({
      key: 'history',
      uk: `Схожа на ваші попередні відгуки`,
      en: `Similar to your past applications`,
      points: 5,
    });
  }

  return {
    score: Math.min(100, score),
    reasons,
    algorithm: 'rule_based',
  };
}
