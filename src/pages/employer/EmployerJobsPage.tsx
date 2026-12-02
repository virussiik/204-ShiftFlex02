import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Flame, PlusCircle, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { TestCheckoutModal } from '../../components/ui/TestCheckoutModal';
import { useApp } from '../../context/AppContext';
import { Job } from '../../types';

export function EmployerJobsPage() {
  const { language, t, pushToast } = useApp();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [promotePrice, setPromotePrice] = useState(99);
  const [promoteTarget, setPromoteTarget] = useState<Job | null>(null);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const [jobsRes, billingRes] = await Promise.all([
        apiRequest<{ jobs: Job[] }>('/employer/jobs'),
        apiRequest<{ pricing: { promoted_job_price_uah: number } }>('/employer/billing'),
      ]);
      setJobs(jobsRes.jobs);
      setPromotePrice(billingRes.pricing.promoted_job_price_uah);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleDelete = async (jobId: number) => {
    try {
      await apiRequest(`/jobs/${jobId}`, { method: 'DELETE' });
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      pushToast(language === 'uk' ? 'Вакансію видалено' : 'Listing deleted', 'success');
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const handlePromoteConfirm = async (cardLast4: string) => {
    if (!promoteTarget) return;
    await apiRequest(`/jobs/${promoteTarget.id}/promote`, {
      method: 'POST',
      body: { cardLast4 },
    });
    pushToast(
      language === 'uk' ? 'Вакансію піднято в топ та на Shift Radar!' : 'Shift promoted in search and Shift Radar!',
      'success'
    );
    await loadJobs();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-display font-bold">{t.employer.manageListings}</h1>
        <Link to="/employer/jobs/new" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 w-fit">
          <PlusCircle className="w-4 h-4" /> {t.employer.postNewShift}
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="sf-surface rounded-2xl h-32 animate-pulse" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="sf-surface rounded-3xl p-12 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            {language === 'uk' ? 'У вас ще немає створених змін.' : 'You have not posted any shifts yet.'}
          </p>
          <Link to="/employer/jobs/new" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm inline-block">
            {t.employer.postNewShift}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const title = language === 'uk' ? job.title_uk || job.title : job.title;
            return (
              <div key={job.id} className="sf-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
                      {t.statuses[job.status]}
                    </span>
                    {job.is_promoted && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#C8F169] text-[#090D04] inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" /> {t.employer.promotedActive}
                      </span>
                    )}
                    <span className="text-xs text-[var(--text-muted)]">{t.categories[job.category]}</span>
                  </div>
                  <Link to={`/jobs/${job.id}`} className="text-lg font-display font-bold hover:underline block">
                    {title}
                  </Link>
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-3 font-mono-num">
                    <span>{job.city}</span>
                    <span>•</span>
                    <span>{job.shift_date} ({job.start_time}–{job.end_time})</span>
                    <span>•</span>
                    <span>{job.pay_amount} {t.common.uah}</span>
                    <span>•</span>
                    <span>{job.positions_filled}/{job.positions_total} {language === 'uk' ? 'зайнято' : 'filled'}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/employer/jobs/${job.id}/applicants`}
                    className="sf-btn-lime px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    {t.employer.applicantsTitle} ({job.total_applicants ?? 0})
                  </Link>

                  {!job.is_promoted && job.status === 'open' && (
                    <button
                      onClick={() => setPromoteTarget(job)}
                      className="sf-elevated border hover:border-[#C8F169] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Flame className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                      {t.employer.promoteBtn} ({promotePrice} {t.common.uah})
                    </button>
                  )}

                  <Link
                    to={`/employer/jobs/${job.id}/edit`}
                    className="sf-elevated border hover:border-[var(--border-strong)] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> {language === 'uk' ? 'Ред.' : 'Edit'}
                  </Link>

                  <button
                    onClick={() => handleDelete(job.id)}
                    className="sf-elevated border hover:border-rose-500/40 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TestCheckoutModal
        open={Boolean(promoteTarget)}
        title={t.billing.boostJobTitle}
        description={
          promoteTarget
            ? `${language === 'uk' ? promoteTarget.title_uk || promoteTarget.title : promoteTarget.title} — 7 ${
                language === 'uk' ? 'днів у топі та на Shift Radar' : 'days boosted in search & Shift Radar'
              }`
            : ''
        }
        amountUah={promotePrice}
        onClose={() => setPromoteTarget(null)}
        onConfirm={handlePromoteConfirm}
      />
    </div>
  );
}
