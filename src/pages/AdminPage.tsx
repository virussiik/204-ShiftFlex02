import { useEffect, useState } from 'react';
import { Activity, DollarSign, Flag, Shield, Users, Briefcase } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';

export function AdminPage() {
  const { language, t, pushToast } = useApp();
  const [tab, setTab] = useState<'overview' | 'users' | 'jobs' | 'reports' | 'pricing' | 'partners'>('overview');

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [pricingForm, setPricingForm] = useState({
    promoted_job_price_uah: 99,
    business_plan_price_uah: 499,
    hiring_commission_percent: 7,
    hiring_commission_flat_uah: 0,
    maintenance_mode: false,
  });

  const loadAll = async () => {
    try {
      const [ov, us, jb, rp, pt] = await Promise.all([
        apiRequest<any>('/admin/overview'),
        apiRequest<{ users: any[] }>('/admin/users'),
        apiRequest<{ jobs: any[] }>('/admin/jobs'),
        apiRequest<{ reports: any[] }>('/admin/reports'),
        apiRequest<{ partners: any[] }>('/admin/partners'),
      ]);
      setOverview(ov);
      setPricingForm(ov.settings);
      setUsers(us.users);
      setJobs(jb.jobs);
      setReports(rp.reports);
      setPartners(pt.partners);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateUser = async (id: number, body: Record<string, any>) => {
    await apiRequest(`/admin/users/${id}`, { method: 'PATCH', body });
    pushToast(t.settings.savedSuccess, 'success');
    loadAll();
  };

  const updateJob = async (id: number, body: Record<string, any>) => {
    await apiRequest(`/admin/jobs/${id}`, { method: 'PATCH', body });
    pushToast(t.settings.savedSuccess, 'success');
    loadAll();
  };

  const updateReport = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiRequest(`/admin/reports/${id}`, { method: 'PATCH', body: { status } });
    pushToast(t.settings.savedSuccess, 'success');
    loadAll();
  };

  const savePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/settings', {
      method: 'PUT',
      body: {
        promoted_job_price_uah: Number(pricingForm.promoted_job_price_uah),
        business_plan_price_uah: Number(pricingForm.business_plan_price_uah),
        hiring_commission_percent: Number(pricingForm.hiring_commission_percent),
        hiring_commission_flat_uah: Number(pricingForm.hiring_commission_flat_uah),
        maintenance_mode: Boolean(pricingForm.maintenance_mode),
      },
    });
    pushToast(t.settings.savedSuccess, 'success');
    loadAll();
  };

  const togglePartner = async (id: number, isActive: boolean) => {
    await apiRequest(`/admin/partners/${id}`, { method: 'PATCH', body: { is_active: isActive } });
    loadAll();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#5D8700] dark:text-[#C8F169] inline-flex items-center gap-1.5">
            <Shield className="w-4 h-4" /> RBAC Protected
          </span>
          <h1 className="text-3xl font-display font-extrabold">{t.admin.title}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{t.admin.subtitle}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['overview', t.admin.tabOverview],
            ['users', t.admin.tabUsers],
            ['jobs', t.admin.tabJobs],
            ['reports', `${t.admin.tabReports} (${reports.filter((r) => r.status === 'open').length})`],
            ['pricing', t.admin.tabPricing],
            ['partners', t.admin.tabPartners],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
              tab === k
                ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]'
                : 'sf-surface hover:border-[var(--border-strong)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sf-surface rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
                <span>{t.admin.tabUsers}</span> <Users className="w-4 h-4" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold mt-1">{overview.stats.usersTotal}</div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {overview.stats.workersTotal} workers · {overview.stats.employersTotal} employers
              </div>
            </div>
            <div className="sf-surface rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
                <span>{t.admin.tabJobs}</span> <Briefcase className="w-4 h-4" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold mt-1">{overview.stats.jobsOpen}</div>
              <div className="text-[11px] text-[var(--text-muted)]">of {overview.stats.jobsTotal} total</div>
            </div>
            <div className="sf-surface rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
                <span>Completed Shifts</span> <Activity className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold mt-1">{overview.stats.completedShifts}</div>
              <div className="text-[11px] text-[var(--text-muted)]">{overview.stats.appsTotal} applications</div>
            </div>
            <div className="sf-surface rounded-2xl p-5">
              <div className="text-xs text-[var(--text-muted)] flex items-center justify-between">
                <span>Ledger (Test)</span> <DollarSign className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169] mt-1">
                {overview.stats.revenueTotalUah} {t.common.uah}
              </div>
            </div>
          </div>

          <div className="sf-surface rounded-3xl p-6 space-y-3">
            <h2 className="text-lg font-display font-bold">Audit Activity Log</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
              {overview.recentLogs.map((log: any) => (
                <div key={log.id} className="sf-elevated rounded-xl p-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-[#5D8700] dark:text-[#C8F169]">{log.action}</span>{' '}
                    <span className="text-[var(--text-secondary)]">
                      ({log.entity_type} #{log.entity_id}) — {log.actor_email || 'system'}
                    </span>
                  </div>
                  <span className="font-mono-num text-[var(--text-muted)] shrink-0">{log.created_at}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="sf-surface rounded-3xl p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Name / Company</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">City</th>
                <th className="py-2.5 pr-4">Plan / Lvl</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b last:border-0">
                  <td className="py-3 pr-4">
                    <div className="font-bold">{u.full_name}</div>
                    <div className="text-[var(--text-muted)]">{u.email} {u.company_name ? `· ${u.company_name}` : ''}</div>
                  </td>
                  <td className="py-3 pr-4 uppercase font-bold">{u.role}</td>
                  <td className="py-3 pr-4">{u.city}</td>
                  <td className="py-3 pr-4 font-mono-num">
                    {u.role === 'employer' ? u.subscription_plan : u.role === 'worker' ? `Lvl ${u.level} (${u.xp} XP)` : 'Admin'}
                  </td>
                  <td className="py-3 text-right space-x-2">
                    {u.role === 'employer' && !u.verified_business && (
                      <button
                        onClick={() => updateUser(u.id, { verified_business: true })}
                        className="px-2.5 py-1 rounded-lg bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] font-bold"
                      >
                        {t.admin.verifyBusiness}
                      </button>
                    )}
                    {u.role === 'employer' && (
                      <button
                        onClick={() =>
                          updateUser(u.id, { subscription_plan: u.subscription_plan === 'business' ? 'free' : 'business' })
                        }
                        className="px-2.5 py-1 rounded-lg sf-elevated font-bold"
                      >
                        {u.subscription_plan === 'business' ? 'Set Free' : 'Grant Business'}
                      </button>
                    )}
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => updateUser(u.id, { is_banned: !u.is_banned })}
                        className={`px-2.5 py-1 rounded-lg font-bold ${
                          u.is_banned ? 'bg-[#C8F169] text-[#090D04]' : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {u.is_banned ? t.admin.unbanUser : t.admin.banUser}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'jobs' && (
        <div className="sf-surface rounded-3xl p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Shift</th>
                <th className="py-2.5 pr-4">Employer</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Pay</th>
                <th className="py-2.5 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id} className="border-b last:border-0">
                  <td className="py-3 pr-4">
                    <div className="font-bold">{language === 'uk' ? j.title_uk || j.title : j.title}</div>
                    <div className="text-[var(--text-muted)]">{j.city} · {j.shift_date} {j.is_demo ? '· DEMO' : ''}</div>
                  </td>
                  <td className="py-3 pr-4">{j.company_name}</td>
                  <td className="py-3 pr-4 font-bold">{j.status}</td>
                  <td className="py-3 pr-4 font-mono-num">{j.pay_amount} {t.common.uah}</td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      onClick={() => updateJob(j.id, { is_promoted: !j.is_promoted })}
                      className="px-2.5 py-1 rounded-lg sf-elevated font-bold"
                    >
                      {j.is_promoted ? 'Unpromote' : 'Promote'}
                    </button>
                    <button
                      onClick={() => updateJob(j.id, { status: j.status === 'moderated' ? 'open' : 'moderated' })}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold"
                    >
                      {j.status === 'moderated' ? t.admin.openJob : t.admin.moderateJob}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div className="sf-surface rounded-3xl p-6 space-y-3">
          {reports.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No reports submitted.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="sf-elevated rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    <Flag className="w-3.5 h-3.5 text-rose-500" />
                    {r.target_type} #{r.target_id} — <span className="uppercase">{r.status}</span>
                  </div>
                  <p className="text-sm">{r.reason}</p>
                  <div className="text-[var(--text-muted)]">Reporter: {r.reporter_name} ({r.reporter_email})</div>
                </div>
                {r.status === 'open' && (
                  <div className="flex gap-2">
                    <button onClick={() => updateReport(r.id, 'resolved')} className="sf-btn-lime px-3 py-1.5 rounded-lg">
                      {t.admin.resolveReport}
                    </button>
                    <button onClick={() => updateReport(r.id, 'dismissed')} className="sf-surface px-3 py-1.5 rounded-lg font-bold">
                      {t.admin.dismissReport}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'pricing' && (
        <form onSubmit={savePricing} className="sf-surface rounded-3xl p-6 max-w-2xl space-y-4">
          <h2 className="text-lg font-display font-bold">{t.admin.tabPricing}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Promoted Job Price (UAH)
              </label>
              <input
                type="number"
                value={pricingForm.promoted_job_price_uah}
                onChange={(e) => setPricingForm({ ...pricingForm, promoted_job_price_uah: Number(e.target.value) })}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                ShiftFlex Business Price (UAH/mo)
              </label>
              <input
                type="number"
                value={pricingForm.business_plan_price_uah}
                onChange={(e) => setPricingForm({ ...pricingForm, business_plan_price_uah: Number(e.target.value) })}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Hiring Commission (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={pricingForm.hiring_commission_percent}
                onChange={(e) => setPricingForm({ ...pricingForm, hiring_commission_percent: Number(e.target.value) })}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                Flat Commission (UAH)
              </label>
              <input
                type="number"
                value={pricingForm.hiring_commission_flat_uah}
                onChange={(e) => setPricingForm({ ...pricingForm, hiring_commission_flat_uah: Number(e.target.value) })}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
          </div>
          <button type="submit" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm">
            {t.admin.savePricing}
          </button>
        </form>
      )}

      {tab === 'partners' && (
        <div className="sf-surface rounded-3xl p-6 space-y-3">
          {partners.map((p) => (
            <div key={p.id} className="sf-elevated rounded-2xl p-4 flex items-center justify-between gap-4 text-xs">
              <div>
                <div className="font-bold text-sm">{p.name} — {language === 'uk' ? p.headline_uk : p.headline_en}</div>
                <div className="text-[var(--text-muted)]">{language === 'uk' ? p.offer_uk : p.offer_en}</div>
              </div>
              <button
                onClick={() => togglePartner(p.id, !p.is_active)}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  p.is_active ? 'bg-[#C8F169] text-[#090D04]' : 'sf-surface text-[var(--text-muted)]'
                }`}
              >
                {p.is_active ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
