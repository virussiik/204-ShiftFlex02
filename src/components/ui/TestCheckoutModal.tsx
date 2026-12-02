import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface TestCheckoutModalProps {
  open: boolean;
  title: string;
  description: string;
  amountUah: number;
  onClose: () => void;
  onConfirm: (cardLast4: string) => Promise<void>;
}

export function TestCheckoutModal({
  open,
  title,
  description,
  amountUah,
  onClose,
  onConfirm,
}: TestCheckoutModalProps) {
  const { language, t } = useApp();
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, '');
    const last4 = digits.slice(-4) || '4242';
    setSubmitting(true);
    try {
      await onConfirm(last4);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            className="sf-surface rounded-2xl max-w-md w-full p-6 space-y-5 relative border border-[var(--border-strong)]"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              aria-label={t.common.close}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                {language === 'uk' ? 'ТЕСТОВИЙ ПЛАТІЖНИЙ ШЛЮЗ (SANDBOX)' : 'TEST PAYMENT SANDBOX'}
              </div>
              <h3 className="text-xl font-display font-bold pt-1">{title}</h3>
              <p className="text-sm text-[var(--text-secondary)]">{description}</p>
            </div>

            <div className="sf-elevated rounded-xl p-4 flex items-center justify-between">
              <span className="text-sm text-[var(--text-secondary)]">
                {language === 'uk' ? 'До сплати (тест):' : 'Amount (Test):'}
              </span>
              <span className="font-mono-num text-2xl font-extrabold text-[#5D8700] dark:text-[#C8F169]">
                {amountUah} {t.common.uah}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  {language === 'uk' ? 'Тестова картка' : 'Test Card Number'}
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 absolute left-3 top-3 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="sf-input w-full pl-9 pr-3 py-2.5 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">MM/YY</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="sf-input w-full px-3 py-2.5 text-sm font-mono-num"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">CVC</label>
                  <input
                    type="text"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    className="sf-input w-full px-3 py-2.5 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>

              <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {language === 'uk'
                  ? 'Реальні кошти не списуються. Після підключення ключів LiqPay/Stripe у .env оплата переходить у live-режим.'
                  : 'No real funds are charged. Configure LiqPay/Stripe keys in .env to enable live processing.'}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold sf-elevated hover:opacity-90"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm disabled:opacity-60"
                >
                  {submitting
                    ? t.common.loading
                    : `${language === 'uk' ? 'Провести тест-оплату' : 'Complete Test Payment'} (${amountUah} ${t.common.uah})`}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
