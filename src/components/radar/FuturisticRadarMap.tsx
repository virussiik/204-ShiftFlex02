import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, LocateFixed, Minus, Plus, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Job } from '../../types';

interface FuturisticRadarMapProps {
  jobs: Job[];
  selectedJob: Job | null;
  onSelectJob: (job: Job) => void;
  city: string;
  userCoords: { lat: number; lng: number } | null;
}

interface CityBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  centerLat: number;
  centerLng: number;
  districts: { name: string; lat: number; lng: number }[];
  waterPath?: string;
  arterialPaths: string[];
}

const CITY_MAP_DATA: Record<string, CityBounds> = {
  Kyiv: {
    minLat: 50.41,
    maxLat: 50.52,
    minLng: 30.42,
    maxLng: 30.60,
    centerLat: 50.455,
    centerLng: 30.515,
    districts: [
      { name: 'Podil', lat: 50.468, lng: 30.517 },
      { name: 'Obolon', lat: 50.503, lng: 30.505 },
      { name: 'Shevchenkivskyi', lat: 50.455, lng: 30.478 },
      { name: 'Pecherskyi', lat: 50.432, lng: 30.542 },
      { name: 'UNIT.City', lat: 50.471, lng: 30.456 },
    ],
    // Stylized Dnipro River curve across Kyiv
    waterPath: 'M 635 -10 C 660 120, 725 220, 740 340 C 755 460, 785 520, 820 610 L 920 610 L 920 -10 Z',
    arterialPaths: [
      'M 80 260 Q 340 240 690 270',
      'M 180 40 Q 420 220 510 580',
      'M 520 20 C 510 190, 560 320, 540 580',
      'M 120 430 Q 410 380 755 360',
    ],
  },
  Lviv: {
    minLat: 49.80,
    maxLat: 49.87,
    minLng: 23.98,
    maxLng: 24.08,
    centerLat: 49.841,
    centerLng: 24.031,
    districts: [
      { name: 'Rynok Sq', lat: 49.842, lng: 24.031 },
      { name: 'Halytskyi', lat: 49.835, lng: 24.028 },
      { name: 'Zaliznychnyi', lat: 49.838, lng: 23.995 },
      { name: 'Sykhiv', lat: 49.812, lng: 24.055 },
    ],
    arterialPaths: [
      'M 100 300 Q 450 280 820 240',
      'M 460 30 Q 470 300 490 560',
      'M 220 120 Q 460 300 720 460',
    ],
  },
  Odesa: {
    minLat: 46.44,
    maxLat: 46.51,
    minLng: 30.68,
    maxLng: 30.78,
    centerLat: 46.482,
    centerLng: 30.728,
    districts: [
      { name: 'Prymorskyi', lat: 46.485, lng: 30.736 },
      { name: 'Deribasivska', lat: 46.483, lng: 30.738 },
      { name: 'Fontan', lat: 46.453, lng: 30.748 },
    ],
    // Black Sea coastline on the east
    waterPath: 'M 680 -10 C 660 150, 710 310, 670 610 L 920 610 L 920 -10 Z',
    arterialPaths: [
      'M 90 210 Q 390 230 675 215',
      'M 320 30 Q 410 310 470 570',
      'M 150 420 Q 420 390 670 380',
    ],
  },
  Kharkiv: {
    minLat: 49.96,
    maxLat: 50.03,
    minLng: 36.18,
    maxLng: 36.29,
    centerLat: 49.995,
    centerLng: 36.232,
    districts: [
      { name: 'Sumska', lat: 49.999, lng: 36.234 },
      { name: 'Shevchenkivskyi', lat: 50.012, lng: 36.224 },
      { name: 'Naukovyi', lat: 50.015, lng: 36.228 },
    ],
    arterialPaths: [
      'M 100 320 Q 450 280 820 310',
      'M 450 20 L 470 580',
      'M 180 140 Q 460 290 740 460',
    ],
  },
  Dnipro: {
    minLat: 48.43,
    maxLat: 48.50,
    minLng: 34.99,
    maxLng: 35.10,
    centerLat: 48.465,
    centerLng: 35.046,
    districts: [
      { name: 'Sobornyi', lat: 48.463, lng: 35.053 },
      { name: 'Center', lat: 48.466, lng: 35.044 },
      { name: 'Most-City', lat: 48.467, lng: 35.050 },
    ],
    waterPath: 'M 490 -10 C 560 180, 620 340, 640 610 L 760 610 C 730 330, 680 160, 600 -10 Z',
    arterialPaths: [
      'M 80 310 Q 340 270 560 280',
      'M 210 120 Q 380 290 480 540',
    ],
  },
  all: {
    minLat: 45.8,
    maxLat: 51.6,
    minLng: 22.5,
    maxLng: 38.5,
    centerLat: 49.0,
    centerLng: 31.2,
    districts: [
      { name: 'Kyiv', lat: 50.4501, lng: 30.5234 },
      { name: 'Lviv', lat: 49.8397, lng: 24.0297 },
      { name: 'Odesa', lat: 46.4825, lng: 30.7233 },
      { name: 'Dnipro', lat: 48.4647, lng: 35.0462 },
      { name: 'Kharkiv', lat: 49.9935, lng: 36.2304 },
    ],
    waterPath: 'M 440 40 C 490 150, 560 270, 520 420 C 490 480, 450 530, 430 590',
    arterialPaths: [
      'M 140 220 Q 360 190 500 205',
      'M 500 205 Q 640 230 760 250',
      'M 500 205 Q 480 360 490 510',
      'M 500 205 Q 610 310 680 350',
    ],
  },
};

