import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { language, t } = useApp();

  return (
    <footer className="border-t bg-[var(--bg-surface)] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3 md:col-span-1">
          <BrandLogo size="md" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">{t.brand.tagline}</p>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {language === 'uk'
              ? 'Гнучкий маркетплейс погодинних і денних змін для студентів, фрилансерів і локального бізнесу.'
              : 'Flexible shift marketplace connecting students, part-time talent, and local businesses.'}
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#C8F169]/18 text-[#4D7200] dark:text-[#C8F169] border border-[#C8F169]/40">
            <Sparkles className="w-3 h-3" />
            {t.brand.incubatorBadge}
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {t.nav.forWorkers}
          </h4>
          <ul className="space-y-2 text-[var(--text-secondary)]">
            <li><Link to="/jobs" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.findShifts}</Link></li>
            <li><Link to="/radar" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.radar}</Link></li>
            <li><Link to="/worker/quests" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.quests}</Link></li>
            <li><Link to="/auth?mode=register&role=worker" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.signUp}</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {t.nav.forEmployers}
          </h4>
          <ul className="space-y-2 text-[var(--text-secondary)]">
            <li><Link to="/auth?mode=register&role=employer" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.home.ctaHireWorkers}</Link></li>
            <li><Link to="/employer/jobs/new" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.postShift}</Link></li>
            <li><Link to="/pricing" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.pricing}</Link></li>
            <li><Link to="/employer/billing" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.billing}</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-[var(--text-muted)]">
            {language === 'uk' ? 'Платформа' : 'Platform'}
          </h4>
          <ul className="space-y-2 text-[var(--text-secondary)]">
            <li><Link to="/auth?mode=login" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.signIn}</Link></li>
            <li><Link to="/settings" className="hover:text-[#5D8700] dark:hover:text-[#C8F169]">{t.nav.settings}</Link></li>
            <li className="text-xs text-[var(--text-muted)]">support@shiftflex.ua</li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 px-4 sm:px-6 text-center text-xs text-[var(--text-muted)]">
        © {new Date().getFullYear()} ShiftFlex — {t.brand.tagline}
      </div>
    </footer>
  );
}
