import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  Flame,
  PlusCircle,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { DashboardSkeleton } from '../../components/ui/Skeletons';
import { useApp } from '../../context/AppContext';

export function EmployerDashboardPage() {
  const { language, t } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/employer/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <DashboardSkeleton />
      </div>
    );
  }

  const maxActivity = Math.max(1, ...data.activitySeries.map((d: any) => d.applications));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={data.profile?.logo_url || 'https://api.dicebear.com/9.x/shapes/svg?seed=Company'}
            alt={data.profile?.company_name}
            className="w-12 h-12 rounded-2xl object-cover sf-elevated border border-[var(--border-strong)]"
          />
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#5D8700] dark:text-[#C8F169]">
              {t.employer.dashboardTitle}
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold">
              {data.profile?.company_name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/employer/jobs/new" className="sf-btn-lime px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4" /> {t.employer.postNewShift}
          </Link>
          <Link to="/employer/jobs" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169]">
            {t.employer.manageListings}
          </Link>
          <Link to="/employer/profile" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169] inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> {t.employer.companyProfileTitle}
          </Link>
          <Link to="/employer/billing" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169] inline-flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" /> {t.nav.billing}
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.employer.activeVacancies}</span>
            <Briefcase className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.activeVacancies}</div>
        </div>
        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.employer.totalApplications}</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.totalApplications}</div>
        </div>
        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.employer.acceptedCandidates}</span>
            <UserCheck className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169]">
            {data.stats.acceptedCandidates}
          </div>
        </div>
        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.employer.completedShifts}</span>
            <CheckCircle2 className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.completedShifts}</div>
        </div>
      </div>

      {/* Hiring Activity Chart + Quick Plan Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 sf-surface rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.employer.hiringActivity}
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              {language === 'uk' ? 'Заявки vs Прийняті' : 'Applications vs Accepted'}
            </span>
          </div>

          <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-4">
            {data.activitySeries.map((day: any) => {
              const pct = Math.round((day.applications / maxActivity) * 100);
              const accPct = Math.round((day.accepted / maxActivity) * 100);
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full max-w-[44px] h-full flex items-end justify-center gap-1">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(8, pct)}%` }}
                      transition={{ duration: 0.6 }}
                      className="w-4 rounded-t-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]"
                      title={`${day.applications} applications`}
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(4, accPct)}%` }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                      className="w-4 rounded-t-md bg-[#C8F169]"
                      title={`${day.accepted} accepted`}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] text-[var(--text-muted)]">{day.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sf-surface rounded-3xl p-6 space-y-4 flex flex-col justify-between border border-[var(--border-strong)]">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
              <Flame className="w-3.5 h-3.5" />
              {data.profile?.subscription_plan === 'business' ? t.billing.businessPlan : t.billing.freePlan}
            </div>
            <h3 className="text-xl font-display font-bold">{t.employer.quickActions}</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {language === 'uk'
                ? 'Просувайте термінові зміни на Shift Radar або оновіть тариф до Business.'
                : 'Boost urgent shifts on Shift Radar or manage your ShiftFlex Business plan.'}
            </p>
          </div>
          <div className="space-y-2">
            <Link to="/employer/jobs/new" className="sf-btn-lime block text-center py-2.5 rounded-xl text-xs">
              + {t.employer.postNewShift}
            </Link>
            <Link to="/employer/billing" className="sf-elevated border hover:border-[#C8F169] block text-center py-2.5 rounded-xl text-xs font-bold">
              {t.nav.billing}
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Applicants */}
      <div className="sf-surface rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">{t.employer.applicantsTitle}</h2>
          <Link to="/employer/jobs" className="text-xs font-bold text-[#5D8700] dark:text-[#C8F169] hover:underline">
            {t.employer.manageListings} →
          </Link>
        </div>

        {data.recentApplicants.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
            {language === 'uk' ? 'Поки що немає заявок від кандидатів.' : 'No candidate applications yet.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.recentApplicants.map((app: any) => (
              <Link
                key={app.id}
                to={`/employer/jobs/${app.job_id}/applicants`}
                className="sf-elevated rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-[#C8F169] border transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={app.worker_avatar || `https://api.dicebear.com/9.x/notionists/svg?seed=${app.worker_id}`}
                    alt={app.worker_name}
                    className="w-10 h-10 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{app.worker_name}</div>
                    <div className="text-xs text-[var(--text-muted)] truncate">
                      {language === 'uk' ? app.title_uk || app.title : app.title}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] shrink-0">
                  {t.statuses[app.status as keyof typeof t.statuses] || app.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
