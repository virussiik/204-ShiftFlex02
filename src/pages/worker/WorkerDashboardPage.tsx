import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Star,
  Trophy,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { JobCard } from '../../components/ui/JobCard';
import { ShiftProgressStepper } from '../../components/ui/ShiftProgressStepper';
import { DashboardSkeleton } from '../../components/ui/Skeletons';
import { useApp } from '../../context/AppContext';
import { Application, Job } from '../../types';

interface WorkerDashboardResponse {
  stats: {
    totalApplications: number;
    activeCount: number;
    completedShifts: number;
    totalEarnedUah: number;
    savedCount: number;
    ratingAvg: number;
    streakDays: number;
  };
  levelInfo: {
    level: number;
    title_uk: string;
    title_en: string;
    xp: number;
    nextLevelXp: number;
    progressPercent: number;
  };
  activeApplications: Application[];
  completedHistory: Application[];
  smartMatches: Job[];
  notifications: any[];
}

export function WorkerDashboardPage() {
  const { user, language, t } = useApp();
  const [data, setData] = useState<WorkerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<WorkerDashboardResponse>('/worker/dashboard')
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Quick Links */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#5D8700] dark:text-[#C8F169]">
            {t.worker.dashboardTitle}
          </span>
          <h1 className="text-3xl font-display font-extrabold mt-0.5">
            {t.worker.welcomeBack} {user?.full_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/jobs" className="sf-btn-lime px-4 py-2.5 rounded-xl text-xs font-bold">
            {t.nav.findShifts}
          </Link>
          <Link to="/worker/applications" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169]">
            {t.nav.applications}
          </Link>
          <Link to="/worker/profile" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169] inline-flex items-center gap-1.5">
            <UserIcon className="w-3.5 h-3.5" /> {t.nav.profile}
          </Link>
          <Link to="/worker/quests" className="sf-elevated border px-4 py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169] inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" /> {t.nav.quests}
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.worker.earnedTotal}</span>
            <Wallet className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169]">
            {data.stats.totalEarnedUah} {t.common.uah}
          </div>
        </div>

        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.worker.activeApps}</span>
            <Briefcase className="w-4 h-4 text-sky-400" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.activeCount}</div>
        </div>

        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.worker.completedCount}</span>
            <CheckCircle2 className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.completedShifts}</div>
        </div>

        <div className="sf-surface rounded-2xl p-5 space-y-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.worker.savedCount}</span>
            <Bookmark className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-mono-num text-2xl font-extrabold">{data.stats.savedCount}</div>
        </div>
      </div>

      {/* Active Lifecycle + Shift Quests Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 sf-surface rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-bold">{t.worker.activeLifecycle}</h2>
            <Link to="/worker/applications" className="text-xs font-bold text-[#5D8700] dark:text-[#C8F169] hover:underline">
              {t.nav.applications} →
            </Link>
          </div>

          {data.activeApplications.length === 0 ? (
            <div className="sf-elevated rounded-2xl p-8 text-center space-y-2">
              <Clock className="w-8 h-8 mx-auto text-[var(--text-muted)]" />
              <p className="text-sm text-[var(--text-secondary)]">
                {language === 'uk' ? 'Немає активних заявок. Знайдіть свою наступну зміну!' : 'No active applications yet. Find your next shift!'}
              </p>
              <Link to="/jobs" className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-block mt-1">
                {t.nav.findShifts}
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {data.activeApplications.map((app) => (
                <div key={app.id} className="sf-elevated rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link to={`/jobs/${app.job_id}`} className="font-display font-bold text-sm hover:underline">
                        {language === 'uk' ? app.title_uk || app.title : app.title}
                      </Link>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {app.company_name} · {app.shift_date} ({app.start_time}–{app.end_time})
                      </div>
                    </div>
                    <span className="font-mono-num font-bold text-sm text-[#5D8700] dark:text-[#C8F169]">
                      {app.pay_amount} {t.common.uah}
                    </span>
                  </div>
                  <ShiftProgressStepper status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Shift Quests Widget */}
        <div className="sf-surface rounded-3xl p-6 space-y-4 border border-[var(--border-strong)] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#5D8700] dark:text-[#C8F169]">
                <Trophy className="w-4 h-4" /> Shift Quests
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {data.stats.ratingAvg ? data.stats.ratingAvg.toFixed(1) : 'New'}
              </span>
            </div>

            <div>
              <div className="text-2xl font-display font-extrabold">
                {t.quests.level} {data.levelInfo.level}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                {language === 'uk' ? data.levelInfo.title_uk : data.levelInfo.title_en}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono-num">
                <span>{data.levelInfo.xp} XP</span>
                <span className="text-[var(--text-muted)]">{data.levelInfo.nextLevelXp} XP</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full bg-[#C8F169] rounded-full transition-all duration-700"
                  style={{ width: `${data.levelInfo.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="sf-elevated rounded-2xl p-3.5 text-xs space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                {t.worker.calendarTitle}
              </div>
              <p className="text-[var(--text-muted)]">
                {language === 'uk'
                  ? 'Оновлюйте дні доступності, щоб отримувати точніший Smart Match.'
                  : 'Keep your availability calendar updated for sharper Smart Match scores.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link to="/worker/quests" className="sf-btn-lime py-2.5 rounded-xl text-xs text-center">
              {t.nav.quests}
            </Link>
            <Link to="/worker/profile" className="sf-elevated border py-2.5 rounded-xl text-xs font-bold text-center hover:border-[#C8F169]">
              {t.worker.calendarTitle.split(' ')[0]}
            </Link>
          </div>
        </div>
      </div>

      {/* Smart Match Recommendations */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
            {t.worker.recommendedForYou}
          </h2>
          <Link to="/jobs?sort=recommended" className="text-xs font-bold text-[#5D8700] dark:text-[#C8F169] hover:underline">
            {t.home.viewAllShifts}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.smartMatches.map((job, idx) => (
            <JobCard key={job.id} job={job} index={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}
