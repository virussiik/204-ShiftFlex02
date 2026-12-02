import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Flame, ShieldAlert, TrendingUp } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { TestCheckoutModal } from '../../components/ui/TestCheckoutModal';
import { useApp } from '../../context/AppContext';

export function EmployerBillingPage() {
  const { language, t, pushToast, refreshUser } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutMode, setCheckoutMode] = useState<'subscription' | { jobId: number; title: string } | null>(null);

  const loadBilling = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/employer/billing');
      setData(res);
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBilling();
  }, []);

  const handleCheckoutConfirm = async (cardLast4: string) => {
    if (checkoutMode === 'subscription') {
      await apiRequest('/employer/billing/subscribe', { method: 'POST', body: { cardLast4 } });
      pushToast(
        language === 'uk' ? 'ShiftFlex Business активовано (тест)!' : 'ShiftFlex Business activated (test)!',
        'success'
      );
    } else if (checkoutMode && typeof checkoutMode === 'object') {
      await apiRequest(`/jobs/${checkoutMode.jobId}/promote`, { method: 'POST', body: { cardLast4 } });
      pushToast(
        language === 'uk' ? 'Вакансію піднято у пошуку та Shift Radar!' : 'Shift promoted in search & Shift Radar!',
        'success'
      );
    }
    await refreshUser();
    await loadBilling();
  };

  const cancelRenewal = async () => {
    await apiRequest('/employer/billing/cancel', { method: 'POST' });
    pushToast(language === 'uk' ? 'Автопродовження скасовано' : 'Auto-renewal canceled', 'info');
    loadBilling();
  };

  if (loading || !data) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="sf-surface rounded-3xl h-64 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">{t.billing.title}</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{t.billing.subtitle}</p>
      </div>

      {/* Test mode warning banner */}
      <div className="sf-elevated rounded-2xl p-4 flex items-start gap-3 border border-amber-500/30 text-xs">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
        <div className="space-y-1">
          <div className="font-bold text-amber-500">{t.billing.testModeBanner}</div>
          <div className="text-[var(--text-muted)]">
            {t.billing.gatewayStatus}:{' '}
            LiqPay ({data.gateway.integrations.liqpay.configured ? 'Ready' : 'Env keys needed'}),{' '}
            Stripe ({data.gateway.integrations.stripe.configured ? 'Ready' : 'Env keys needed'})
          </div>
        </div>
      </div>

      {/* Current Plan + Promoted Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="sf-surface rounded-3xl p-6 space-y-4 border border-[var(--border-strong)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t.billing.currentPlan}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
              {data.status}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-display font-extrabold flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-[#5D8700] dark:text-[#C8F169]" />
              {data.plan === 'business' ? t.billing.businessPlan : t.billing.freePlan}
            </h2>
            <span className="font-mono-num text-xl font-extrabold">
              {data.pricing.business_plan_price_uah} {t.billing.perMonth}
            </span>
          </div>
          {data.expiresAt && (
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              Active until: {data.expiresAt}
            </p>
          )}
          <div className="pt-2 flex flex-wrap gap-2">
            {data.plan !== 'business' ? (
              <button
                onClick={() => setCheckoutMode('subscription')}
                className="sf-btn-lime px-5 py-2.5 rounded-xl text-xs"
              >
                {t.billing.subscribeBtn} ({data.pricing.business_plan_price_uah} {t.common.uah})
              </button>
            ) : (
              data.status === 'active' && (
                <button
                  onClick={cancelRenewal}
                  className="sf-elevated border px-4 py-2 rounded-xl text-xs font-bold hover:border-rose-500/40"
                >
                  {t.billing.cancelBtn}
                </button>
              )
            )}
          </div>
        </div>

        {/* Promote Open Shifts */}
        <div className="sf-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-display font-bold flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
            {t.billing.boostJobTitle} ({data.pricing.promoted_job_price_uah} {t.common.uah})
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">{t.billing.boostJobDesc}</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {data.openJobs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                {language === 'uk' ? 'Немає відкритих змін для просування.' : 'No open shifts to promote.'}
              </p>
            ) : (
              data.openJobs.map((j: any) => (
                <div key={j.id} className="sf-elevated rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-bold truncate">{language === 'uk' ? j.title_uk || j.title : j.title}</div>
                    <div className="text-[var(--text-muted)]">{j.city} · {j.shift_date}</div>
                  </div>
                  {j.is_promoted ? (
                    <span className="px-2.5 py-1 rounded-lg bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] font-bold inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {t.employer.promotedActive}
                    </span>
                  ) : (
                    <button
                      onClick={() =>
                        setCheckoutMode({
                          jobId: j.id,
                          title: language === 'uk' ? j.title_uk || j.title : j.title,
                        })
                      }
                      className="sf-btn-lime px-3 py-1.5 rounded-lg shrink-0"
                    >
                      {t.billing.boostAction} {data.pricing.promoted_job_price_uah} {t.common.uah}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="sf-surface rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-display font-bold flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
          {t.billing.paymentHistory}
        </h2>
        {data.payments.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">No transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Provider</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.payments.map((p: any) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-mono-num text-[var(--text-muted)]">
                      {String(p.created_at).slice(0, 10)}
                    </td>
                    <td className="py-3 pr-4 font-medium">
                      {language === 'uk' ? p.description_uk : p.description_en}
                    </td>
                    <td className="py-3 pr-4 font-mono-num">{p.provider}</td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-0.5 rounded-full bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] font-bold">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono-num font-bold">
                      {p.amount_uah} {p.currency}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TestCheckoutModal
        open={Boolean(checkoutMode)}
        title={checkoutMode === 'subscription' ? t.billing.businessPlan : t.billing.boostJobTitle}
        description={
          checkoutMode === 'subscription'
            ? language === 'uk'
              ? 'Місячна підписка ShiftFlex Business з розширеною аналітикою'
              : 'Monthly ShiftFlex Business subscription with extended analytics'
            : checkoutMode?.title || ''
        }
        amountUah={
          checkoutMode === 'subscription'
            ? data.pricing.business_plan_price_uah
            : data.pricing.promoted_job_price_uah
        }
        onClose={() => setCheckoutMode(null)}
        onConfirm={handleCheckoutConfirm}
      />
    </div>
  );
}
