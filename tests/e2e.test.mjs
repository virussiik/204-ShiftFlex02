import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Point DB to an isolated temp SQLite file before importing app modules
const tmpDb = path.join(os.tmpdir(), `shiftflex-test-${Date.now()}.sqlite`);
process.env.DB_PATH = tmpDb;
process.env.JWT_SECRET = 'test-secret-key-for-automated-verification';
process.env.NODE_ENV = 'test';

const { getDb, closeDb } = await import('../src/db/connection.js');
const { runMigrations } = await import('../src/db/migrate.js');
const { seedDatabase } = await import('../src/db/seed.js');
const { createApp } = await import('../src/server.js');

const db = getDb();
runMigrations(db);
seedDatabase(db);

const app = createApp();
const server = app.listen(0);
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/api`;

async function api(route, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('Full ShiftFlex marketplace end-to-end journey', async () => {
  // 1. Register new Employer
  const empReg = await api('/auth/register', {
    method: 'POST',
    body: {
      email: 'test.employer@shiftflex.ua',
      password: 'Password123!',
      role: 'employer',
      fullName: 'Olena Employer',
      companyName: 'Kyiv Roasters Test',
      city: 'Kyiv',
    },
  });
  assert.equal(empReg.status, 201);
  const empToken = empReg.data.token;
  assert.ok(empToken);

  // 2. Employer posts a shift
  const shiftDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const jobCreate = await api('/jobs', {
    method: 'POST',
    token: empToken,
    body: {
      title: 'Evening Barista Helper',
      title_uk: 'Помічник баристи на вечір',
      description: 'Help prepare drinks and clean espresso bar at closing time.',
      description_uk: 'Допомога з напоями та закриттям кавʼярні.',
      category: 'hospitality',
      city: 'Kyiv',
      district: 'Podil',
      address: 'вул. Верхній Вал, 12',
      shift_date: shiftDate,
      start_time: '16:00',
      end_time: '22:00',
      pay_amount: 1500,
      positions_total: 2,
      experience_required: 'none',
      requirements: ['Barista', 'Customer Service'],
    },
  });
  assert.equal(jobCreate.status, 201);
  const createdJobId = jobCreate.data.job.id;
  assert.equal(jobCreate.data.job.pay_per_hour, 250);
  assert.equal(jobCreate.data.job.is_demo, false);

  // 3. Employer promotes the shift via test checkout
  const promoteRes = await api(`/jobs/${createdJobId}/promote`, {
    method: 'POST',
    token: empToken,
    body: { cardLast4: '4242' },
  });
  assert.equal(promoteRes.status, 200);
  assert.equal(promoteRes.data.price_uah, 99);

  // 4. Register new Worker
  const wrkReg = await api('/auth/register', {
    method: 'POST',
    body: {
      email: 'test.worker@shiftflex.ua',
      password: 'Password123!',
      role: 'worker',
      fullName: 'Danylo Worker',
      city: 'Kyiv',
    },
  });
  assert.equal(wrkReg.status, 201);
  const wrkToken = wrkReg.data.token;

  // 5. Worker updates profile (triggers Profile Pro achievement!)
  const profRes = await api('/worker/profile', {
    method: 'PUT',
    token: wrkToken,
    body: {
      headline: 'Barista & Student',
      bio: 'Reliable student with specialty coffee experience in Kyiv.',
      skills: ['Barista', 'Customer Service'],
      preferredCategories: ['hospitality'],
      preferredLocations: ['Kyiv', 'Podil'],
      desiredHourlyRate: 200,
    },
  });
  assert.equal(profRes.status, 200);
  assert.ok(profRes.data.newlyUnlocked.some((a) => a.code === 'profile_pro'));

  // 6. Worker searches & checks Smart Match score
  const searchRes = await api('/jobs?q=Barista&city=Kyiv', { token: wrkToken });
  assert.equal(searchRes.status, 200);
  const targetJob = searchRes.data.jobs.find((j) => j.id === createdJobId);
  assert.ok(targetJob);
  assert.ok(targetJob.smartMatch.score >= 50);

  // 7. Worker bookmarks & applies
  const saveRes = await api(`/worker/saved/${createdJobId}`, { method: 'POST', token: wrkToken });
  assert.equal(saveRes.status, 200);

  const applyRes = await api(`/jobs/${createdJobId}/apply`, {
    method: 'POST',
    token: wrkToken,
    body: { coverNote: 'Ready to work this evening shift!' },
  });
  assert.equal(applyRes.status, 201);
  const appId = applyRes.data.application.id;

  // 8. Employer reviews applicants and accepts worker
  const applicantsRes = await api(`/employer/jobs/${createdJobId}/applicants`, { token: empToken });
  assert.equal(applicantsRes.status, 200);
  assert.equal(applicantsRes.data.applicants.length, 1);

  const acceptRes = await api(`/applications/${appId}/status`, {
    method: 'PATCH',
    token: empToken,
    body: { action: 'accept' },
  });
  assert.equal(acceptRes.status, 200);
  assert.equal(acceptRes.data.application.status, 'accepted');

  // 9. Worker checks in -> in_progress
  const startRes = await api(`/applications/${appId}/status`, {
    method: 'PATCH',
    token: wrkToken,
    body: { action: 'start_shift' },
  });
  assert.equal(startRes.status, 200);
  assert.equal(startRes.data.application.status, 'in_progress');

  // 10. Employer completes shift -> awards XP, First Shift & Night Owl achievements, and employer commission
  const completeRes = await api(`/applications/${appId}/status`, {
    method: 'PATCH',
    token: empToken,
    body: { action: 'complete' },
  });
  assert.equal(completeRes.status, 200);
  assert.equal(completeRes.data.application.status, 'completed');
  assert.ok(completeRes.data.xpAwarded > 0);
  assert.ok(completeRes.data.newlyUnlocked.some((a) => a.code === 'first_shift'));
  assert.equal(completeRes.data.commissionFeeUah, Math.round(1500 * 0.07));

  // 11. Admin RBAC: Worker must be denied admin endpoints
  const forbiddenAdmin = await api('/admin/overview', { token: wrkToken });
  assert.equal(forbiddenAdmin.status, 403);

  // 12. Admin login & update platform pricing
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@shiftflex.ua', password: 'AdminShift2026!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const settingsUpdate = await api('/admin/settings', {
    method: 'PUT',
    token: adminToken,
    body: {
      promoted_job_price_uah: 129,
      business_plan_price_uah: 499,
      hiring_commission_percent: 8,
      hiring_commission_flat_uah: 0,
      maintenance_mode: false,
    },
  });
  assert.equal(settingsUpdate.status, 200);
  assert.equal(settingsUpdate.data.settings.promoted_job_price_uah, 129);
});

test.after(() => {
  server.close();
  closeDb();
  if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
});
