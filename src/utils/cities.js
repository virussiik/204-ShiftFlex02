export const UKRAINE_CITIES = {
  Kyiv: { lat: 50.4501, lng: 30.5234, uk: 'Київ', en: 'Kyiv' },
  Lviv: { lat: 49.8397, lng: 24.0297, uk: 'Львів', en: 'Lviv' },
  Odesa: { lat: 46.4825, lng: 30.7233, uk: 'Одеса', en: 'Odesa' },
  Kharkiv: { lat: 49.9935, lng: 36.2304, uk: 'Харків', en: 'Kharkiv' },
  Dnipro: { lat: 48.4647, lng: 35.0462, uk: 'Дніпро', en: 'Dnipro' },
  Vinnytsia: { lat: 49.2331, lng: 28.4682, uk: 'Вінниця', en: 'Vinnytsia' },
};

export function getCityCoords(cityName) {
  const entry = UKRAINE_CITIES[cityName];
  if (entry) {
    return {
      lat: entry.lat + (Math.random() - 0.5) * 0.015,
      lng: entry.lng + (Math.random() - 0.5) * 0.02,
    };
  }
  return { lat: 50.4501, lng: 30.5234 };
}

export function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function calcDurationHours(startTime, endTime) {
  const [sh, sm] = String(startTime || '09:00').split(':').map(Number);
  const [eh, em] = String(endTime || '17:00').split(':').map(Number);
  let startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  if (endMin <= startMin) {
    endMin += 24 * 60;
  }
  return Math.max(1, Math.round(((endMin - startMin) / 60) * 10) / 10);
}

export function inferScheduleType(startTime) {
  const hour = Number(String(startTime || '12:00').split(':')[0]);
  if (hour < 10) return 'morning';
  if (hour < 15) return 'day';
  if (hour < 20) return 'evening';
  return 'night';
}
