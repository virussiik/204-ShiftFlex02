import { motion } from 'framer-motion';
import { Check, Clock, Play, Sparkles, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ApplicationStatus } from '../../types';

const LIFECYCLE_STEPS: { key: ApplicationStatus; icon: any }[] = [
  { key: 'applied', icon: Send },
  { key: 'accepted', icon: Check },
  { key: 'upcoming', icon: Clock },
  { key: 'in_progress', icon: Play },
  { key: 'completed', icon: Sparkles },
];

export function ShiftProgressStepper({ status }: { status: ApplicationStatus }) {
  const { t } = useApp();

  if (status === 'rejected' || status === 'withdrawn') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/25">
        {t.statuses[status]}
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    LIFECYCLE_STEPS.findIndex((s) => s.key === status)
  );
  const progressPct = (activeIdx / (LIFECYCLE_STEPS.length - 1)) * 100;

  return (
    <div className="w-full py-2">
      <div className="relative flex items-center justify-between">
        <div className="absolute left-4 right-4 top-4 h-1 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full bg-[#C8F169]"
          />
        </div>

        {LIFECYCLE_STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isDone = idx <= activeIdx;
          const isCurrent = idx === activeIdx;

          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center gap-1.5">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs transition-all ${
                  isCurrent
                    ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169] shadow-[0_0_16px_rgba(200,241,105,0.45)] scale-105'
                    : isDone
                    ? 'bg-[#C8F169]/25 text-[#5D8700] dark:text-[#C8F169] border-[#C8F169]/60'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span
                className={`text-[10px] sm:text-xs font-medium text-center leading-tight max-w-[68px] ${
                  isCurrent
                    ? 'text-[var(--text-primary)] font-semibold'
                    : isDone
                    ? 'text-[var(--text-secondary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {t.statuses[step.key]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
