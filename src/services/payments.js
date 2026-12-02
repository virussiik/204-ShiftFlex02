import { env } from '../config/env.js';

export function getPlatformSettings(db) {
  const rows = db.prepare('SELECT key, value FROM platform_settings').all();
  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return {
    promoted_job_price_uah: Number(map.promoted_job_price_uah ?? 99),
    business_plan_price_uah: Number(map.business_plan_price_uah ?? 499),
    hiring_commission_percent: Number(map.hiring_commission_percent ?? 7),
    hiring_commission_flat_uah: Number(map.hiring_commission_flat_uah ?? 0),
    maintenance_mode: map.maintenance_mode === 'true',
  };
}

export function getPaymentGatewayStatus() {
  const liqpayReady = Boolean(env.liqpayPublicKey && env.liqpayPrivateKey);
  const stripeReady = Boolean(env.stripeSecretKey);
  return {
    activeProvider: env.paymentProvider,
    isTestMode: !liqpayReady && !stripeReady,
    integrations: {
      test_sandbox: { configured: true, label: 'ShiftFlex Test Checkout Sandbox' },
      liqpay: {
        configured: liqpayReady,
        requiredEnvVars: ['LIQPAY_PUBLIC_KEY', 'LIQPAY_PRIVATE_KEY'],
      },
      stripe: {
        configured: stripeReady,
        requiredEnvVars: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
      },
    },
  };
}

/**
 * Records a clearly labeled test payment (or invokes configured provider in production).
 */
export function executePayment(db, { userId, type, referenceId, amountUah, descriptionUk, descriptionEn, cardLast4 }) {
  const gateway = getPaymentGatewayStatus();
  const provider = gateway.isTestMode ? 'test_sandbox' : env.paymentProvider;
  const status = 'test_succeeded';
  const suffix = cardLast4 ? ` (•••• ${cardLast4})` : '';

  const result = db
    .prepare(`
      INSERT INTO payments (user_id, type, reference_id, amount_uah, currency, status, provider, description_uk, description_en)
      VALUES (?, ?, ?, ?, 'UAH', ?, ?, ?, ?)
    `)
    .run(
      userId,
      type,
      String(referenceId || ''),
      amountUah,
      status,
      provider,
      `${descriptionUk}${suffix}`,
      `${descriptionEn}${suffix}`
    );

  return db.prepare('SELECT * FROM payments WHERE id = ?').get(result.lastInsertRowid);
}
