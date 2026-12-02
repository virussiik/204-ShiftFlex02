import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, MessageSquare, Play, Sparkles, Star, Trophy, X } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { ShiftProgressStepper } from '../../components/ui/ShiftProgressStepper';
import { useApp } from '../../context/AppContext';

export function EmployerApplicantsPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { language, t, pushToast } = useApp();

  const [job, setJob] = useState<any>(null);
  const [applicants, setApplicants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [reviewApp, setReviewApp] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadApplicants = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ job: any; applicants: any[] }>(`/employer/jobs/${jobId}/applicants`);
      setJob(res.job);
      setApplicants(res.applicants);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplicants();
  }, [jobId]);

  const updateStatus = async (appId: number, action: string) => {
    try {
      const res = await apiRequest<any>(`/applications/${appId}/status`, {
        method: 'PATCH',
        body: { action },
      });
      if (action === 'complete') {
        pushToast(
          language === 'uk'
            ? `Зміну завершено! Нараховано +${res.xpAwarded} XP працівнику.`
            : `Shift completed! Awarded +${res.xpAwarded} XP to worker.`,
          'success'
        );
      } else {
        pushToast(t.settings.savedSuccess, 'success');
      }
      loadApplicants();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const startChat = async (workerId: number) => {
    const res = await apiRequest<{ conversation: { id: number } }>('/conversations', {
      method: 'POST',
      body: { peerId: workerId, jobId: Number(jobId) },
    });
    navigate(`/messages?conv=${res.conversation.id}`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewApp) return;
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: { applicationId: reviewApp.id, rating, comment },
      });
      pushToast(language === 'uk' ? 'Відгук збережено' : 'Review saved', 'success');
      setReviewApp(null);
      setComment('');
      loadApplicants();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link to="/employer/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowLeft className="w-4 h-4" /> {t.common.back}
      </Link>

      {job && (
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#5D8700] dark:text-[#C8F169]">
            {t.employer.applicantsTitle}
          </span>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold mt-0.5">
            {language === 'uk' ? job.title_uk || job.title : job.title}
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1 font-mono-num">
            {job.shift_date} · {job.start_time}–{job.end_time} · {job.pay_amount} {t.common.uah}
          </p>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="sf-surface rounded-2xl h-40 animate-pulse" />
          ))}
        </div>
      ) : applicants.length === 0 ? (
        <div className="sf-surface rounded-3xl p-12 text-center text-sm text-[var(--text-secondary)]">
          {language === 'uk' ? 'На цю зміну ще немає заявок.' : 'No applicants for this shift yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {applicants.map((app) => (
            <div key={app.id} className="sf-surface rounded-3xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <img
                    src={app.avatar_url || `https://api.dicebear.com/9.x/notionists/svg?seed=${app.worker_id}`}
                    alt={app.full_name}
                    className="w-12 h-12 rounded-2xl object-cover sf-elevated"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link to={`/profile/${app.worker_id}`} className="font-display font-bold text-lg hover:underline">
                        {app.full_name}
                      </Link>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
                        <Sparkles className="w-3 h-3" /> {app.smartMatch?.score ?? 0}% Match
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                        <Trophy className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" /> Lvl {app.level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {app.rating_avg ? app.rating_avg.toFixed(1) : 'New'}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {app.headline || app.city} · {app.completed_shifts_count} {t.quests.completedShifts.toLowerCase()}
                    </div>
                    {app.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {app.skills.map((s: string) => (
                          <span key={s} className="px-2 py-0.5 rounded-lg sf-elevated text-[11px] font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    {app.cover_note && (
                      <p className="mt-2.5 text-xs text-[var(--text-secondary)] sf-elevated rounded-xl p-3">
                        “{app.cover_note}”
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <ShiftProgressStepper status={app.status} />

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t">
                <button
                  onClick={() => startChat(app.worker_id)}
                  className="sf-elevated border hover:border-[#C8F169] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> {t.nav.messages}
                </button>

                {app.status === 'applied' && (
                  <>
                    <button
                      onClick={() => updateStatus(app.id, 'reject')}
                      className="sf-elevated border hover:border-rose-500/40 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-500 inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> {t.employer.rejectBtn}
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'accept')}
                      className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" /> {t.employer.acceptBtn}
                    </button>
                  </>
                )}

                {app.status === 'accepted' && (
                  <button
                    onClick={() => updateStatus(app.id, 'mark_upcoming')}
                    className="sf-elevated border hover:border-[#C8F169] px-3.5 py-2 rounded-xl text-xs font-bold"
                  >
                    {t.employer.markUpcomingBtn}
                  </button>
                )}

                {['accepted', 'upcoming'].includes(app.status) && (
                  <button
                    onClick={() => updateStatus(app.id, 'start_shift')}
                    className="sf-elevated border hover:border-[#C8F169] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Play className="w-3.5 h-3.5" /> {t.employer.startShiftBtn}
                  </button>
                )}

                {['accepted', 'upcoming', 'in_progress'].includes(app.status) && (
                  <button
                    onClick={() => updateStatus(app.id, 'complete')}
                    className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" /> {t.employer.completeShiftBtn}
                  </button>
                )}

                {app.status === 'completed' && !app.has_reviewed && (
                  <button
                    onClick={() => setReviewApp(app)}
                    className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <Star className="w-3.5 h-3.5" /> {t.employer.rateWorkerBtn}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={submitReview} className="sf-surface rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-display font-bold">
              {t.employer.rateWorkerBtn}: {reviewApp.full_name}
            </h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} className="p-1">
                  <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'}`} />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="sf-input w-full p-3 text-sm"
              placeholder={language === 'uk' ? 'Як пройшла зміна?' : 'How did the worker perform?'}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewApp(null)} className="sf-elevated px-4 py-2 rounded-xl text-xs font-bold">
                {t.common.cancel}
              </button>
              <button type="submit" className="sf-btn-lime px-4 py-2 rounded-xl text-xs">
                {t.common.submit}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
