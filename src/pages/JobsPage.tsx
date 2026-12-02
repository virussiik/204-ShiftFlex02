import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, History, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { JobCard } from '../components/ui/JobCard';
import { JobCardSkeleton } from '../components/ui/Skeletons';
import { useApp } from '../context/AppContext';
import { Job } from '../types';

export function JobsPage() {
  const { language, t, user, pushToast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(searchParams.get('city') || 'all');
  const [minPay, setMinPay] = useState(searchParams.get('minPay') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [maxDuration, setMaxDuration] = useState(searchParams.get('maxDuration') || '');
  const [scheduleType, setScheduleType] = useState(searchParams.get('scheduleType') || 'all');
  const [experience, setExperience] = useState(searchParams.get('experience') || 'all');
  const [promotedOnly, setPromotedOnly] = useState(searchParams.get('promotedOnly') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recommended');
  const [showFilters, setShowFilters] = useState(false);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<{ id: number; query: string; filters: Record<string, string> }[]>([]);

  const fetchJobs = useCallback(
    async (recordHistory = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (category !== 'all') params.set('category', category);
        if (city !== 'all') params.set('city', city);
        if (minPay) params.set('minPay', minPay);
        if (date) params.set('date', date);
        if (maxDuration) params.set('maxDuration', maxDuration);
        if (scheduleType !== 'all') params.set('scheduleType', scheduleType);
        if (experience !== 'all') params.set('experience', experience);
        if (promotedOnly) params.set('promotedOnly', 'true');
        if (sort) params.set('sort', sort);
        if (recordHistory) params.set('saveHistory', '1');

        const res = await apiRequest<{ jobs: Job[] }>(`/jobs?${params.toString()}`);
        setJobs(res.jobs);
      } catch (err: any) {
        pushToast(err.message || t.common.errorGeneric, 'error');
      } finally {
        setLoading(false);
      }
    },
    [q, category, city, minPay, date, maxDuration, scheduleType, experience, promotedOnly, sort, pushToast, t.common.errorGeneric]
  );

  useEffect(() => {
    fetchJobs(false);
  }, [fetchJobs]);

  useEffect(() => {
    if (user?.role === 'worker') {
      apiRequest<{ history: any[] }>('/worker/search-history')
        .then((res) => setHistory(res.history))
        .catch(() => {});
    }
  }, [user]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category !== 'all') params.set('category', category);
    if (city !== 'all') params.set('city', city);
    setSearchParams(params);
    fetchJobs(true);
  };

  const resetFilters = () => {
    setQ('');
    setCategory('all');
    setCity('all');
    setMinPay('');
    setDate('');
    setMaxDuration('');
    setScheduleType('all');
    setExperience('all');
    setPromotedOnly(false);
    setSort('recommended');
    setSearchParams({});
  };

  const handleToggleSave = async (jobId: number, currentlySaved: boolean) => {
    try {
      await apiRequest(`/worker/saved/${jobId}`, { method: currentlySaved ? 'DELETE' : 'POST' });
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, isSaved: !currentlySaved } : j)));
      pushToast(
        currentlySaved
          ? language === 'uk'
            ? 'Видалено зі збережених'
            : 'Removed from saved shifts'
          : language === 'uk'
          ? 'Зміну збережено'
          : 'Shift bookmarked',
        'success'
      );
    } catch (err: any) {
      pushToast(err.message || t.common.errorGeneric, 'error');
    }
  };

  const clearHistory = async () => {
    await apiRequest('/worker/search-history', { method: 'DELETE' });
    setHistory([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">{t.jobs.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{t.jobs.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/radar" className="sf-elevated hover:border-[#C8F169] border px-4 py-2 rounded-xl text-xs font-bold">
            {t.nav.radar} →
          </Link>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="sf-surface rounded-2xl p-4 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.home.searchPlaceholder}
              className="sf-input w-full pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="sf-input px-3.5 py-2.5 text-sm min-w-[150px]"
          >
            <option value="all">{t.home.cityAll}</option>
            <option value="Kyiv">Kyiv / Київ</option>
            <option value="Lviv">Lviv / Львів</option>
            <option value="Odesa">Odesa / Одеса</option>
            <option value="Kharkiv">Kharkiv / Харків</option>
            <option value="Dnipro">Dnipro / Дніпро</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="sf-input px-3.5 py-2.5 text-sm min-w-[170px]"
          >
            {Object.entries(t.categories).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 border ${
              showFilters ? 'bg-[#C8F169]/20 border-[#C8F169] text-[#4D7200] dark:text-[#C8F169]' : 'sf-elevated'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t.jobs.filters}
          </button>
          <button type="submit" className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm">
            {t.home.searchBtn}
          </button>
        </form>

        {/* Expandable Advanced Filters */}
        {showFilters && (
          <div className="pt-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">{t.jobs.minPay}</label>
              <input
                type="number"
                min={0}
                step={100}
                value={minPay}
                onChange={(e) => setMinPay(e.target.value)}
                placeholder="1000"
                className="sf-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">{t.jobs.date}</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="sf-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                {t.jobs.duration} (max)
              </label>
              <input
                type="number"
                min={1}
                max={24}
                value={maxDuration}
                onChange={(e) => setMaxDuration(e.target.value)}
                placeholder="8"
                className="sf-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">{t.jobs.schedule}</label>
              <select
                value={scheduleType}
                onChange={(e) => setScheduleType(e.target.value)}
                className="sf-input w-full px-3 py-2 text-sm"
              >
                {Object.entries(t.schedules).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">{t.jobs.experience}</label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="sf-input w-full px-3 py-2 text-sm"
              >
                {Object.entries(t.experience).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Bottom bar: Sort, Promoted toggle, Search history, Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[var(--text-secondary)]">
              {t.jobs.resultsCount} <strong className="font-mono-num text-[var(--text-primary)]">{jobs.length}</strong>
            </span>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={promotedOnly}
                onChange={(e) => setPromotedOnly(e.target.checked)}
                className="accent-[#C8F169]"
              />
              <span>{t.jobs.promotedOnly}</span>
            </label>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {t.jobs.resetFilters}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[var(--text-muted)]">{t.jobs.sortBy}:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="sf-input px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="recommended">{t.jobs.sortRecommended}</option>
              <option value="newest">{t.jobs.sortNewest}</option>
              <option value="pay_desc">{t.jobs.sortPay}</option>
              <option value="soonest">{t.jobs.sortSoonest}</option>
            </select>
          </div>
        </div>

        {/* Recent Search History for logged-in workers */}
        {history.length > 0 && (
          <div className="pt-2 border-t flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
              <History className="w-3.5 h-3.5" /> {t.jobs.searchHistory}:
            </span>
            {history.slice(0, 5).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setQ(h.query || '');
                  if (h.filters?.city) setCity(h.filters.city);
                  if (h.filters?.category) setCategory(h.filters.category);
                }}
                className="px-2.5 py-1 rounded-lg sf-elevated hover:border-[#C8F169] border"
              >
                {h.query || h.filters?.category || h.filters?.city}
              </button>
            ))}
            <button onClick={clearHistory} className="text-[var(--text-muted)] hover:underline ml-1">
              {t.jobs.clearHistory}
            </button>
          </div>
        )}
      </div>

      {/* Smart Match banner for Workers */}
      {user?.role === 'worker' && (
        <div className="sf-elevated rounded-2xl p-3.5 flex items-center gap-3 text-xs border border-[#C8F169]/30">
          <Sparkles className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169] shrink-0" />
          <span>
            <strong>Smart Match ({t.jobs.smartMatchExplain}):</strong>{' '}
            {language === 'uk'
              ? 'Кожна вакансія оцінюється прозоро за вашим профілем, навичками, районом, календарем та ставкою.'
              : 'Every shift is transparently scored against your profile skills, location, availability calendar, and rate target.'}
          </span>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="sf-surface rounded-3xl p-12 text-center space-y-3">
          <Filter className="w-10 h-10 mx-auto text-[var(--text-muted)]" />
          <h3 className="text-lg font-display font-bold">{t.jobs.noJobsFound}</h3>
          <p className="text-sm text-[var(--text-secondary)]">{t.jobs.noJobsHint}</p>
          <button onClick={resetFilters} className="sf-btn-lime px-5 py-2.5 rounded-xl text-sm mt-2">
            {t.jobs.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job, idx) => (
            <JobCard key={job.id} job={job} index={idx} onToggleSave={handleToggleSave} />
          ))}
        </div>
      )}
    </div>
  );
}
