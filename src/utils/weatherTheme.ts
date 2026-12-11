import type {
  BackgroundThemeKey,
  TaskProfile,
  TemperatureUnit,
  WeatherConditionKind,
  WeatherTelemetry,
} from '../types/weather';

export interface ThemePalette {
  key: BackgroundThemeKey;
  badgeLabel: string;
  gradient: string;
  accentColor: string;
  glowColor: string;
  atmosphereHint: string;
}

const THEME_PALETTES: Record<BackgroundThemeKey, ThemePalette> = {
  sunny: {
    key: 'sunny',
    badgeLabel: 'SOLAR DAY • CLEAR SKY',
    gradient:
      'radial-gradient(circle at 18% 12%, rgba(251, 191, 36, 0.34) 0%, transparent 45%), radial-gradient(circle at 82% 20%, rgba(56, 189, 248, 0.32) 0%, transparent 48%), linear-gradient(135deg, #0c4a6e 0%, #0369a1 42%, #0284c7 72%, #d97706 115%)',
    accentColor: '#fbbf24',
    glowColor: 'rgba(251, 191, 36, 0.28)',
    atmosphereHint: 'High solar irradiance & clear sky telemetry',
  },
  rainy: {
    key: 'rainy',
    badgeLabel: 'PRECIPITATION • RAIN DECK',
    gradient:
      'radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.2) 0%, transparent 48%), radial-gradient(circle at 85% 80%, rgba(99, 102, 241, 0.24) 0%, transparent 52%), linear-gradient(135deg, #0f172a 0%, #1e293b 45%, #164e63 82%, #0f172a 100%)',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.24)',
    atmosphereHint: 'Active moisture & precipitation telemetry',
  },
  overcast: {
    key: 'overcast',
    badgeLabel: 'CLOUD DECK • OVERCAST',
    gradient:
      'radial-gradient(circle at 22% 16%, rgba(148, 163, 184, 0.26) 0%, transparent 50%), radial-gradient(circle at 80% 78%, rgba(71, 85, 105, 0.35) 0%, transparent 50%), linear-gradient(135deg, #1e293b 0%, #334155 48%, #475569 85%, #1e293b 100%)',
    accentColor: '#cbd5e1',
    glowColor: 'rgba(148, 163, 184, 0.22)',
    atmosphereHint: 'Dense cloud cover & diffused atmospheric light',
  },
  snowy: {
    key: 'snowy',
    badgeLabel: 'CRYOSPHERE • SNOWFALL',
    gradient:
      'radial-gradient(circle at 20% 15%, rgba(224, 242, 254, 0.32) 0%, transparent 48%), radial-gradient(circle at 80% 80%, rgba(125, 211, 252, 0.25) 0%, transparent 50%), linear-gradient(135deg, #1e3a5f 0%, #2c5282 48%, #3b6998 85%, #0f172a 100%)',
    accentColor: '#bae6fd',
    glowColor: 'rgba(186, 230, 253, 0.28)',
    atmosphereHint: 'Sub-zero freezing & crystalline precipitation',
  },
  night: {
    key: 'night',
    badgeLabel: 'NOCTURNAL • NIGHTTIME',
    gradient:
      'radial-gradient(circle at 18% 18%, rgba(129, 140, 248, 0.25) 0%, transparent 42%), radial-gradient(circle at 84% 75%, rgba(45, 212, 191, 0.14) 0%, transparent 48%), linear-gradient(135deg, #020617 0%, #0f172a 46%, #1e1b4b 84%, #090d1f 100%)',
    accentColor: '#a5b4fc',
    glowColor: 'rgba(129, 140, 248, 0.25)',
    atmosphereHint: 'Local solar elevation below horizon',
  },
};

export function resolveBackgroundTheme(
  condition: WeatherConditionKind,
  isDay: boolean
): ThemePalette {
  if (condition === 'rainy' || condition === 'stormy') {
    return THEME_PALETTES.rainy;
  }
  if (!isDay) {
    return THEME_PALETTES.night;
  }
  if (condition === 'snowy') {
    return THEME_PALETTES.snowy;
  }
  if (condition === 'overcast' || condition === 'mist' || condition === 'partly-cloudy') {
    return THEME_PALETTES.overcast;
  }
  return THEME_PALETTES.sunny;
}

