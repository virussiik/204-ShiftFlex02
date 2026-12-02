import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be defined in environment variables');
  }
  console.warn('[ShiftFlex] Warning: JWT_SECRET is missing in .env; generating ephemeral dev secret.');
}

import crypto from 'node:crypto';
const devFallbackSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

export const env = {
  rootDir,
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: devFallbackSecret,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbPath: path.resolve(rootDir, process.env.DB_PATH || './backend/data/shiftflex.sqlite'),
  paymentProvider: process.env.PAYMENT_PROVIDER || 'test_sandbox',
  liqpayPublicKey: process.env.LIQPAY_PUBLIC_KEY || '',
  liqpayPrivateKey: process.env.LIQPAY_PRIVATE_KEY || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  aiProvider: process.env.AI_PROVIDER || 'rule_based',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
};
