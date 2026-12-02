import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Flame, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import { PlatformPricing, SponsoredPartner } from '../types';

export function PricingPage() {
  const { language, t, user } = useApp();
  const [pricing, setPricing] = useState<PlatformPricing | null>(null);
  const [partners, setPartners] = useState<SponsoredPartner[]>([]);

  useEffect(() => {
    apiRequest<{ pricing: PlatformPricing; partners: SponsoredPartner[] }>('/public/overview')
      .then((res) => {
        setPricing(res.pricing);
        setPartners(res.partners);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169]">
          <Sparkles className="w-3.5 h-3.5" />
          ShiftFlex Business Model
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold">{t.billing.title}</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">{t.billing.subtitle}</p>
      </div>

      {/* Main Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Workers Free Forever */}
        <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold sf-elevated">
              {t.nav.forWorkers}
            </span>
            <div>
              <h2 className="text-xl font-display font-bold">
                {language === 'uk' ? 'Виконавець' : 'Worker Account'}
              </h2>
              <div className="font-mono-num text-4xl font-extrabold mt-2">
                0 {t.common.uah}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {language === 'uk' ? 'Назавжди безкоштовно' : 'Free forever'}
              </p>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {[
                language === 'uk' ? 'Безліміт відгуків на зміни' : 'Unlimited shift applications',
                language === 'uk' ? 'Shift Radar та Smart Match' : 'Shift Radar & Smart Match',
                language === 'uk' ? 'Shift Quests XP і досягнення' : 'Shift Quests XP & achievements',
                language === 'uk' ? '100% заробітку без комісії' : '100% of shift payout, 0% fees',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link to="/auth?mode=register&role=worker" className="sf-elevated border hover:border-[#C8F169] text-center py-3 rounded-xl text-sm font-bold">
            {t.home.ctaFindShift}
          </Link>
        </div>

        {/* Employer Promoted + Pay-per-hire */}
        <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold sf-elevated inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.billing.boostJobTitle}
            </span>
            <div>
              <h2 className="text-xl font-display font-bold">{t.billing.freePlan}</h2>
              <div className="font-mono-num text-4xl font-extrabold mt-2">
                {pricing?.promoted_job_price_uah ?? 99} {t.common.uah}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">{t.billing.perBoost}</p>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {[
                language === 'uk' ? 'Безкоштовна публікація базових змін' : 'Free standard shift posting',
                language === 'uk'
                  ? `Просування вакансії на 7 днів: ${pricing?.promoted_job_price_uah ?? 99} ₴`
                  : `7-day Promoted Boost: ${pricing?.promoted_job_price_uah ?? 99} UAH`,
                language === 'uk'
                  ? `Комісія за успішний найм: ${pricing?.hiring_commission_percent ?? 7}%`
                  : `Successful hiring commission: ${pricing?.hiring_commission_percent ?? 7}%`,
                language === 'uk' ? 'Прямий чат із кандидатами' : 'Direct chat with candidates',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to={user?.role === 'employer' ? '/employer/billing' : '/auth?mode=register&role=employer'}
            className="sf-elevated border hover:border-[#C8F169] text-center py-3 rounded-xl text-sm font-bold"
          >
            {t.home.ctaHireWorkers}
          </Link>
        </div>

        {/* ShiftFlex Business */}
        <div className="sf-surface rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 ring-2 ring-[#C8F169] relative">
          <div className="space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#C8F169] text-[#090D04] inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              {t.billing.businessPlan}
            </span>
            <div>
              <h2 className="text-xl font-display font-bold">ShiftFlex Business</h2>
              <div className="font-mono-num text-4xl font-extrabold text-[#5D8700] dark:text-[#C8F169] mt-2">
                {pricing?.business_plan_price_uah ?? 499} {t.common.uah}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1">{t.billing.perMonth}</p>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
              {[
                language === 'uk' ? 'Розширена аналітика та воронка найму' : 'Advanced recruitment analytics',
                language === 'uk' ? 'Розширені інструменти керування змінами' : 'Extended shift management tools',
                language === 'uk' ? 'Пріоритетна підтримка команди' : 'Priority support',
                language === 'uk' ? 'Детальна статистика закриття змін' : 'Extended hiring statistics',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            to={user?.role === 'employer' ? '/employer/billing' : '/auth?mode=register&role=employer'}
            className="sf-btn-lime text-center py-3 rounded-xl text-sm"
          >
            {user?.role === 'employer' ? t.billing.subscribeBtn : t.home.ctaHireWorkers}
          </Link>
        </div>
      </div>

      {/* Test Gateway Notice */}
      <div className="sf-elevated rounded-2xl p-4 flex items-center gap-3 text-xs border">
        <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0" />
        <span>{t.billing.testModeBanner}</span>
      </div>

      {/* Sponsored Partners */}
      {partners.length > 0 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-display font-bold">{t.home.partnersTitle}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{t.home.partnersSub}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {partners.map((p) => (
              <div key={p.id} className="sf-surface rounded-2xl p-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/15 text-amber-500">
                    {p.badge_text}
                  </span>
                  <h3 className="font-display font-bold text-base pt-1">
                    {language === 'uk' ? p.headline_uk : p.headline_en}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {language === 'uk' ? p.offer_uk : p.offer_en}
                  </p>
                </div>
                <a
                  href={p.cta_url}
                  target="_blank"
                  rel="noreferrer"
                  className="sf-elevated border px-3.5 py-2 rounded-xl text-xs font-bold shrink-0"
                >
                  {p.name}
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