export function formatTemperature(tempC: number, unit: TemperatureUnit): string {
  const value = unit === 'F' ? (tempC * 9) / 5 + 32 : tempC;
  return `${Math.round(value)}°${unit}`;
}

export function formatNumericTemp(tempC: number, unit: TemperatureUnit): number {
  return Math.round(unit === 'F' ? (tempC * 9) / 5 + 32 : tempC);
}

export function formatWindSpeed(kmh: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function degreesToCompass(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

export function classifyPressure(hpa: number): { label: string; tone: 'low' | 'normal' | 'high' } {
  if (hpa < 1005) return { label: 'Low System', tone: 'low' };
  if (hpa > 1022) return { label: 'High Ridge', tone: 'high' };
  return { label: 'Nominal', tone: 'normal' };
}

export function classifyAqi(usAqi: number): {
  label: string;
  tone: 'good' | 'moderate' | 'sensitive' | 'unhealthy';
  advice: string;
} {
  if (usAqi <= 50) {
    return { label: 'Good', tone: 'good', advice: 'Clean ambient air quality' };
  }
  if (usAqi <= 100) {
    return { label: 'Moderate', tone: 'moderate', advice: 'Acceptable for most activity' };
  }
  if (usAqi <= 150) {
    return {
      label: 'Sensitive Groups',
      tone: 'sensitive',
      advice: 'Reduce prolonged outdoor exertion',
    };
  }
  return {
    label: 'Unhealthy',
    tone: 'unhealthy',
    advice: 'Limit outdoor exposure & wear mask',
  };
}

export function classifyUvIndex(uv: number): {
  label: string;
  tone: 'low' | 'moderate' | 'high' | 'extreme';
  advice: string;
} {
  if (uv < 3) return { label: 'Low', tone: 'low', advice: 'Minimal UV protection needed' };
  if (uv < 6) return { label: 'Moderate', tone: 'moderate', advice: 'Use SPF 30+ midday' };
  if (uv < 8) return { label: 'High', tone: 'high', advice: 'Seek shade & sunglasses' };
  return { label: 'Very High', tone: 'extreme', advice: 'Peak UV — protect exposed skin' };
}

/** A wall-clock reading in the city: its calendar date and minutes since midnight. */
interface CityClock {
  date: string; // YYYY-MM-DD
  minutes: number;
}

/** Reads a fixed-offset label such as "UTC", "UTC+5:30" or "UTC-3" as minutes east of UTC. */
function parseUtcOffsetLabel(timezone: string): number | null {
  if (timezone === 'UTC') return 0;
  const match = /^UTC([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(timezone);
  if (!match) return null;
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === '-' ? -minutes : minutes;
}

/** What a clock in the city's timezone shows at the instant `ms`. */
function cityClockAt(ms: number, timezone: string): CityClock | null {
  const offset = parseUtcOffsetLabel(timezone);
  if (offset !== null) {
    const shifted = new Date(ms + offset * 60_000);
    return {
      date: shifted.toISOString().slice(0, 10),
      minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    };
  }
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      })
        .formatToParts(new Date(ms))
        .map((part) => [part.type, part.value])
    );
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      minutes: Number(parts.hour) * 60 + Number(parts.minute),
    };
  } catch {
    return null; // unknown timezone name
  }
}

/**
 * Sunrise/sunset times come in two shapes:
 * - Open-Meteo (timezone=auto) sends the city's own wall-clock time with no offset,
 *   e.g. "2026-12-11T08:02". It must NOT go through `new Date()`, which would read it
 *   in the viewer's timezone instead of the city's.
 * - A string with "Z" or an offset is an exact instant, converted to the city's clock.
 */
function toCityClock(iso: string, timezone: string): CityClock | null {
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(iso)) {
    const ms = Date.parse(iso);
    return Number.isNaN(ms) ? null : cityClockAt(ms, timezone);
  }
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(iso);
  return match ? { date: match[1], minutes: Number(match[2]) * 60 + Number(match[3]) } : null;
}

