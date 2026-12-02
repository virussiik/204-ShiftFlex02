import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { Job, JobCategory } from '../../types';

export function EmployerJobFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { language, t, user, pushToast } = useApp();

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [title, setTitle] = useState('');
  const [titleUk, setTitleUk] = useState('');
  const [description, setDescription] = useState('');
  const [descriptionUk, setDescriptionUk] = useState('');
  const [category, setCategory] = useState<JobCategory>('hospitality');
  const [city, setCity] = useState(user?.city || 'Kyiv');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [shiftDate, setShiftDate] = useState(tomorrow);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('18:00');
  const [payAmount, setPayAmount] = useState(1600);
  const [positionsTotal, setPositionsTotal] = useState(2);
  const [experienceRequired, setExperienceRequired] = useState<'none' | 'basic' | 'experienced'>('none');
  const [requirementsText, setRequirementsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      apiRequest<{ job: Job }>(`/jobs/${id}`)
        .then((res) => {
          const j = res.job;
          setTitle(j.title);
          setTitleUk(j.title_uk || '');
          setDescription(j.description);
          setDescriptionUk(j.description_uk || '');
          setCategory(j.category);
          setCity(j.city);
          setDistrict(j.district || '');
          setAddress(j.address);
          setShiftDate(j.shift_date);
          setStartTime(j.start_time);
          setEndTime(j.end_time);
          setPayAmount(j.pay_amount);
          setPositionsTotal(j.positions_total);
          setExperienceRequired(j.experience_required);
          setRequirementsText((j.requirements || []).join(', '));
        })
        .catch(() => {});
    }
  }, [id, isEdit]);

  const calcHours = () => {
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    let diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) diff += 24 * 60;
    return Math.max(1, Math.round((diff / 60) * 10) / 10);
  };

  const hours = calcHours();
  const hourly = Math.round(payAmount / hours);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: title.trim() || titleUk.trim(),
        title_uk: titleUk.trim() || title.trim(),
        description: description.trim() || descriptionUk.trim(),
        description_uk: descriptionUk.trim() || description.trim(),
        category,
        city,
        district,
        address,
        shift_date: shiftDate,
        start_time: startTime,
        end_time: endTime,
        pay_amount: Number(payAmount),
        positions_total: Number(positionsTotal),
        experience_required: experienceRequired,
        requirements: requirementsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEdit) {
        await apiRequest(`/jobs/${id}`, { method: 'PATCH', body: payload });
        pushToast(language === 'uk' ? 'Зміну оновлено' : 'Shift updated', 'success');
      } else {
        await apiRequest('/jobs', { method: 'POST', body: payload });
        pushToast(language === 'uk' ? 'Зміну опубліковано!' : 'Shift published!', 'success');
      }
      navigate('/employer/jobs');
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">
          {isEdit ? t.employer.editJobTitle : t.employer.createJobTitle}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="sf-surface rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.jobTitleUk}
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={titleUk}
              onChange={(e) => {
                setTitleUk(e.target.value);
                if (!title) setTitle(e.target.value);
              }}
              placeholder="Бариста на вихідну зміну"
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.jobTitleEn}
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekend Barista Shift"
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.jobDescUk}
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={descriptionUk}
              onChange={(e) => {
                setDescriptionUk(e.target.value);
                if (!description) setDescription(e.target.value);
              }}
              className="sf-input w-full p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.jobDescEn}
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="sf-input w-full p-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.categoryLabel}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as JobCategory)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            >
              {Object.entries(t.categories)
                .filter(([k]) => k !== 'all')
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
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
              <option value="Vinnytsia">Vinnytsia / Вінниця</option>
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
              placeholder="Podil"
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
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="вул. Сагайдачного, 24"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.dateLabel}
            </label>
            <input
              type="date"
              required
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.startTimeLabel}
            </label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.endTimeLabel}
            </label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.payAmountLabel}
            </label>
            <input
              type="number"
              required
              min={100}
              step={50}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
            />
            <div className="text-[11px] font-mono-num text-[#5D8700] dark:text-[#C8F169] mt-1">
              {hours}{t.jobs.hoursShort} · ≈ {hourly} {t.jobs.perHour}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.positionsLabel}
            </label>
            <input
              type="number"
              required
              min={1}
              max={100}
              value={positionsTotal}
              onChange={(e) => setPositionsTotal(Number(e.target.value))}
              className="sf-input w-full px-3.5 py-2.5 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
              {t.employer.experienceLabel}
            </label>
            <select
              value={experienceRequired}
              onChange={(e) => setExperienceRequired(e.target.value as any)}
              className="sf-input w-full px-3.5 py-2.5 text-sm"
            >
              <option value="none">{t.experience.none}</option>
              <option value="basic">{t.experience.basic}</option>
              <option value="experienced">{t.experience.experienced}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
            {t.employer.requirementsLabel}
          </label>
          <input
            type="text"
            value={requirementsText}
            onChange={(e) => setRequirementsText(e.target.value)}
            placeholder="Barista, POS Terminal, Customer Service"
            className="sf-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => navigate('/employer/jobs')} className="sf-elevated px-5 py-2.5 rounded-xl text-sm font-bold">
            {t.common.cancel}
          </button>
          <button type="submit" disabled={saving} className="sf-btn-lime px-6 py-2.5 rounded-xl text-sm inline-flex items-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? t.common.loading : isEdit ? t.employer.saveChangesBtn : t.employer.publishBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
