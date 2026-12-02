import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, MessageSquare, Play, Star, Trash2 } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { JobCard } from '../../components/ui/JobCard';
import { ShiftProgressStepper } from '../../components/ui/ShiftProgressStepper';
import { useApp } from '../../context/AppContext';
import { Application, Job } from '../../types';

export function WorkerApplicationsPage() {
  const { language, t, pushToast } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'applications' | 'saved'>('applications');
  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  const [reviewTarget, setReviewTarget] = useState<Application | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [appsRes, savedRes] = await Promise.all([
        apiRequest<{ applications: Application[] }>('/applications/mine'),
        apiRequest<{ jobs: Job[] }>('/worker/saved'),
      ]);
      setApplications(appsRes.applications);
      setSavedJobs(savedRes.jobs);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAction = async (appId: number, action: 'start_shift' | 'withdraw') => {
    try {
      await apiRequest(`/applications/${appId}/status`, { method: 'PATCH', body: { action } });
      pushToast(
        action === 'start_shift'
          ? language === 'uk'
            ? 'Зміну розпочато!'
            : 'Shift started!'
          : language === 'uk'
          ? 'Заявку відкликано'
          : 'Application withdrawn',
        'success'
      );
      loadData();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const handleStartChat = async (employerId: number, jobId: number) => {
    const res = await apiRequest<{ conversation: { id: number } }>('/conversations', {
      method: 'POST',
      body: { peerId: employerId, jobId },
    });
    navigate(`/messages?conv=${res.conversation.id}`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: { applicationId: reviewTarget.id, rating, comment },
      });
      pushToast(language === 'uk' ? 'Дякуємо за відгук!' : 'Review submitted!', 'success');
      setReviewTarget(null);
      setComment('');
      loadData();
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const removeSaved = async (jobId: number) => {
    await apiRequest(`/worker/saved/${jobId}`, { method: 'DELETE' });
    setSavedJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-display font-bold">{t.nav.applications}</h1>
        <div className="sf-elevated p-1 rounded-xl inline-flex gap-1">
          <button
            onClick={() => setTab('applications')}
            className={`px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'applications' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.nav.applications} ({applications.length})
          </button>
          <button
            onClick={() => setTab('saved')}
            className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
              tab === 'saved' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" /> {t.nav.saved} ({savedJobs.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="sf-surface rounded-2xl h-36 animate-pulse" />
          ))}
        </div>
      ) : tab === 'applications' ? (
        applications.length === 0 ? (
          <div className="sf-surface rounded-3xl p-12 text-center space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              {language === 'uk' ? 'У вас ще немає поданих заявок.' : 'You have not applied to any shifts yet.'}
            </p>
            <Link to="/jobs" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm inline-block">
              {t.nav.findShifts}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="sf-surface rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <Link to={`/jobs/${app.job_id}`} className="text-lg font-display font-bold hover:underline">
                      {language === 'uk' ? app.title_uk || app.title : app.title}
                    </Link>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {app.company_name} · {app.city} · {app.shift_date} ({app.start_time}–{app.end_time})
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-lg font-extrabold text-[#5D8700] dark:text-[#C8F169]">
                      {app.pay_amount} {t.common.uah}
                    </span>
                    {app.xp_awarded > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] font-mono-num text-xs font-bold">
                        +{app.xp_awarded} XP
                      </span>
                    )}
                  </div>
                </div>

                <ShiftProgressStepper status={app.status} />

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t">
                  {app.employer_id && (
                    <button
                      onClick={() => handleStartChat(app.employer_id!, app.job_id)}
                      className="sf-elevated border px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 hover:border-[#C8F169]"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> {t.jobs.chatWithEmployer}
                    </button>
                  )}
                  {['accepted', 'upcoming'].includes(app.status) && (
                    <button
                      onClick={() => handleAction(app.id, 'start_shift')}
                      className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" /> {t.worker.checkInBtn}
                    </button>
                  )}
                  {app.status === 'applied' && (
                    <button
                      onClick={() => handleAction(app.id, 'withdraw')}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-500 sf-elevated hover:border-rose-500/40 border inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t.worker.withdrawBtn}
                    </button>
                  )}
                  {app.status === 'completed' && !app.has_reviewed && (
                    <button
                      onClick={() => setReviewTarget(app)}
                      className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                    >
                      <Star className="w-3.5 h-3.5" /> {t.worker.leaveReview}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : savedJobs.length === 0 ? (
        <div className="sf-surface rounded-3xl p-12 text-center text-sm text-[var(--text-secondary)]">
          {language === 'uk' ? 'Немає збережених змін.' : 'No bookmarked shifts yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedJobs.map((job, idx) => (
            <JobCard key={job.id} job={job} index={idx} onToggleSave={(jid) => removeSaved(jid)} />
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={submitReview} className="sf-surface rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-display font-bold">{t.worker.leaveReview}</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1"
                >
                  <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'}`} />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={language === 'uk' ? 'Поділіться враженнями про зміну...' : 'Share feedback about this shift...'}
              className="sf-input w-full p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReviewTarget(null)} className="sf-elevated px-4 py-2 rounded-xl text-xs font-bold">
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