function project(lat: number, lng: number, bounds: CityBounds) {
  const xNorm = (lng - bounds.minLng) / (bounds.maxLng - bounds.minLng);
  const yNorm = 1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat);
  return {
    x: Math.max(48, Math.min(852, 60 + xNorm * 780)),
    y: Math.max(48, Math.min(532, 50 + yNorm * 480)),
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function FuturisticRadarMap({
  jobs,
  selectedJob,
  onSelectJob,
  city,
  userCoords,
}: FuturisticRadarMapProps) {
  const { language, t } = useApp();
  const bounds = CITY_MAP_DATA[city] || CITY_MAP_DATA.Kyiv;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const centerPoint = useMemo(() => {
    const cLat = userCoords ? userCoords.lat : bounds.centerLat;
    const cLng = userCoords ? userCoords.lng : bounds.centerLng;
    return project(cLat, cLng, bounds);
  }, [userCoords, bounds]);

  // Spread overlapping coordinates slightly so every marker stays visible & clickable
  const plottedJobs = useMemo(() => {
    const seen = new Map<string, number>();
    return jobs.map((job) => {
      const base = project(job.lat, job.lng, bounds);
      const bucket = `${Math.round(base.x / 24)}:${Math.round(base.y / 24)}`;
      const count = seen.get(bucket) || 0;
      seen.set(bucket, count + 1);
      const angle = count * 1.35;
      const offsetR = count === 0 ? 0 : 28 + count * 8;
      return {
        job,
        x: Math.max(54, Math.min(846, base.x + Math.cos(angle) * offsetR)),
        y: Math.max(54, Math.min(526, base.y + Math.sin(angle) * offsetR)),
      };
    });
  }, [jobs, bounds]);

  const selectedPlot = plottedJobs.find((p) => p.job.id === selectedJob?.id);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-220, Math.min(220, dragRef.current.origX + dx)),
      y: Math.max(-160, Math.min(160, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className="relative w-full h-[420px] sm:h-[500px] overflow-hidden select-none cursor-grab active:cursor-grabbing bg-[#090B0F] dark:bg-[#07080A] text-white"
    >
      {/* Top HUD Bar */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-20 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[11px] font-mono-num">
          <span className="w-2 h-2 rounded-full bg-[#C8F169] animate-pulse" />
          <span className="font-bold text-[#C8F169]">RADAR VECTOR</span>
          <span className="text-white/60">·</span>
          <span className="text-white/90">{city === 'all' ? 'Ukraine' : city}</span>
          <span className="text-white/60">·</span>
          <span className="text-white/80">{jobs.length} {language === 'uk' ? 'змін' : 'shifts'}</span>
        </div>

        {/* Zoom & Center Controls */}
        <div className="pointer-events-auto flex items-center gap-1 bg-black/70 backdrop-blur-md border border-white/10 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.2).toFixed(1)))}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.2).toFixed(1)))}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-[#C8F169]"
            title="Recenter"
            aria-label="Recenter radar"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Pan/Zoom Stage */}
      <div
        className="w-full h-full transition-transform duration-150 ease-out"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <svg viewBox="0 0 900 580" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="sfRadarGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#C8F169" stopOpacity="0.16" />
              <stop offset="65%" stopColor="#C8F169" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#07080A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sfWater" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#13263A" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0C1724" stopOpacity="0.95" />
            </linearGradient>
            <pattern id="sfGrid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path d="M 36 0 L 0 0 0 36" fill="none" stroke="rgba(200,241,105,0.065)" strokeWidth="1" />
            </pattern>
            <linearGradient id="sfSweep" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C8F169" stopOpacity="0" />
              <stop offset="100%" stopColor="#C8F169" stopOpacity="0.24" />
            </linearGradient>
          </defs>

          {/* Base Grid */}
          <rect width="900" height="580" fill="#0B0E14" />
          <rect width="900" height="580" fill="url(#sfGrid)" />

          {/* Stylized Water / River */}
          {bounds.waterPath && (
            <path
              d={bounds.waterPath}
              fill={city === 'all' ? 'none' : 'url(#sfWater)'}
              stroke="#1E3A5F"
              strokeWidth={city === 'all' ? '6' : '2'}
              strokeLinecap="round"
            />
          )}

          {/* City Transit Arterials */}
          {bounds.arterialPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="rgba(255,255,255,0.11)"
              strokeWidth="2.5"
              strokeDasharray={i % 2 === 0 ? undefined : '6 6'}
            />
          ))}

          {/* Radar Glow & Concentric Distance Rings */}
          <circle cx={centerPoint.x} cy={centerPoint.y} r="280" fill="url(#sfRadarGlow)" />
          {[90, 175, 260].map((r, i) => (
            <g key={r}>
              <circle
                cx={centerPoint.x}
                cy={centerPoint.y}
                r={r}
                fill="none"
                stroke="rgba(200,241,105,0.18)"
                strokeWidth="1"
                strokeDasharray="4 6"
              />
              <text
                x={centerPoint.x + r - 26}
                y={centerPoint.y - 6}
                fill="rgba(200,241,105,0.55)"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {city === 'all' ? `${(i + 1) * 150}km` : `${(i + 1) * 1.5}km`}
              </text>
            </g>
          ))}

          {/* Animated Radar Sweep Wedge */}
          <g transform={`translate(${centerPoint.x}, ${centerPoint.y})`}>
            <motion.path
              d="M 0 0 L 250 -48 A 255 255 0 0 1 250 48 Z"
              fill="url(#sfSweep)"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
            />
          </g>

          {/* District Labels */}
          {bounds.districts.map((dist) => {
            const p = project(dist.lat, dist.lng, bounds);
            return (
              <g key={dist.name} transform={`translate(${p.x}, ${p.y})`}>
                <circle r="2.5" fill="rgba(255,255,255,0.3)" />
                <text
                  y="-8"
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.45)"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Inter, sans-serif"
                >
                  {dist.name}
                </text>
              </g>
            );
          })}

          {/* Connection Beam to Selected Shift */}
          {selectedPlot && (
            <line
              x1={centerPoint.x}
              y1={centerPoint.y}
              x2={selectedPlot.x}
              y2={selectedPlot.y}
              stroke="#C8F169"
              strokeWidth="2"
              strokeDasharray="5 5"
              strokeOpacity="0.85"
            />
          )}

          {/* Radar Center / User Location Beacon */}
          <g transform={`translate(${centerPoint.x}, ${centerPoint.y})`}>
            <circle r="14" fill={userCoords ? 'rgba(56,189,248,0.22)' : 'rgba(200,241,105,0.2)'} />
            <circle
              r="6"
              fill={userCoords ? '#38BDF8' : '#C8F169'}
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </g>
        </svg>

        {/* Interactive HTML Pins Layer positioned over SVG coordinate system */}
        <div className="absolute inset-0 pointer-events-none">
          {plottedJobs.map(({ job, x, y }) => {
            const isSelected = selectedJob?.id === job.id;
            const leftPct = (x / 900) * 100;
            const topPct = (y / 580) * 100;

            return (
              <button
                key={job.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectJob(job);
                }}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group transition-all duration-200 ${
                  isSelected ? 'z-30 scale-115' : job.is_promoted ? 'z-20 hover:scale-110' : 'z-10 hover:scale-105'
                }`}
              >
                {(isSelected || job.is_promoted) && (
                  <span className="sf-pulse-ring absolute inset-0 rounded-full bg-[#C8F169]/55" />
                )}
                <span
                  className={`relative inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono-num text-[11px] font-extrabold border-2 shadow-lg whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#C8F169] text-[#090D04] border-white shadow-[0_0_24px_rgba(200,241,105,0.65)]'
                      : job.is_promoted
                      ? 'bg-[#C8F169] text-[#090D04] border-[#090D04]'
                      : 'bg-[#151922]/95 text-white border-[#C8F169]/80 hover:border-[#C8F169]'
                  }`}
                >
                  {job.is_promoted && <Flame className="w-3 h-3 shrink-0" />}
                  <span>{job.pay_amount}₴</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Legend */}
      <div className="absolute bottom-3 left-3.5 right-3.5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none text-[11px]">
        <div className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-white/75 flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C8F169]" />
            {language === 'uk' ? 'Promoted / Обрана' : 'Promoted / Selected'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#151922] border border-[#C8F169]" />
            {language === 'uk' ? 'Відкрита зміна' : 'Open Shift'}
          </span>
        </div>

        {userCoords && (
          <div className="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300 font-semibold inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {t.radar.locationActive}
          </div>
        )}
      </div>
    </div>
  );
}
