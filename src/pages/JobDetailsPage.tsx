import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  MessageSquare,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { ShiftProgressStepper } from '../components/ui/ShiftProgressStepper';
import { useApp } from '../context/AppContext';
import { Job } from '../types';

export function JobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language, t, user, pushToast } = useApp();

  const [job, setJob] = useState<Job | null>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const loadJob = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ job: Job; employerReviews: any[] }>(`/jobs/${id}`);
      setJob(res.job);
      setReviews(res.employerReviews);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
  }, [id]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth?mode=login');
      return;
    }
    setApplying(true);
    try {
      await apiRequest(`/jobs/${id}/apply`, {
        method: 'POST',
        body: { coverNote },
      });
      pushToast(
        language === 'uk' ? 'Заявку успішно надіслано!' : 'Application submitted!',
        'success'
      );
      await loadJob();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setApplying(false);
    }
  };

  const handleToggleSave = async () => {
    if (!job || !user) return;
    await apiRequest(`/worker/saved/${job.id}`, { method: job.isSaved ? 'DELETE' : 'POST' });
    setJob({ ...job, isSaved: !job.isSaved });
  };

  const handleStartChat = async () => {
    if (!job || !user) {
      navigate('/auth?mode=login');
      return;
    }
    try {
      const res = await apiRequest<{ conversation: { id: number } }>('/conversations', {
        method: 'POST',
        body: { peerId: job.employer_id, jobId: job.id },
      });
      navigate(`/messages?conv=${res.conversation.id}`);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !reportReason.trim()) return;
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: { targetType: 'job', targetId: job.id, reason: reportReason },
      });
      setReportOpen(false);
      setReportReason('');
      pushToast(
        language === 'uk' ? 'Скаргу надіслано модераторам' : 'Report submitted to moderators',
        'success'
      );
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="sf-surface rounded-3xl h-96 animate-pulse" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-display font-bold">404 — Shift not found</h2>
        <Link to="/jobs" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm inline-block">
          {t.common.back}
        </Link>
      </div>
    );
  }

  const title = language === 'uk' ? job.title_uk || job.title : job.title;
  const description = language === 'uk' ? job.description_uk || job.description : job.description;
  const spotsLeft = Math.max(0, job.positions_total - job.positions_filled);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="w-4 h-4" /> {t.common.back}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="sf-surface rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
                {t.categories[job.category]}
              </span>
              {job.is_promoted && (
                <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#C8F169] text-[#090D04]">
                  {t.jobs.promotedBadge}
                </span>
              )}
              {job.is_demo && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold sf-elevated text-[var(--text-muted)]">
                  {t.jobs.demoBadge}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-display font-extrabold">{title}</h1>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="sf-elevated rounded-2xl p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{t.jobs.date}</div>
                <div className="font-mono-num text-sm font-bold flex items-center gap-1.5 mt-1">
                  <Calendar className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                  {job.shift_date}
                </div>
              </div>
              <div className="sf-elevated rounded-2xl p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{t.jobs.schedule}</div>
                <div className="font-mono-num text-sm font-bold flex items-center gap-1.5 mt-1">
                  <Clock className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                  {job.start_time}–{job.end_time}
                </div>
              </div>
              <div className="sf-elevated rounded-2xl p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{t.employer.cityLabel}</div>
                <div className="text-sm font-bold flex items-center gap-1.5 mt-1 truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169] shrink-0" />
                  <span className="truncate">{job.city}</span>
                </div>
              </div>
              <div className="sf-elevated rounded-2xl p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{t.jobs.spotsLeft}</div>
                <div className="font-mono-num text-sm font-bold flex items-center gap-1.5 mt-1">
                  <Users className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                  {spotsLeft} / {job.positions_total}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h3 className="text-base font-display font-bold">
                {language === 'uk' ? 'Опис зміни' : 'Shift Description'}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                {description}
              </p>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5 pt-1">
                <MapPin className="w-3.5 h-3.5" />
                {job.address}
                {job.district ? ` (${job.district})` : ''}
              </p>
            </div>

            {job.requirements.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-base font-display font-bold">{t.jobs.requirements}</h3>
                <div className="flex flex-wrap gap-2">
                  {job.requirements.map((req) => (
                    <span key={req} className="px-3 py-1 rounded-xl sf-elevated text-xs font-semibold">
                      {req}
                    </span>
                  ))}
                  <span className="px-3 py-1 rounded-xl sf-elevated text-xs text-[var(--text-secondary)]">
                    {t.experience[job.experience_required]}
                  </span>
                </div>
              </div>
            )}

            {/* Smart Match Breakdown */}
            {job.smartMatch && (
              <div className="sf-elevated rounded-2xl p-4 space-y-2 border border-[#C8F169]/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold inline-flex items-center gap-1.5 text-[#5D8700] dark:text-[#C8F169]">
                    <Sparkles className="w-4 h-4" />
                    Smart Match: {job.smartMatch.score}%
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{t.jobs.smartMatchExplain}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {job.smartMatch.reasons.map((r) => (
                    <span key={r.key} className="text-xs px-2.5 py-1 rounded-lg bg-[#C8F169]/15 font-medium">
                      ✓ {language === 'uk' ? r.uk : r.en} (+{r.points})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Employer Card + Reviews */}
          <div className="sf-surface rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-display font-bold">{t.jobs.employerInfo}</h3>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={job.employer_logo || `https://api.dicebear.com/9.x/shapes/svg?seed=${job.employer_id}`}
                  alt={job.company_name}
                  className="w-12 h-12 rounded-2xl object-cover sf-elevated"
                />
                <div>
                  <div className="flex items-center gap-1.5 font-display font-bold">
                    <Link to={`/profile/${job.employer_id}`} className="hover:underline">
                      {job.company_name}
                    </Link>
                    {job.employer_verified && (
                      <BadgeCheck className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
                    )}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {job.employer_rating ? job.employer_rating.toFixed(1) : 'New'}
                    </span>
                    <span>•</span>
                    <span>{job.employer_industry}</span>
                  </div>
                </div>
              </div>
              {user && user.role === 'worker' && (
                <button
                  onClick={handleStartChat}
                  className="sf-elevated hover:border-[#C8F169] border px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> {t.jobs.chatWithEmployer}
                </button>
              )}
            </div>
            {job.employer_description && (
              <p className="text-sm text-[var(--text-secondary)]">{job.employer_description}</p>
            )}
            {reviews.length > 0 && (
              <div className="pt-3 border-t space-y-2.5">
                {reviews.map((r) => (
                  <div key={r.id} className="sf-elevated rounded-xl p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{r.reviewer_name}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        <Star className="w-3 h-3 fill-current" /> {r.rating}
                      </span>
                    </div>
                    {r.comment && <p className="text-[var(--text-secondary)]">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky Action Panel */}
        <div className="space-y-4">
          <div className="sf-surface rounded-3xl p-6 space-y-5 sticky top-20 border border-[var(--border-strong)]">
            <div>
              <div className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                {language === 'uk' ? 'Оплата за зміну' : 'Shift Payout'}
              </div>
              <div className="font-mono-num text-3xl font-extrabold text-[#5D8700] dark:text-[#C8F169] mt-1">
                {job.pay_amount} {t.common.uah}
              </div>
              <div className="text-xs font-mono-num text-[var(--text-secondary)] mt-0.5">
                {job.pay_per_hour} {t.jobs.perHour} · {job.duration_hours} {t.jobs.hoursShort}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-2">
                {language === 'uk'
                  ? '✓ 0% комісії для виконавця — отримуєте 100% суми'
                  : '✓ 0% worker fee — you receive 100% of agreed payout'}
              </div>
            </div>

            {job.myApplication ? (
              <div className="space-y-3 pt-2 border-t">
                <div className="flex items-center gap-2 text-sm font-bold text-[#5D8700] dark:text-[#C8F169]">
                  <CheckCircle2 className="w-4 h-4" />
                  {t.jobs.appliedBadge}
                </div>
                <ShiftProgressStepper status={job.myApplication.status} />
                <Link
                  to="/worker/applications"
                  className="block text-center sf-elevated py-2.5 rounded-xl text-xs font-bold hover:border-[#C8F169] border"
                >
                  {t.nav.applications} →
                </Link>
              </div>
            ) : (!user || user.role === 'worker') ? (
              <form onSubmit={handleApply} className="space-y-3 pt-2 border-t">
                <textarea
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder={t.jobs.coverNotePlaceholder}
                  className="sf-input w-full p-3 text-xs resize-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={applying || spotsLeft === 0 || job.status !== 'open'}
                    className="sf-btn-lime flex-1 py-3 rounded-xl text-sm disabled:opacity-50"
                  >
                    {applying ? t.common.loading : t.jobs.applyNow}
                  </button>
                  {user && (
                    <button
                      type="button"
                      onClick={handleToggleSave}
                      className={`p-3 rounded-xl border ${
                        job.isSaved
                          ? 'bg-[#C8F169]/20 border-[#C8F169] text-[#5D8700] dark:text-[#C8F169]'
                          : 'sf-elevated'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <div className="text-xs text-[var(--text-muted)] pt-2 border-t">
                {language === 'uk'
                  ? 'Ви увійшли як роботодавець або адміністратор.'
                  : 'Signed in as employer/admin.'}
              </div>
            )}

            {user && (
              <div className="pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setReportOpen(!reportOpen)}
                  className="text-xs text-[var(--text-muted)] hover:text-rose-500 inline-flex items-center gap-1"
                >
                  <Flag className="w-3.5 h-3.5" /> {t.jobs.reportListing}
                </button>
                {reportOpen && (
                  <form onSubmit={handleReport} className="mt-2 space-y-2">
                    <input
                      type="text"
                      required
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder={language === 'uk' ? 'Причина скарги...' : 'Reason for report...'}
                      className="sf-input w-full px-3 py-2 text-xs"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-bold">
                      {t.common.submit}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
