import { describe, expect, it } from 'vitest';
import type { WeatherTelemetry } from '../types/weather';
import {
  classifyAqi,
  classifyPressure,
  classifyUvIndex,
  computeDaylightInfo,
  degreesToCompass,
  evaluateTaskReadiness,
  formatTemperature,
  formatWindSpeed,
  resolveBackgroundTheme,
} from '../utils/weatherTheme';

const SAMPLE_TELEMETRY: WeatherTelemetry = {
  city: 'London',
  country: 'United Kingdom',
  latitude: 51.5,
  longitude: -0.12,
  timezone: 'Europe/London',
  localTimeText: '12:00 PM',
  isDay: true,
  condition: 'sunny',
  conditionLabel: 'Clear Sky',
  temperatureC: 21,
  feelsLikeC: 21,
  humidity: 50,
  windSpeedKmh: 10,
  windDirectionDeg: 180,
  pressureHpa: 1015,
  cloudCover: 15,
  precipMm: 0,
  uvIndex: 5.2,
  sunriseIso: '2026-12-11T07:50',
  sunsetIso: '2026-12-11T15:52',
  airQuality: { usAqi: 34, pm25: 8.1, pm10: 14.2, ozone: 42 },
  hourly: [],
  provider: 'open-meteo',
  fetchedAtIso: '2026-12-11T12:00:00Z',
  forecast: [],
};

describe('weatherTheme utilities', () => {
  it('resolves sunny, rainy, overcast, snowy, and nighttime gradients accurately', () => {
    expect(resolveBackgroundTheme('sunny', true).key).toBe('sunny');
    expect(resolveBackgroundTheme('sunny', false).key).toBe('night');
    expect(resolveBackgroundTheme('overcast', false).key).toBe('night');
    expect(resolveBackgroundTheme('rainy', true).key).toBe('rainy');
    expect(resolveBackgroundTheme('stormy', false).key).toBe('rainy');
    expect(resolveBackgroundTheme('overcast', true).key).toBe('overcast');
    expect(resolveBackgroundTheme('snowy', true).key).toBe('snowy');
  });

  it('formats temperature and wind speed across metric and imperial units', () => {
    expect(formatTemperature(20, 'C')).toBe('20°C');
    expect(formatTemperature(20, 'F')).toBe('68°F');
    expect(formatWindSpeed(100, 'C')).toBe('100 km/h');
    expect(formatWindSpeed(100, 'F')).toBe('62 mph');
  });

  it('maps wind degrees to compass bearings and classifies barometric pressure', () => {
    expect(degreesToCompass(0)).toBe('N');
    expect(degreesToCompass(90)).toBe('E');
    expect(degreesToCompass(225)).toBe('SW');
    expect(classifyPressure(998).tone).toBe('low');
    expect(classifyPressure(1013).tone).toBe('normal');
    expect(classifyPressure(1028).tone).toBe('high');
  });

  it('classifies AQI, UV index, daylight progress, and task readiness profiles', () => {
    expect(classifyAqi(32).tone).toBe('good');
    expect(classifyAqi(125).tone).toBe('sensitive');
    expect(classifyUvIndex(1.5).tone).toBe('low');
    expect(classifyUvIndex(8.5).tone).toBe('extreme');

    const daylight = computeDaylightInfo(
      '2026-12-11T08:00:00Z',
      '2026-12-11T16:00:00Z',
      'UTC',
      Date.parse('2026-12-11T12:00:00Z')
    );
    expect(daylight.progressPct).toBe(50);

    expect(evaluateTaskReadiness('drone', SAMPLE_TELEMETRY).status).toBe('OPTIMAL');
    expect(
      evaluateTaskReadiness('drone', {
        ...SAMPLE_TELEMETRY,
        condition: 'rainy',
        conditionLabel: 'Moderate Rain',
      }).status
    ).toBe('HOLD');
    expect(
      evaluateTaskReadiness('solar', { ...SAMPLE_TELEMETRY, isDay: false }).status
    ).toBe('HOLD');
  });

  it("shows sunrise and sunset in the city's own time, whatever the viewer's timezone", () => {
    // Open-Meteo sends the city's wall-clock time with no offset. London in December is UTC+0,
    // so at 15:20 UTC it is 15:20 in London: 438 of the 471 daylight minutes have passed.
    const london = computeDaylightInfo(
      '2026-12-11T08:02',
      '2026-12-11T15:53',
      'Europe/London',
      Date.parse('2026-12-11T15:20:00Z')
    );
    expect(london).toEqual({ progressPct: 93, sunriseLabel: '08:02 AM', sunsetLabel: '03:53 PM' });

    // Ahmedabad (UTC+5:30) at 09:00 UTC is 14:30 local time.
    const ahmedabad = computeDaylightInfo(
      '2026-12-11T07:12',
      '2026-12-11T17:58',
      'Asia/Kolkata',
      Date.parse('2026-12-11T09:00:00Z')
    );
    expect(ahmedabad.sunriseLabel).toBe('07:12 AM');
    expect(ahmedabad.sunsetLabel).toBe('05:58 PM');
    expect(ahmedabad.progressPct).toBe(68);

    // OpenWeatherMap: exact instants plus a fixed "UTC+5:30" offset label.
    const owm = computeDaylightInfo(
      '2026-12-11T01:42:00.000Z',
      '2026-12-11T12:28:00.000Z',
      'UTC+5:30',
      Date.parse('2026-12-11T09:00:00Z')
    );
    expect(owm).toEqual({ progressPct: 68, sunriseLabel: '07:12 AM', sunsetLabel: '05:58 PM' });

    // after sunset in the city the bar is full; before sunrise it is empty
    expect(computeDaylightInfo('2026-12-11T08:02', '2026-12-11T15:53', 'Europe/London', Date.parse('2026-12-11T20:00:00Z')).progressPct).toBe(100);
    expect(computeDaylightInfo('2026-12-11T08:02', '2026-12-11T15:53', 'Europe/London', Date.parse('2026-12-11T05:00:00Z')).progressPct).toBe(0);
  });
});
