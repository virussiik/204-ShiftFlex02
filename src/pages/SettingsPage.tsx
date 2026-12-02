import { useState } from 'react';
import { Globe, Lock, Moon, Sun } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const { user, language, theme, t, setLanguage, setTheme, pushToast } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/auth/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      pushToast(t.settings.savedSuccess, 'success');
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-3xl font-display font-bold">{t.settings.title}</h1>

      <div className="sf-surface rounded-3xl p-6 space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
            {t.settings.languageLabel}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setLanguage('uk');
                pushToast('Мову змінено на українську', 'success');
              }}
              className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                language === 'uk' ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]' : 'sf-elevated'
              }`}
            >
              🇺🇦 Українська
            </button>
            <button
              type="button"
              onClick={() => {
                setLanguage('en');
                pushToast('Language switched to English', 'success');
              }}
              className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                language === 'en' ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]' : 'sf-elevated'
              }`}
            >
              🇬🇧 English
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-4 border-t">
          <label className="text-sm font-bold flex items-center gap-2">
            {theme === 'dark' ? <Moon className="w-4 h-4 text-[#C8F169]" /> : <Sun className="w-4 h-4 text-[#5D8700]" />}
            {t.settings.themeLabel}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTheme('dark');
                pushToast(t.settings.savedSuccess, 'success');
              }}
              className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                theme === 'dark' ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]' : 'sf-elevated'
              }`}
            >
              {t.settings.darkMode}
            </button>
            <button
              type="button"
              onClick={() => {
                setTheme('light');
                pushToast(t.settings.savedSuccess, 'success');
              }}
              className={`p-3.5 rounded-2xl border text-sm font-bold transition-all ${
                theme === 'light' ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]' : 'sf-elevated'
              }`}
            >
              {t.settings.lightMode}
            </button>
          </div>
        </div>
      </div>

      {user && (
        <form onSubmit={handlePasswordSubmit} className="sf-surface rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-display font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
            {t.settings.securityTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.settings.currentPassword}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="sf-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.settings.newPassword}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="sf-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm">
            {t.settings.updatePasswordBtn}
          </button>
        </form>
      )}
    </div>
  );
}
