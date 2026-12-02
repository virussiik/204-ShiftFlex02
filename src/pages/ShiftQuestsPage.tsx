import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Lock,
  MessageSquare,
  Moon,
  ShieldCheck,
  Star,
  Sunrise,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import { Achievement } from '../types';

const ACH_ICONS: Record<string, any> = {
  Zap,
  Sunrise,
  Moon,
  Award,
  Trophy,
  ShieldCheck,
  UserCheck,
  MessageSquare,
};

interface QuestsResponse {
  levelInfo: {
    level: number;
    title_uk: string;
    title_en: string;
    xp: number;
    currentLevelMinXp: number;
    nextLevelXp: number;
    progressPercent: number;
  };
  stats: {
    completed_shifts_count: number;
    streak_days: number;
    rating_avg: number;
    rating_count: number;
    leaderboard_visible: boolean;
    show_real_name_on_leaderboard: boolean;
  };
  achievements: Achievement[];
  dailyChallenges: any[];
  weeklyChallenges: any[];
  leaderboard: {
    rank: number;
    user_id: number;
    display_name: string;
    avatar_url: string;
    city: string;
    xp: number;
    level: number;
    completed_shifts_count: number;
    rating_avg: number;
    is_self: boolean;
    is_demo: boolean;
  }[];
}

