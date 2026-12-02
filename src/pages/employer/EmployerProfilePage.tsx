import { useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';

export function EmployerProfilePage() {
  const { user, language, t, refreshUser, pushToast } = useApp();
  const ep = user?.employerProfile;

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [companyName, setCompanyName] = useState(ep?.company_name || '');
  const [logoUrl, setLogoUrl] = useState(ep?.logo_url || '');
  const [industry, setIndustry] = useState(ep?.industry || '');
  const [website, setWebsite] = useState(ep?.website || '');
  const [city, setCity] = useState(ep?.city || user?.city || 'Kyiv');
  const [address, setAddress] = useState(ep?.address || '');
  const [description, setDescription] = useState(ep?.description || '');
  const [saving, setSaving] = useState(false);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900 * 1024) {
      pushToast(language === 'uk' ? 'Файл має бути до 900 KB' : 'Image must be under 900 KB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/employer/profile', {
        method: 'PUT',
        body: { fullName, phone, companyName, logoUrl, industry, website, city, address, description },
      });
      await refreshUser();
      pushToast(t.settings.savedSuccess, 'success');
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-3xl font-display font-bold">{t.employer.companyProfileTitle}</h1>

      <form onSubmit={handleSubmit} className="sf-surface rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b">
          <img
            src={logoUrl || 'https://api.dicebear.com/9.x/shapes/svg?seed=Company'}
            alt={companyName}
            className="w-20 h-20 rounded-2xl object-cover sf-elevated border border-[var(--border-strong)]"
          />
          <div className="flex-1 space-y-2 w-full">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              {t.employer.logoLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="sf-input flex-1 min-w-[200px] px-3 py-2 text-xs"
              />
              <label className="sf-elevated border hover:border-[#C8F169] px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" /> {t.worker.uploadPhoto}
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.companyNameLabel}
            </label>
            <input
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.industryLabel}
            </label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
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
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.auth.phone}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.cityLabel}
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
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.websiteLabel}
            </label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.ua"
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
            {t.employer.addressLabel}
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
            {t.employer.companyDescLabel}
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="sf-input w-full p-3.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="sf-btn-lime px-6 py-2.5 rounded-xl text-sm inline-flex items-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? t.common.loading : t.common.save}
          </button>
        </div>
      </form>
    </div>
  );
}
