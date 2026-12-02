import { motion } from 'framer-motion';
import {
  Bookmark,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  Star,
  Users,
  BadgeCheck,
  Flame,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Job } from '../../types';

interface JobCardProps {
  job: Job;
  onToggleSave?: (jobId: number, currentlySaved: boolean) => void;
  index?: number;
}

export function JobCard({ job, onToggleSave, index = 0 }: JobCardProps) {
  const { language, t, user } = useApp();
  const title = language === 'uk' ? job.title_uk || job.title : job.title;
  const description = language === 'uk' ? job.description_uk || job.description : job.description;
  const spotsLeft = Math.max(0, job.positions_total - job.positions_filled);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.25) }}
      whileHover={{ y: -3 }}
      className={`sf-surface rounded-2xl p-5 flex flex-col justify-between gap-4 relative overflow-hidden transition-colors ${
        job.is_promoted
          ? 'ring-1 ring-[#C8F169]/60 shadow-[0_0_28px_-10px_rgba(200,241,105,0.28)]'
          : 'hover:border-[var(--border-strong)]'
      }`}
    >
      {job.is_promoted && (
        <div className="absolute top-0 right-0 px-3 py-1 rounded-bl-xl bg-[#C8F169] text-[#090D04] text-[10px] font-extrabold tracking-wider uppercase flex items-center gap-1">
          <Flame className="w-3 h-3" />
          {t.jobs.promotedBadge}
        </div>
      )}

      <div className="space-y-3">
        {/* Top row: Employer + Badges */}
        <div className="flex items-start justify-between gap-3 pr-16">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={job.employer_logo || `https://api.dicebear.com/9.x/shapes/svg?seed=${job.employer_id}`}
              alt={job.company_name || 'Employer'}
              className="w-10 h-10 rounded-xl object-cover bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                  {job.company_name}
                </span>
                {job.employer_verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169] shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {job.employer_rating ? job.employer_rating.toFixed(1) : 'New'}
                </span>
                <span>•</span>
                <span>{t.categories[job.category]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tags row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {job.smartMatch && job.smartMatch.score > 0 && (
            <span
              title={job.smartMatch.reasons.map((r) => (language === 'uk' ? r.uk : r.en)).join(' • ')}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] border border-[#C8F169]/40"
            >
              <Sparkles className="w-3 h-3" />
              {job.smartMatch.score}% {t.jobs.smartMatch}
            </span>
          )}
          {job.is_demo && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-[var(--bg-elevated)] text-[var(--text-muted)] border">
              {t.jobs.demoBadge}
            </span>
          )}
          {job.myApplicationStatus && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-500 border border-sky-500/30">
              {t.statuses[job.myApplicationStatus as keyof typeof t.statuses] || job.myApplicationStatus}
            </span>
          )}
        </div>

        {/* Title & summary */}
        <div>
          <Link
            to={`/jobs/${job.id}`}
            className="text-base sm:text-lg font-display font-bold leading-snug hover:text-[#5D8700] dark:hover:text-[#C8F169] transition-colors line-clamp-2"
          >
            {title}
          </Link>
          <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
            {description}
          </p>
        </div>

        {/* Meta grid */}
        <div className="grid grid-cols-2 gap-2 text-xs text-[var(--text-secondary)] pt-1">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="truncate">
              {job.city}
              {job.district ? `, ${job.district}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="font-mono-num">{job.shift_date}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="font-mono-num">
              {job.start_time}–{job.end_time} ({job.duration_hours}{t.jobs.hoursShort})
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            <span>
              {spotsLeft} {t.jobs.spotsLeft}
            </span>
          </div>
        </div>

        {/* Smart match reason pill */}
        {job.smartMatch && job.smartMatch.reasons.length > 0 && (
          <div className="text-[11px] text-[var(--text-muted)] bg-[var(--bg-elevated)] rounded-lg px-2.5 py-1.5 truncate">
            ✦ {language === 'uk' ? job.smartMatch.reasons[0].uk : job.smartMatch.reasons[0].en}
          </div>
        )}
      </div>

      {/* Footer: Pay + Actions */}
      <div className="pt-3 border-t flex items-center justify-between gap-2">
        <div>
          <div className="font-mono-num text-xl font-extrabold text-[var(--text-primary)]">
            {job.pay_amount} <span className="text-sm font-bold">{t.common.uah}</span>
          </div>
          <div className="text-[11px] font-mono-num text-[var(--text-muted)]">
            {job.pay_per_hour} {t.jobs.perHour}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'worker' && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(job.id, Boolean(job.isSaved))}
              className={`p-2.5 rounded-xl border transition-colors ${
                job.isSaved
                  ? 'bg-[#C8F169]/20 border-[#C8F169]/60 text-[#5D8700] dark:text-[#C8F169]'
                  : 'sf-elevated hover:border-[var(--border-strong)] text-[var(--text-secondary)]'
              }`}
              title={job.isSaved ? t.jobs.savedJob : t.jobs.saveJob}
              aria-label={job.isSaved ? t.jobs.savedJob : t.jobs.saveJob}
            >
              <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
          <Link
            to={`/jobs/${job.id}`}
            className="sf-btn-lime px-4 py-2 rounded-xl text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            {t.jobs.viewDetails}
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
