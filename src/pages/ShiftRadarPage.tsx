import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Crosshair,
  Flame,
  Layers,
  LayoutGrid,
  List,
  Map as MapIcon,
  MapPin,
  Radar,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { FuturisticRadarMap, haversineKm } from '../components/radar/FuturisticRadarMap';
import { useApp } from '../context/AppContext';
import { Job } from '../types';

const CITY_CENTERS: Record<string, { lat: number; lng: number; zoom: number }> = {
  all: { lat: 49.0, lng: 31.4, zoom: 6 },
  Kyiv: { lat: 50.4501, lng: 30.5234, zoom: 12 },
  Lviv: { lat: 49.8419, lng: 24.0315, zoom: 13 },
  Odesa: { lat: 46.4825, lng: 30.7233, zoom: 13 },
  Kharkiv: { lat: 49.9935, lng: 36.2304, zoom: 12 },
  Dnipro: { lat: 48.4647, lng: 35.0462, zoom: 12 },
};

export function ShiftRadarPage() {
  const { language, theme, t, pushToast } = useApp();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [city, setCity] = useState('Kyiv');
  const [category, setCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [mapEngine, setMapEngine] = useState<'radar' | 'street'>('radar');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'granted' | 'denied'>('idle');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (city !== 'all') params.set('city', city);
    if (category !== 'all') params.set('category', category);

    apiRequest<{ jobs: Job[] }>(`/jobs?${params.toString()}`)
      .then((res) => {
        setJobs(res.jobs);
        if (res.jobs.length > 0) {
          setSelectedJob((prev) => res.jobs.find((j) => j.id === prev?.id) || res.jobs[0]);
        } else {
          setSelectedJob(null);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [city, category]);

  // Initialize or clean up Leaflet Street Map only when mapEngine === 'street' and viewMode !== 'list'
  useEffect(() => {
    if (viewMode === 'list' || mapEngine !== 'street') {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersLayerRef.current = null;
      }
      return;
    }

    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const center = CITY_CENTERS[city] || CITY_CENTERS.Kyiv;
      const map = L.map(mapContainerRef.current, {
        center: [center.lat, center.lng],
        zoom: center.zoom,
        zoomControl: true,
      });

      const tileUrl =
        theme === 'dark'
          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
          : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

      const tl = L.tileLayer(tileUrl, {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      let tileErrors = 0;
      tl.on('tileerror', () => {
        tileErrors += 1;
        if (tileErrors >= 4) {
          setMapEngine('radar');
          pushToast(
            language === 'uk'
              ? 'Провайдер вуличних тайлів недоступний — увімкнено Radar Vector.'
              : 'Street tiles unavailable — switched to Radar Vector mode.',
            'info'
          );
        }
      });

      tileLayerRef.current = tl;
      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    } else {
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    }
  }, [viewMode, mapEngine]);

  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return;
    const nextUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    tileLayerRef.current.setUrl(nextUrl);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    const target = CITY_CENTERS[city] || CITY_CENTERS.Kyiv;
    mapRef.current.flyTo([target.lat, target.lng], target.zoom, { duration: 0.7 });
  }, [city]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userCoords) {
      const userMarker = L.divIcon({
        className: 'sf-user-pin',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#38bdf8;border:3px solid #fff;box-shadow:0 0 14px rgba(56,189,248,0.8)"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      L.marker([userCoords.lat, userCoords.lng], { icon: userMarker }).addTo(layer);
    }

    jobs.forEach((job) => {
      const isSelected = selectedJob?.id === job.id;
      const isPromoted = job.is_promoted;
      const bg = isSelected || isPromoted ? '#C8F169' : '#151922';
      const fg = isSelected || isPromoted ? '#090D04' : '#F5F7FA';
      const border = isSelected ? '#FFFFFF' : '#C8F169';

      const icon = L.divIcon({
        className: 'sf-radar-marker',
        html: `
          <div style="position:relative;display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:9999px;background:${bg};color:${fg};border:2px solid ${border};font-family:'JetBrains Mono',monospace;font-weight:800;font-size:11px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.45);transform:translate(-50%,-50%);cursor:pointer;">
            ${isPromoted ? '⚡' : ''}
            <span>${job.pay_amount}₴</span>
          </div>
        `,
        iconSize: [70, 28],
        iconAnchor: [35, 14],
      });

      const marker = L.marker([job.lat, job.lng], { icon }).addTo(layer);
      marker.on('click', () => {
        setSelectedJob(job);
        map.panTo([job.lat, job.lng], { animate: true });
      });
    });
  }, [jobs, selectedJob, userCoords, mapEngine]);

  const requestUserLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('denied');
      pushToast(t.radar.locationDenied, 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setLocationStatus('granted');
        setCity('all');
        if (mapRef.current) {
          mapRef.current.flyTo([coords.lat, coords.lng], 13, { duration: 0.9 });
        }
        pushToast(t.radar.locationActive, 'success');
      },
      () => {
        setLocationStatus('denied');
        pushToast(t.radar.locationDenied, 'info');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const selectedTitle = useMemo(() => {
    if (!selectedJob) return '';
    return language === 'uk' ? selectedJob.title_uk || selectedJob.title : selectedJob.title;
  }, [selectedJob, language]);

  const selectedDistance = useMemo(() => {
    if (!selectedJob || !userCoords) return null;
    return haversineKm(userCoords.lat, userCoords.lng, selectedJob.lat, selectedJob.lng);
  }, [selectedJob, userCoords]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Top Radar Header */}
      <div className="sf-surface rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-[var(--border-strong)] relative overflow-hidden">
        <div className="space-y-1.5 relative z-10">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-widest uppercase text-[#5D8700] dark:text-[#C8F169]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="sf-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#C8F169]" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#C8F169]" />
            </span>
            {t.radar.title}
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold">{t.radar.subtitle}</h1>
          <p className="text-xs text-[var(--text-muted)] max-w-2xl">
            {language === 'uk'
              ? 'Інтерактивний векторний радар із підтримкою вуличної карти та чітким маркуванням демонстраційних змін (ДЕМО-ДАНІ).'
              : 'Interactive vector Shift Radar with optional street map mode and clearly labeled demonstration shifts (DEMO DATA).'}
          </p>
        </div>

        {/* Radar Controls */}
        <div className="flex flex-wrap items-center gap-2.5 relative z-10">
          <button
            type="button"
            onClick={requestUserLocation}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
              locationStatus === 'granted'
                ? 'bg-[#C8F169]/20 border-[#C8F169] text-[#4D7200] dark:text-[#C8F169]'
                : 'sf-elevated hover:border-[#C8F169]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            {t.radar.requestLocation}
          </button>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="sf-input px-3 py-2 text-xs font-semibold"
            aria-label={t.radar.manualCity}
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
            className="sf-input px-3 py-2 text-xs font-semibold"
          >
            {Object.entries(t.categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          {/* Map Layer Mode Toggle */}
          {viewMode !== 'list' && (
            <button
              type="button"
              onClick={() => setMapEngine(mapEngine === 'radar' ? 'street' : 'radar')}
              className="sf-elevated border hover:border-[#C8F169] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
              title="Toggle Radar Vector / Street Map"
            >
              <Layers className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
              <span>
                {mapEngine === 'radar'
                  ? language === 'uk'
                    ? 'Вулична карта'
                    : 'Street Map'
                  : 'Radar Vector'}
              </span>
            </button>
          )}

          {/* View Mode Toggle */}
          <div className="sf-elevated p-1 rounded-xl flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              aria-label={t.radar.splitToggle}
              title={t.radar.splitToggle}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                viewMode === 'split' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.radar.splitToggle}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-label={t.radar.mapToggle}
              title={t.radar.mapToggle}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                viewMode === 'map' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.radar.mapToggle}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label={t.radar.listToggle}
              title={t.radar.listToggle}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-[#C8F169] text-[#090D04]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.radar.listToggle}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Radar Canvas + Live Feed */}
      <div
        className={`grid gap-5 ${
          viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {viewMode !== 'list' && (
          <div className={`${viewMode === 'split' ? 'lg:col-span-7' : 'w-full'} space-y-4`}>
            <div className="sf-surface rounded-3xl overflow-hidden relative border border-[var(--border-strong)] shadow-2xl">
              {mapEngine === 'radar' ? (
                <FuturisticRadarMap
                  jobs={jobs}
                  selectedJob={selectedJob}
                  onSelectJob={(job) => setSelectedJob(job)}
                  city={city}
                  userCoords={userCoords}
                />
              ) : (
                <div ref={mapContainerRef} className="w-full h-[420px] sm:h-[500px]" />
              )}
            </div>

            {/* Selected Marker Docked Card (never occludes map pins) */}
            <AnimatePresence mode="wait">
              {selectedJob && (
                <motion.div
                  key={selectedJob.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="sf-surface rounded-2xl p-4 sm:p-5 shadow-xl border border-[#C8F169]/60 relative"
                >
                  <button
                    onClick={() => setSelectedJob(null)}
                    className="absolute top-3.5 right-3.5 p-1 rounded-lg hover:bg-[var(--bg-elevated)]"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2 mb-1.5 pr-8 flex-wrap">
                    {selectedJob.is_promoted && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#C8F169] text-[#090D04] inline-flex items-center gap-1">
                        <Flame className="w-3 h-3" /> {t.jobs.promotedBadge}
                      </span>
                    )}
                    {selectedJob.is_demo && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold sf-elevated text-[var(--text-muted)]">
                        {t.jobs.demoBadge}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-[var(--text-secondary)] truncate">
                      {selectedJob.company_name}
                    </span>
                    {selectedDistance !== null && (
                      <span className="text-[11px] font-mono-num text-sky-400 font-bold">
                        · {selectedDistance} km
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-bold text-base sm:text-lg leading-snug pr-6">{selectedTitle}</h3>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[var(--text-secondary)] mt-3">
                    <div className="flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169] shrink-0" />
                      <span className="truncate">{selectedJob.city}, {selectedJob.address}</span>
                    </div>
                    <div className="flex items-center gap-1 font-mono-num">
                      <Clock className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169] shrink-0" />
                      {selectedJob.shift_date} · {selectedJob.start_time}
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                      {Math.max(0, selectedJob.positions_total - selectedJob.positions_filled)} {t.jobs.spotsLeft}
                    </div>
                    <div className="font-mono-num font-extrabold text-sm text-[#5D8700] dark:text-[#C8F169]">
                      {selectedJob.pay_amount} {t.common.uah} ({selectedJob.pay_per_hour} {t.jobs.perHour})
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-muted)]">{t.categories[selectedJob.category]}</span>
                    <Link
                      to={`/jobs/${selectedJob.id}`}
                      className="sf-btn-lime px-4 py-2 rounded-xl text-xs"
                    >
                      {t.jobs.viewDetails}
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Animated Live Job Feed */}
        {viewMode !== 'map' && (
          <div className={`${viewMode === 'split' ? 'lg:col-span-5' : 'w-full'} space-y-3`}>
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-sm font-display font-bold">
                <Radar className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
                {t.radar.liveFeed}
              </div>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">{jobs.length}</span>
            </div>

            <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
              {loading ? (
                [1, 2, 3].map((i) => <div key={i} className="sf-surface rounded-2xl h-32 animate-pulse" />)
              ) : jobs.length === 0 ? (
                <div className="sf-surface rounded-2xl p-8 text-center text-sm text-[var(--text-secondary)]">
                  {t.jobs.noJobsFound}
                </div>
              ) : (
                jobs.map((job, idx) => {
                  const isActive = selectedJob?.id === job.id;
                  const title = language === 'uk' ? job.title_uk || job.title : job.title;
                  const dist = userCoords ? haversineKm(userCoords.lat, userCoords.lng, job.lat, job.lng) : null;
                  return (
                    <motion.div
                      key={job.id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => {
                        setSelectedJob(job);
                        if (mapRef.current) {
                          mapRef.current.flyTo([job.lat, job.lng], 14, { duration: 0.6 });
                        }
                      }}
                      className={`sf-surface rounded-2xl p-4 cursor-pointer transition-all ${
                        isActive
                          ? 'ring-2 ring-[#C8F169] bg-[#C8F169]/6'
                          : 'hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {idx < 2 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#C8F169] text-[#090D04] text-[9px] font-extrabold">
                                {t.radar.newOpportunity}
                              </span>
                            )}
                            {job.is_demo && (
                              <span className="px-1.5 py-0.5 rounded sf-elevated text-[9px] font-bold text-[var(--text-muted)]">
                                {t.jobs.demoBadge}
                              </span>
                            )}
                            <span className="text-xs text-[var(--text-secondary)] truncate">
                              {job.company_name}
                            </span>
                            {dist !== null && (
                              <span className="text-[11px] font-mono-num text-sky-400 font-semibold">
                                · {dist} km
                              </span>
                            )}
                          </div>
                          <h4 className="font-display font-bold text-sm leading-snug truncate">{title}</h4>
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 flex-wrap">
                            <span>{job.city}{job.district ? `, ${job.district}` : ''}</span>
                            <span>•</span>
                            <span className="font-mono-num">{job.shift_date} {job.start_time}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono-num font-extrabold text-base text-[#5D8700] dark:text-[#C8F169]">
                            {job.pay_amount} {t.common.uah}
                          </div>
                          <div className="text-[10px] font-mono-num text-[var(--text-muted)]">
                            {job.pay_per_hour} {t.jobs.perHour}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)] inline-flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
                          {Math.max(0, job.positions_total - job.positions_filled)} {t.jobs.spotsLeft}
                        </span>
                        <Link
                          to={`/jobs/${job.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-bold text-[#5D8700] dark:text-[#C8F169] hover:underline"
                        >
                          {t.jobs.viewDetails} →
                        </Link>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
