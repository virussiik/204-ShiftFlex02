import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, KeyRound, Shield, UserCheck, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import { User } from '../types';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const initialRole = searchParams.get('role') === 'employer' ? 'employer' : 'worker';

  const { language, theme, t, loginWithToken, pushToast } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [role, setRole] = useState<'worker' | 'employer'>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Kyiv');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Hospitality & Coffee');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const redirectAfterAuth = (loggedUser: User) => {
    if (loggedUser.role === 'admin') navigate('/admin');
    else if (loggedUser.role === 'employer') navigate('/employer/dashboard');
    else navigate('/worker/dashboard');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        loginWithToken(res.token, res.user);
        pushToast(`${t.worker.welcomeBack} ${res.user.full_name}`, 'success');
        redirectAfterAuth(res.user);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
          method: 'POST',
          body: {
            email,
            password,
            role,
            fullName,
            phone,
            city,
            language,
            theme,
            ...(role === 'employer' ? { companyName, industry } : {}),
          },
        });
        loginWithToken(res.token, res.user);
        pushToast(
          language === 'uk' ? 'Акаунт створено успішно!' : 'Account created successfully!',
          'success'
        );
        redirectAfterAuth(res.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || t.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: { email: demoEmail, password: demoPassword },
      });
      loginWithToken(res.token, res.user);
      pushToast(`${t.worker.welcomeBack} ${res.user.full_name}`, 'success');
      redirectAfterAuth(res.user);
    } catch (err: any) {
      setErrorMsg(err.message || t.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="sf-surface rounded-3xl p-6 sm:p-8 space-y-6 border border-[var(--border-strong)]"
      >
        <div className="flex rounded-xl p-1 sf-elevated">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${
              mode === 'login' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.nav.signIn}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-colors ${
              mode === 'register' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {t.nav.signUp}
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-display font-bold">
            {mode === 'login' ? t.auth.loginTitle : t.auth.registerTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {mode === 'login' ? t.auth.loginSub : t.auth.registerSub}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('worker')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    role === 'worker'
                      ? 'bg-[#C8F169]/18 border-[#C8F169] text-[var(--text-primary)]'
                      : 'sf-elevated text-[var(--text-secondary)]'
                  }`}
                >
                  <Users className="w-4 h-4 mb-1.5 text-[#5D8700] dark:text-[#C8F169]" />
                  <div className="text-xs font-bold leading-snug">{t.auth.roleWorker}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('employer')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    role === 'employer'
                      ? 'bg-[#C8F169]/18 border-[#C8F169] text-[var(--text-primary)]'
                      : 'sf-elevated text-[var(--text-secondary)]'
                  }`}
                >
                  <Building2 className="w-4 h-4 mb-1.5 text-[#5D8700] dark:text-[#C8F169]" />
                  <div className="text-xs font-bold leading-snug">{t.auth.roleEmployer}</div>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  {t.auth.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="sf-input w-full px-3.5 py-2.5 text-sm"
                  placeholder="Софія Мельник"
                />
              </div>

              {role === 'employer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      {t.auth.companyName}
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="sf-input w-full px-3.5 py-2.5 text-sm"
                      placeholder="KavaLab Podil"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      {t.auth.industry}
                    </label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="sf-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.auth.city}
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="sf-input w-full px-3.5 py-2.5 text-sm"
                  >
                    <option value="Kyiv">Kyiv / Київ</option>
                    <option value="Lviv">Lviv / Львів</option>
                    <option value="Odesa">Odesa / Одеса</option>
                    <option value="Kharkiv">Kharkiv / Харків</option>
                    <option value="Dnipro">Dnipro / Дніпро</option>
                    <option value="Vinnytsia">Vinnytsia / Вінниця</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t.auth.phone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="sf-input w-full px-3.5 py-2.5 text-sm"
                    placeholder="+380671234567"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
              placeholder="name@example.ua"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sf-btn-lime w-full py-3 rounded-xl text-sm disabled:opacity-60"
          >
            {submitting
              ? t.common.loading
              : mode === 'login'
              ? t.auth.submitLogin
              : t.auth.submitRegister}
          </button>
        </form>

        {/* Instant Demo Access for Incubator Pitch */}
        <div className="pt-4 border-t space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
            <KeyRound className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
            {t.auth.quickDemoTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('worker@shiftflex.ua', 'ShiftFlex2026!')}
              className="sf-elevated hover:border-[#C8F169] border rounded-xl p-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.auth.demoWorker}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('employer@shiftflex.ua', 'ShiftFlex2026!')}
              className="sf-elevated hover:border-[#C8F169] border rounded-xl p-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.auth.demoEmployer}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => quickDemoLogin('admin@shiftflex.ua', 'AdminShift2026!')}
              className="sf-elevated hover:border-[#C8F169] border rounded-xl p-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.auth.demoAdmin}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