export function ShiftQuestsPage() {
  const { user, language, t, pushToast } = useApp();
  const [data, setData] = useState<QuestsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadQuests = () => {
    if (!user || user.role !== 'worker') {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiRequest<QuestsResponse>('/worker/quests')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQuests();
  }, [user]);

  const updatePrivacy = async (field: 'leaderboardVisible' | 'showRealNameOnLeaderboard', value: boolean) => {
    try {
      await apiRequest('/worker/profile', {
        method: 'PUT',
        body: { [field]: value },
      });
      pushToast(t.settings.savedSuccess, 'success');
      loadQuests();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  if (!user || user.role !== 'worker') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <div className="sf-surface rounded-3xl p-8 sm:p-12 text-center space-y-4 border border-[var(--border-strong)]">
          <div className="w-16 h-16 rounded-2xl bg-[#C8F169]/20 text-[#5D8700] dark:text-[#C8F169] flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-display font-extrabold">{t.quests.title}</h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto">
            {t.quests.verifiedNote}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link to="/auth?mode=login" className="sf-btn-lime px-6 py-3 rounded-xl text-sm">
              {t.nav.signIn}
            </Link>
            <Link to="/auth?mode=register&role=worker" className="sf-elevated border px-6 py-3 rounded-xl text-sm font-bold">
              {t.nav.signUp}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="sf-surface rounded-3xl h-44 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="sf-surface rounded-3xl h-64 animate-pulse" />
          <div className="sf-surface rounded-3xl h-64 animate-pulse" />
        </div>
      </div>
    );
  }

  const { levelInfo, stats, achievements, dailyChallenges, weeklyChallenges, leaderboard } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Hero Level Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="sf-surface rounded-3xl p-6 sm:p-8 border border-[var(--border-strong)] relative overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-extrabold bg-[#C8F169] text-[#090D04]">
              <Trophy className="w-3.5 h-3.5" />
              {t.quests.title}
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold">
                {t.quests.level} {levelInfo.level} ·{' '}
                <span className="text-[#5D8700] dark:text-[#C8F169]">
                  {language === 'uk' ? levelInfo.title_uk : levelInfo.title_en}
                </span>
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{t.quests.verifiedNote}</p>

            {/* Animated XP Bar */}
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center justify-between text-xs font-mono-num">
                <span className="font-bold text-[#5D8700] dark:text-[#C8F169]">{levelInfo.xp} XP</span>
                <span className="text-[var(--text-muted)]">
                  {levelInfo.nextLevelXp} XP ({levelInfo.progressPercent}%)
                </span>
              </div>
              <div className="h-3.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden p-0.5">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${levelInfo.progressPercent}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#C8F169] shadow-[0_0_16px_rgba(200,241,105,0.5)]"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-3">
            <div className="sf-elevated rounded-2xl p-4 text-center">
              <div className="font-mono-num text-2xl font-extrabold">{stats.completed_shifts_count}</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">{t.quests.completedShifts}</div>
            </div>
            <div className="sf-elevated rounded-2xl p-4 text-center">
              <div className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169] inline-flex items-center gap-1">
                <Flame className="w-5 h-5" />
                {stats.streak_days}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">{t.quests.streak}</div>
            </div>
            <div className="sf-elevated rounded-2xl p-4 text-center">
              <div className="font-mono-num text-2xl font-extrabold inline-flex items-center gap-1">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                {stats.rating_avg ? stats.rating_avg.toFixed(1) : '—'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">{t.quests.rating}</div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Daily & Weekly Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sf-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-display font-bold">{t.quests.dailyChallenges}</h2>
          <div className="space-y-3">
            {dailyChallenges.map((c) => (
              <div key={c.id} className="sf-elevated rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold flex items-center gap-2">
                      {c.completed && <CheckCircle2 className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />}
                      {language === 'uk' ? c.title_uk : c.title_en}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {language === 'uk' ? c.desc_uk : c.desc_en}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] shrink-0">
                    +{c.xp_reward} XP
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className="h-full bg-[#C8F169] transition-all"
                    style={{ width: `${Math.round((c.progress / c.target) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sf-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-display font-bold">{t.quests.weeklyChallenges}</h2>
          <div className="space-y-3">
            {weeklyChallenges.map((c) => (
              <div key={c.id} className="sf-elevated rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold flex items-center gap-2">
                      {c.completed && <CheckCircle2 className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />}
                      {language === 'uk' ? c.title_uk : c.title_en}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {language === 'uk' ? c.desc_uk : c.desc_en}
                    </p>
                  </div>
                  <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] shrink-0">
                    +{c.xp_reward} XP
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full bg-[#C8F169] transition-all"
                      style={{ width: `${Math.round((c.progress / c.target) * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {c.progress}/{c.target}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Achievements Collection */}
      <div className="space-y-4">
        <h2 className="text-2xl font-display font-bold">{t.quests.achievements}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map((ach, idx) => {
            const Icon = ACH_ICONS[ach.icon] || Award;
            return (
              <motion.div
                key={ach.code}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`sf-surface rounded-2xl p-5 space-y-3 border transition-all ${
                  ach.unlocked
                    ? 'border-[#C8F169]/70 shadow-[0_0_24px_-12px_rgba(200,241,105,0.4)]'
                    : 'opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                      ach.unlocked
                        ? 'bg-[#C8F169] text-[#090D04]'
                        : 'sf-elevated text-[var(--text-muted)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#5D8700] dark:text-[#C8F169]">
                    +{ach.xp_reward} XP
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-base">
                    {language === 'uk' ? ach.title_uk : ach.title_en}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {language === 'uk' ? ach.description_uk : ach.description_en}
                  </p>
                </div>
                <div className="pt-2 border-t text-[11px] font-semibold flex items-center gap-1.5">
                  {ach.unlocked ? (
                    <span className="text-[#5D8700] dark:text-[#C8F169] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {t.quests.unlocked}
                    </span>
                  ) : (
                    <span className="text-[var(--text-muted)] inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> {t.quests.locked}
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Leaderboard + Privacy Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 sf-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-display font-bold">{t.quests.leaderboard}</h2>
          <div className="space-y-2">
            {leaderboard.map((entry) => (
              <div
                key={entry.user_id}
                className={`rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                  entry.is_self
                    ? 'bg-[#C8F169]/18 border border-[#C8F169]/60'
                    : 'sf-elevated'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-num text-sm font-extrabold w-6 text-center">
                    #{entry.rank}
                  </span>
                  {entry.avatar_url ? (
                    <img src={entry.avatar_url} alt={entry.display_name} className="w-9 h-9 rounded-xl object-cover" />
                  ) : (
                    <div className="w-9 h-9 rounded-xl sf-surface flex items-center justify-center text-xs font-bold">
                      ?
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">
                      {entry.display_name}{' '}
                      {entry.is_self && <span className="text-[11px] text-[#5D8700] dark:text-[#C8F169]">(You)</span>}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {entry.city} · Lvl {entry.level} · {entry.completed_shifts_count} {t.quests.completedShifts.toLowerCase()}
                    </div>
                  </div>
                </div>
                <div className="font-mono-num text-sm font-extrabold text-[#5D8700] dark:text-[#C8F169]">
                  {entry.xp} XP
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sf-surface rounded-3xl p-6 space-y-4 h-fit">
          <h3 className="text-lg font-display font-bold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
            {t.quests.privacyControls}
          </h3>
          <div className="space-y-3 text-sm">
            <label className="sf-elevated rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium flex items-center gap-2">
                {stats.leaderboard_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                {t.quests.showInLeaderboard}
              </span>
              <input
                type="checkbox"
                checked={stats.leaderboard_visible}
                onChange={(e) => updatePrivacy('leaderboardVisible', e.target.checked)}
                className="accent-[#C8F169] w-4 h-4"
              />
            </label>
            <label className="sf-elevated rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-xs font-medium">{t.quests.showRealName}</span>
              <input
                type="checkbox"
                checked={stats.show_real_name_on_leaderboard}
                onChange={(e) => updatePrivacy('showRealNameOnLeaderboard', e.target.checked)}
                className="accent-[#C8F169] w-4 h-4"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