function formatClockMinutes(minutes: number): string {
  const hour24 = Math.floor(minutes / 60);
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} ${hour24 < 12 ? 'AM' : 'PM'}`;
}

/** Days from one YYYY-MM-DD date to another. */
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function computeDaylightInfo(
  sunriseIso: string | null,
  sunsetIso: string | null,
  timezone: string,
  nowMs: number = Date.now()
): { progressPct: number; sunriseLabel: string; sunsetLabel: string } {
  if (!sunriseIso || !sunsetIso) {
    return { progressPct: 50, sunriseLabel: '—', sunsetLabel: '—' };
  }

  const rise = toCityClock(sunriseIso, timezone);
  const set = toCityClock(sunsetIso, timezone);
  const now = cityClockAt(nowMs, timezone);

  let progressPct = 50;
  if (rise && set && now) {
    // everything measured in minutes from midnight of the sunrise's date, in the city
    const setMin = set.minutes + daysBetween(rise.date, set.date) * 1440;
    const nowMin = now.minutes + daysBetween(rise.date, now.date) * 1440;
    if (setMin > rise.minutes) {
      progressPct = Math.max(0, Math.min(100, ((nowMin - rise.minutes) / (setMin - rise.minutes)) * 100));
    }
  }

  return {
    progressPct: Math.round(progressPct),
    sunriseLabel: rise ? formatClockMinutes(rise.minutes) : '—',
    sunsetLabel: set ? formatClockMinutes(set.minutes) : '—',
  };
}

export interface TaskReadiness {
  status: 'OPTIMAL' | 'CAUTION' | 'HOLD';
  reason: string;
}

export function evaluateTaskReadiness(
  profile: TaskProfile,
  telemetry: WeatherTelemetry
): TaskReadiness {
  const isPrecip = telemetry.condition === 'rainy' || telemetry.condition === 'stormy';
  const aqi = telemetry.airQuality?.usAqi ?? 40;

  if (profile === 'drone') {
    if (isPrecip || telemetry.condition === 'snowy') {
      return { status: 'HOLD', reason: `${telemetry.conditionLabel} — unsafe for flight` };
    }
    if (telemetry.windSpeedKmh >= 30 || telemetry.condition === 'mist') {
      return {
        status: 'HOLD',
        reason: `Wind ${Math.round(telemetry.windSpeedKmh)} km/h / reduced visibility`,
      };
    }
    if (telemetry.windSpeedKmh >= 18) {
      return { status: 'CAUTION', reason: `Moderate gusts (${Math.round(telemetry.windSpeedKmh)} km/h)` };
    }
    return { status: 'OPTIMAL', reason: `Calm air (${Math.round(telemetry.windSpeedKmh)} km/h) & clear` };
  }

  if (profile === 'solar') {
    if (!telemetry.isDay) {
      return { status: 'HOLD', reason: 'Nighttime — zero solar irradiance' };
    }
    if (isPrecip || telemetry.cloudCover >= 75) {
      return { status: 'CAUTION', reason: `Cloud cover ${Math.round(telemetry.cloudCover)}% reduces output` };
    }
    return { status: 'OPTIMAL', reason: `Good daylight & ${Math.round(telemetry.cloudCover)}% clouds` };
  }

  if (profile === 'commute') {
    if (telemetry.condition === 'stormy' || telemetry.condition === 'snowy') {
      return { status: 'HOLD', reason: `${telemetry.conditionLabel} — expect transit delays` };
    }
    if (isPrecip || telemetry.condition === 'mist' || telemetry.windSpeedKmh >= 35) {
      return { status: 'CAUTION', reason: `${telemetry.conditionLabel} on route` };
    }
    return { status: 'OPTIMAL', reason: 'Clear transit & dry roadway conditions' };
  }

  // outdoor
  if (telemetry.condition === 'stormy' || aqi > 150) {
    return {
      status: 'HOLD',
      reason: aqi > 150 ? `Unhealthy AQI (${aqi})` : `${telemetry.conditionLabel} hazard`,
    };
  }
  if (isPrecip || telemetry.temperatureC >= 35 || telemetry.temperatureC <= 0 || aqi > 100) {
    return {
      status: 'CAUTION',
      reason: `${telemetry.conditionLabel} • ${Math.round(telemetry.temperatureC)}°C`,
    };
  }
  return {
    status: 'OPTIMAL',
    reason: `Comfortable ${Math.round(telemetry.temperatureC)}°C & AQI ${aqi}`,
  };
}
