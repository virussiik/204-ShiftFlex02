import { useMemo, useState } from 'react';
import { Calendar, Check, Save, Upload } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { JobCategory } from '../../types';

const ALL_CATEGORIES: JobCategory[] = [
  'hospitality',
  'retail',
  'logistics',
  'events',
  'delivery',
  'tech_support',
  'marketing',
  'cleaning',
];

const AVATAR_PRESETS = [
  'https://api.dicebear.com/9.x/notionists/svg?seed=Flex1&backgroundColor=c8f169',
  'https://api.dicebear.com/9.x/notionists/svg?seed=Flex2&backgroundColor=b6e3f4',
  'https://api.dicebear.com/9.x/notionists/svg?seed=Flex3&backgroundColor=d1d4f9',
  'https://api.dicebear.com/9.x/notionists/svg?seed=Flex4&backgroundColor=ffd5dc',
];

export function WorkerProfilePage() {
  const { user, language, t, refreshUser, pushToast } = useApp();
  const wp = user?.workerProfile;

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Kyiv');
  const [district, setDistrict] = useState(user?.district || '');
  const [headline, setHeadline] = useState(wp?.headline || '');
  const [bio, setBio] = useState(wp?.bio || '');
  const [skillsText, setSkillsText] = useState((wp?.skills || []).join(', '));
  const [preferredCats, setPreferredCats] = useState<string[]>(wp?.preferred_categories || []);
  const [preferredLocsText, setPreferredLocsText] = useState((wp?.preferred_locations || []).join(', '));
  const [desiredRate, setDesiredRate] = useState(wp?.desired_hourly_rate || 180);
  const [expYears, setExpYears] = useState(wp?.experience_years || 0);
  const [expSummary, setExpSummary] = useState(wp?.experience_summary || '');
  const [availability, setAvailability] = useState<Record<string, string[]>>(wp?.availability || {});
  const [saving, setSaving] = useState(false);

  const upcomingDays = useMemo(() => {
    const list: string[] = [];
    for (let i = 0; i < 10; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      list.push(d.toISOString().slice(0, 10));
    }
    return list;
  }, []);

  const toggleCategory = (cat: string) => {
    setPreferredCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleSlot = (dateStr: string, slot: string) => {
    setAvailability((prev) => {
      const current = prev[dateStr] || [];
      const next = current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot];
      return { ...prev, [dateStr]: next };
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900 * 1024) {
      pushToast(language === 'uk' ? 'Файл має бути до 900 KB' : 'Image must be under 900 KB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const preferredLocations = preferredLocsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiRequest<{ newlyUnlocked: any[] }>('/worker/profile', {
        method: 'PUT',
        body: {
          fullName,
          avatarUrl,
          phone,
          city,
          district,
          headline,
          bio,
          skills,
          preferredCategories: preferredCats,
          preferredLocations,
          desiredHourlyRate: Number(desiredRate),
          experienceYears: Number(expYears),
          experienceSummary: expSummary,
          availability,
        },
      });
      await refreshUser();
      pushToast(t.settings.savedSuccess, 'success');
      if (res.newlyUnlocked?.length) {
        pushToast(
          `🏆 ${language === 'uk' ? 'Нове досягнення:' : 'Unlocked:'} ${
            language === 'uk' ? res.newlyUnlocked[0].title_uk : res.newlyUnlocked[0].title_en
          }`,
          'success'
        );
      }
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">{t.worker.profileTitle}</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          {language === 'uk'
            ? 'Заповнений профіль підвищує точність Smart Match і відкриває бейдж «Профіль Про».'
            : 'A complete profile sharpens Smart Match recommendations and unlocks the Profile Pro badge.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="sf-surface rounded-3xl p-6 space-y-5">
          {/* Avatar + Basic */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-5 border-b">
            <img
              src={avatarUrl || AVATAR_PRESETS[0]}
              alt={fullName}
              className="w-20 h-20 rounded-2xl object-cover sf-elevated border border-[var(--border-strong)]"
            />
            <div className="space-y-2.5 flex-1 w-full">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                {t.worker.avatarUrlLabel}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAvatarUrl(preset)}
                    className={`w-9 h-9 rounded-xl overflow-hidden border-2 ${
                      avatarUrl === preset ? 'border-[#C8F169]' : 'border-transparent'
                    }`}
                  >
                    <img src={preset} alt="Preset" className="w-full h-full object-cover" />
                  </button>
                ))}
                <label className="sf-elevated hover:border-[#C8F169] border px-3 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" /> {t.worker.uploadPhoto}
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.employer.districtLabel}
              </label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="sf-input w-full px-3.5 py-2.5 text-sm"
                placeholder="Podil"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.worker.headlineLabel}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.worker.bioLabel}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="sf-input w-full p-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.worker.skillsLabel}
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Barista, POS Terminal, English B2"
                className="sf-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.worker.preferredLocsLabel}
              </label>
              <input
                type="text"
                value={preferredLocsText}
                onChange={(e) => setPreferredLocsText(e.target.value)}
                placeholder="Kyiv, Podil"
                className="sf-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.worker.desiredRateLabel}
              </label>
              <input
                type="number"
                min={50}
                value={desiredRate}
                onChange={(e) => setDesiredRate(Number(e.target.value))}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                {t.worker.expYearsLabel}
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={expYears}
                onChange={(e) => setExpYears(Number(e.target.value))}
                className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
              {t.worker.preferredCatsLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const selected = preferredCats.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                      selected
                        ? 'bg-[#C8F169] text-[#090D04] border-[#C8F169]'
                        : 'sf-elevated text-[var(--text-secondary)]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    {t.categories[cat]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Availability Calendar */}
        <div className="sf-surface rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-lg font-display font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#5D8700] dark:text-[#C8F169]" />
              {t.worker.calendarTitle}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">{t.worker.calendarHint}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {upcomingDays.map((dateStr) => {
              const slots = availability[dateStr] || [];
              return (
                <div key={dateStr} className="sf-elevated rounded-2xl p-3 space-y-2">
                  <div className="font-mono-num text-xs font-bold text-center">{dateStr.slice(5)}</div>
                  <div className="flex flex-col gap-1.5">
                    {(['morning', 'day', 'evening'] as const).map((slot) => {
                      const active = slots.includes(slot);
                      const label =
                        slot === 'morning'
                          ? t.worker.morningSlot
                          : slot === 'day'
                          ? t.worker.daySlot
                          : t.worker.eveningSlot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => toggleSlot(dateStr, slot)}
                          className={`py-1 px-2 rounded-lg text-[11px] font-semibold transition-colors ${
                            active
                              ? 'bg-[#C8F169] text-[#090D04]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="sf-btn-lime px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? t.common.loading : t.worker.saveProfile}
          </button>
        </div>
      </form>
    </div>
  );
}
