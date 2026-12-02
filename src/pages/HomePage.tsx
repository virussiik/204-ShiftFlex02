import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Coffee,
  Flame,
  Laptop,
  MapPin,
  Megaphone,
  Package,
  Radar,
  Search,
  ShoppingBag,
  Sparkles,
  Ticket,
  TrendingUp,
  Truck,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { JobCard } from '../components/ui/JobCard';
import { JobCardSkeleton } from '../components/ui/Skeletons';
import { useApp } from '../context/AppContext';
import { Job, JobCategory, PlatformPricing, SponsoredPartner } from '../types';

const CATEGORY_ICONS: Record<JobCategory, any> = {
  hospitality: Coffee,
  retail: ShoppingBag,
  logistics: Package,
  events: Ticket,
  delivery: Truck,
  tech_support: Laptop,
  marketing: Megaphone,
  cleaning: Sparkles,
};

interface OverviewResponse {
  stats: {
    openShiftsCount: number;
    employersCount: number;
    workersCount: number;
    completedShiftsCount: number;
  };
  featuredJobs: Job[];
  categories: { category: JobCategory; count: number }[];
  partners: SponsoredPartner[];
  pricing: PlatformPricing;
}

export function HomePage() {
  const { language, t, user, pushToast } = useApp();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [searchCity, setSearchCity] = useState('all');

  useEffect(() => {
    apiRequest<OverviewResponse>('/public/overview')
      .then(setOverview)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set('q', searchQ.trim());
    if (searchCity !== 'all') params.set('city', searchCity);
    navigate(`/jobs?${params.toString()}`);
  };

  const handleToggleSave = async (jobId: number, currentlySaved: boolean) => {
    if (!user) return;
    try {
      await apiRequest(`/worker/saved/${jobId}`, { method: currentlySaved ? 'DELETE' : 'POST' });
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              featuredJobs: prev.featuredJobs.map((j) =>
                j.id === jobId ? { ...j, isSaved: !currentlySaved } : j
              ),
            }
          : prev
      );
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  return (
    <div className="space-y-20 pb-12">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-14 sm:pt-16 sm:pb-20 sf-radar-grid border-b">
        {/* Ambient radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#C8F169]/14 blur-[130px]"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#C8F169]/18 text-[#4D7200] dark:text-[#C8F169] border border-[#C8F169]/40">
                <Zap className="w-3.5 h-3.5" />
                {t.home.heroPill}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight leading-[1.06]">
                {language === 'uk' ? (
                  <>
                    Твій час. Твої правила.{' '}
                    <span className="text-[#5D8700] dark:text-[#C8F169]">Твій підробіток.</span>
                  </>
                ) : (
                  <>
                    Your Time. Your Rules.{' '}
                    <span className="text-[#5D8700] dark:text-[#C8F169]">Your Shift.</span>
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                {t.home.heroDesc}
              </p>

              {/* Dual Audience CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/jobs"
                  className="sf-btn-lime px-6 py-3.5 rounded-xl text-sm sm:text-base inline-flex items-center gap-2"
                >
                  <Briefcase className="w-4 h-4" />
                  {t.home.ctaFindShift}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={user?.role === 'employer' ? '/employer/jobs/new' : '/auth?mode=register&role=employer'}
                  className="sf-surface px-6 py-3.5 rounded-xl text-sm sm:text-base font-bold inline-flex items-center gap-2 hover:border-[var(--border-strong)] transition-all"
                >
                  <Building2 className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
                  {t.home.ctaHireWorkers}
                </Link>
                <Link
                  to="/radar"
                  className="px-4 py-3.5 rounded-xl text-sm font-semibold text-[var(--text-secondary)] hover:text-[#5D8700] dark:hover:text-[#C8F169] inline-flex items-center gap-1.5"
                >
                  <Radar className="w-4 h-4" />
                  {t.nav.radar}
                </Link>
              </div>

              {/* Interactive Job Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="sf-surface rounded-2xl p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-xl"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3 py-2">
                  <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <input
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder={t.home.searchPlaceholder}
                    className="w-full bg-transparent text-sm focus:outline-none placeholder:text-[var(--text-muted)]"
                  />
                </div>
                <div className="h-px sm:h-7 sm:w-px bg-[var(--border-subtle)]" />
                <div className="flex items-center gap-2 px-3 py-2">
                  <MapPin className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <select
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
                    aria-label="City"
                  >
                    <option value="all" className="bg-[var(--bg-surface)]">{t.home.cityAll}</option>
                    <option value="Kyiv" className="bg-[var(--bg-surface)]">Kyiv / Київ</option>
                    <option value="Lviv" className="bg-[var(--bg-surface)]">Lviv / Львів</option>
                    <option value="Odesa" className="bg-[var(--bg-surface)]">Odesa / Одеса</option>
                    <option value="Kharkiv" className="bg-[var(--bg-surface)]">Kharkiv / Харків</option>
                    <option value="Dnipro" className="bg-[var(--bg-surface)]">Dnipro / Дніпро</option>
                  </select>
                </div>
                <button type="submit" className="sf-btn-lime px-5 py-3 rounded-xl text-sm shrink-0">
                  {t.home.searchBtn}
                </button>
              </form>
            </motion.div>

            {/* Right Hero Animated Bento Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5 space-y-4"
            >
              {/* Animated Mini Shift Radar Card */}
              <div className="sf-surface rounded-3xl p-5 relative overflow-hidden border border-[var(--border-strong)]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C8F169] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#C8F169]" />
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wider">SHIFT RADAR LIVE</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-[var(--text-muted)]">Kyiv • Lviv • Odesa</span>
                </div>

                {/* Stylized Radar Map Visual */}
                <div className="h-44 rounded-2xl sf-elevated sf-radar-grid relative overflow-hidden flex items-center justify-center">
                  <div className="w-32 h-32 rounded-full border border-[#C8F169]/30 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-full border border-[#C8F169]/50" />
                  </div>
                  {/* Floating live shift pins */}
                  <motion.div
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
                    className="absolute top-5 left-6 sf-surface px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-lg border-[#C8F169]/50"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#C8F169]" />
                    <span>Podil · 220 ₴/h</span>
                  </motion.div>
                  <motion.div
                    animate={{ y: [0, 6, 0] }}
                    transition={{ repeat: Infinity, duration: 3.8, ease: 'easeInOut' }}
                    className="absolute bottom-6 right-5 bg-[#C8F169] text-[#090D04] px-3 py-1.5 rounded-xl text-[11px] font-extrabold shadow-lg"
                  >
                    Demo Day · 1,680 ₴
                  </motion.div>
                  <motion.div
                    animate={{ y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 2.9, ease: 'easeInOut' }}
                    className="absolute top-12 right-10 sf-surface px-2.5 py-1 rounded-xl text-[10px] font-semibold"
                  >
                    Lviv · 200 ₴/h
                  </motion.div>
                </div>

                {/* Mini Shift Quests Bar */}
                <div className="mt-4 pt-4 border-t flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#C8F169]/20 flex items-center justify-center text-[#5D8700] dark:text-[#C8F169]">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold">Shift Quests · Level 3</div>
                      <div className="text-[11px] text-[var(--text-muted)]">420 / 650 XP</div>
                    </div>
                  </div>
                  <div className="w-28 h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '65%' }}
                      transition={{ duration: 0.9, delay: 0.2 }}
                      className="h-full bg-[#C8F169]"
                    />
                  </div>
                </div>
              </div>

              {/* Live DB Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
                {[
                  { label: t.home.statShifts, val: overview?.stats.openShiftsCount ?? '—' },
                  { label: t.home.statEmployers, val: overview?.stats.employersCount ?? '—' },
                  { label: t.home.statWorkers, val: overview?.stats.workersCount ?? '—' },
                  { label: t.home.statCompleted, val: overview?.stats.completedShiftsCount ?? '—' },
                ].map((item) => (
                  <div key={item.label} className="sf-surface rounded-2xl p-3.5">
                    <div className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169]">
                      {item.val}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl sm:text-3xl font-display font-bold">{t.home.popularCategories}</h2>
          <Link to="/jobs" className="text-sm font-semibold text-[#5D8700] dark:text-[#C8F169] hover:underline">
            {t.home.viewAllShifts}
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {(Object.keys(CATEGORY_ICONS) as JobCategory[]).map((cat, idx) => {
            const Icon = CATEGORY_ICONS[cat];
            const count = overview?.categories.find((c) => c.category === cat)?.count ?? 0;
            return (
              <motion.button
                key={cat}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.03 }}
                onClick={() => navigate(`/jobs?category=${cat}`)}
                className="sf-surface rounded-2xl p-4 text-left hover:border-[#C8F169]/60 transition-all group flex items-center gap-3.5"
              >
                <div className="w-11 h-11 rounded-xl sf-elevated flex items-center justify-center text-[#5D8700] dark:text-[#C8F169] group-hover:bg-[#C8F169] group-hover:text-[#090D04] transition-colors shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{t.categories[cat]}</div>
                  <div className="text-xs text-[var(--text-muted)] font-mono-num">
                    {count} {language === 'uk' ? 'змін' : 'shifts'}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* FEATURED SHIFTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold">{t.home.featuredShifts}</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {language === 'uk'
                ? 'Зміни з прозорою погодинною ставкою та миттєвим відгуком.'
                : 'Verified shifts with transparent hourly rates and instant applications.'}
            </p>
          </div>
          <Link to="/jobs" className="text-sm font-semibold text-[#5D8700] dark:text-[#C8F169] hover:underline shrink-0">
            {t.home.viewAllShifts}
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading
            ? [1, 2, 3].map((i) => <JobCardSkeleton key={i} />)
            : overview?.featuredJobs.map((job, idx) => (
                <JobCard key={job.id} job={job} index={idx} onToggleSave={handleToggleSave} />
              ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-display font-bold">{t.home.howItWorksTitle}</h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">{t.home.howItWorksSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              icon: Radar,
              title: language === 'uk' ? 'Обери або опублікуй зміну' : 'Discover or Post a Shift',
              desc:
                language === 'uk'
                  ? 'Виконавці знаходять зміни через Shift Radar і Smart Match. Роботодавці створюють вакансію за 60 секунд.'
                  : 'Workers locate nearby shifts via Shift Radar & Smart Match. Employers publish a shift in 60 seconds.',
            },
            {
              step: '02',
              icon: CalendarCheck,
              title: language === 'uk' ? 'Підтвердження та чат' : 'Instant Match & Chat',
              desc:
                language === 'uk'
                  ? 'Роботодавець переглядає рейтинг і навички кандидата, підтверджує заявку та узгоджує деталі у вбудованому чаті.'
                  : 'Employers review candidate Smart Match & ratings, accept in one click, and coordinate in built-in chat.',
            },
            {
              step: '03',
              icon: Award,
              title: language === 'uk' ? 'Зміна завершена — XP і рейтинг' : 'Complete Shift & Level Up',
              desc:
                language === 'uk'
                  ? 'Відстежуйте прогрес зміни, отримуйте оплату без комісій для працівника, XP у Shift Quests та двосторонні відгуки.'
                  : 'Track shift lifecycle from check-in to completion, keep 100% worker payout, earn Quest XP, and swap reviews.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="sf-surface rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#C8F169]/20 text-[#5D8700] dark:text-[#C8F169] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[var(--text-muted)]">{item.step}</span>
                </div>
                <h3 className="text-lg font-display font-bold">{item.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* DUAL VALUE PROPOSITION: WORKERS VS EMPLOYERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sf-surface rounded-3xl p-6 sm:p-8 space-y-5 border border-[var(--border-strong)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#C8F169] text-[#090D04]">
            <Users className="w-3.5 h-3.5" />
            {t.nav.forWorkers}
          </div>
          <div>
            <h3 className="text-2xl font-display font-bold">{t.home.forWorkersTitle}</h3>
            <p className="text-sm text-[var(--text-secondary)] mt-1">{t.home.forWorkersSub}</p>
          </div>
          <div className="space-y-3">
            {t.home.workerBenefits.map((b) => (
              <div key={b.title} className="sf-elevated rounded-xl p-3.5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold">{b.title}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/auth?mode=register&role=worker" className="sf-btn-lime px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2">
            {t.home.ctaFindShift} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="sf-surface rounded-3xl p-6 sm:p-8 space-y-5 border border-[var(--border-strong)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold sf-elevated border">
            <Building2 className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
            {t.nav.forEmployers}
          </div>
          <div>
            <h3 className="text-2xl font-display font-bold">{t.home.forEmployersTitle}</h3>
            <p className="text-sm text-[var(--text-secondary)] mt-1">{t.home.forEmployersSub}</p>
          </div>
          <div className="space-y-3">
            {t.home.employerBenefits.map((b) => (
              <div key={b.title} className="sf-elevated rounded-xl p-3.5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold">{b.title}</div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <Link
            to="/auth?mode=register&role=employer"
            className="sf-elevated hover:border-[#C8F169] border px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors"
          >
            {t.home.ctaHireWorkers} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* SIGNATURE FEATURES: SHIFT RADAR & SHIFT QUESTS PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="space-y-3 relative z-10">
            <span className="text-xs font-extrabold tracking-widest uppercase text-[#5D8700] dark:text-[#C8F169]">
              FEATURE #01
            </span>
            <h3 className="text-2xl font-display font-bold">{t.home.radarPreviewTitle}</h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{t.home.radarPreviewDesc}</p>
          </div>
          <div>
            <Link to="/radar" className="sf-btn-lime px-5 py-3 rounded-xl text-sm inline-flex items-center gap-2">
              <Radar className="w-4 h-4" /> {t.home.openRadarBtn}
            </Link>
          </div>
        </div>

        <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div className="space-y-3 relative z-10">
            <span className="text-xs font-extrabold tracking-widest uppercase text-[#5D8700] dark:text-[#C8F169]">
              FEATURE #02
            </span>
            <h3 className="text-2xl font-display font-bold">{t.home.questsPreviewTitle}</h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{t.home.questsPreviewDesc}</p>
          </div>
          <div>
            <Link to="/worker/quests" className="sf-elevated border hover:border-[#C8F169] px-5 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors">
              <Trophy className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" /> {t.home.openQuestsBtn}
            </Link>
          </div>
        </div>
      </section>

      {/* MONETIZATION & PARTNERS PREVIEW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-display font-bold">{t.home.monetizationTitle}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.home.monetizationSub}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sf-surface rounded-2xl p-5 space-y-2">
            <Flame className="w-6 h-6 text-[#5D8700] dark:text-[#C8F169]" />
            <div className="text-sm font-bold">{t.billing.boostJobTitle}</div>
            <div className="font-mono-num text-2xl font-extrabold">
              {overview?.pricing.promoted_job_price_uah ?? 99} {t.common.uah}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{t.billing.boostJobDesc}</p>
          </div>
          <div className="sf-surface rounded-2xl p-5 space-y-2 ring-1 ring-[#C8F169]/50">
            <TrendingUp className="w-6 h-6 text-[#5D8700] dark:text-[#C8F169]" />
            <div className="text-sm font-bold">{t.billing.businessPlan}</div>
            <div className="font-mono-num text-2xl font-extrabold">
              {overview?.pricing.business_plan_price_uah ?? 499} {t.billing.perMonth}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {language === 'uk'
                ? 'Розширена аналітика, інструменти найму та пріоритетна підтримка.'
                : 'Advanced analytics, recruitment tools, and priority support.'}
            </p>
          </div>
          <div className="sf-surface rounded-2xl p-5 space-y-2">
            <CheckCircle2 className="w-6 h-6 text-[#5D8700] dark:text-[#C8F169]" />
            <div className="text-sm font-bold">{t.billing.commissionTitle}</div>
            <div className="font-mono-num text-2xl font-extrabold">
              {overview?.pricing.hiring_commission_percent ?? 7}%
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{t.billing.commissionDesc}</p>
          </div>
          <div className="sf-surface rounded-2xl p-5 space-y-2">
            <Sparkles className="w-6 h-6 text-[#5D8700] dark:text-[#C8F169]" />
            <div className="text-sm font-bold">{t.home.partnersTitle}</div>
            <div className="font-mono-num text-2xl font-extrabold">
              {overview?.partners.length ?? 2} {language === 'uk' ? 'офери' : 'offers'}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{t.home.partnersSub}</p>
          </div>
        </div>

        {/* Sponsored Educational / Student Partners */}
        {overview && overview.partners.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {overview.partners.map((p) => (
              <div key={p.id} className="sf-elevated rounded-2xl p-5 flex items-start justify-between gap-4 border">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                      {p.badge_text}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {p.name} · {language === 'uk' ? p.category_uk : p.category_en}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-base">
                    {language === 'uk' ? p.headline_uk : p.headline_en}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {language === 'uk' ? p.offer_uk : p.offer_en}
                  </p>
                </div>
                <a
                  href={p.cta_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl text-xs font-bold sf-surface hover:border-[#C8F169] shrink-0"
                >
                  {language === 'uk' ? 'Детальніше' : 'Explore'}
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
