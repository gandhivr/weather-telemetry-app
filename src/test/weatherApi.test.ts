import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchWeatherByCoords,
  fetchWeatherTelemetry,
  mapOwmConditionId,
  mapWmoCode,
  searchCitySuggestions,
} from '../services/weatherApi';
import { WeatherApiError } from '../types/weather';

describe('weatherApi service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects empty city searches with EMPTY_QUERY', async () => {
    await expect(fetchWeatherTelemetry({ city: '   ' })).rejects.toMatchObject({
      name: 'WeatherApiError',
      code: 'EMPTY_QUERY',
    });
  });

  it('maps WMO and OpenWeatherMap condition codes properly', () => {
    expect(mapWmoCode(0)).toEqual({ condition: 'sunny', label: 'Clear Sky' });
    expect(mapWmoCode(63).condition).toBe('rainy');
    expect(mapWmoCode(95).condition).toBe('stormy');
    expect(mapOwmConditionId(800, 'clear sky').condition).toBe('sunny');
    expect(mapOwmConditionId(501, 'moderate rain').condition).toBe('rainy');
  });

  it('fetches Open-Meteo geocoding, 5-day forecast, 24h hourly, and AQI telemetry', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                name: 'Tokyo',
                country: 'Japan',
                admin1: 'Tokyo',
                latitude: 35.6895,
                longitude: 139.6917,
                timezone: 'Asia/Tokyo',
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            timezone: 'Asia/Tokyo',
            current: {
              temperature_2m: 18.4,
              relative_humidity_2m: 64,
              apparent_temperature: 17.9,
              is_day: 0,
              precipitation: 0,
              weather_code: 0,
              cloud_cover: 10,
              pressure_msl: 1016,
              wind_speed_10m: 14.2,
              wind_direction_10m: 90,
              uv_index: 0,
            },
            hourly: {
              time: ['2026-12-11T21:00', '2026-12-11T22:00'],
              temperature_2m: [18.4, 17.8],
              precipitation_probability: [5, 10],
              weather_code: [0, 1],
              wind_speed_10m: [14.2, 12.0],
              is_day: [0, 0],
            },
            daily: {
              time: [
                '2026-12-11',
                '2026-12-12',
                '2026-12-13',
                '2026-12-14',
                '2026-12-15',
                '2026-12-16',
              ],
              weather_code: [0, 1, 3, 61, 2, 0],
              temperature_2m_max: [19, 20, 17, 15, 18, 21],
              temperature_2m_min: [10, 11, 9, 8, 10, 11],
              precipitation_probability_max: [5, 10, 20, 80, 15, 5],
              wind_speed_10m_max: [12, 14, 18, 26, 15, 11],
              sunrise: ['2026-12-11T06:40'],
              sunset: ['2026-12-11T16:28'],
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            current: { us_aqi: 42, pm2_5: 9.4, pm10: 15.2, ozone: 38 },
          }),
          { status: 200 }
        )
      );

    const data = await fetchWeatherTelemetry({ city: 'Tokyo' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(data.city).toBe('Tokyo');
    expect(data.isDay).toBe(false);
    expect(data.pressureHpa).toBe(1016);
    expect(data.forecast).toHaveLength(5);
    expect(data.hourly).toHaveLength(2);
    expect(data.airQuality?.usAqi).toBe(42);
    expect(data.forecast[0].date).toBe('2026-12-12');
    expect(data.forecast[2].condition).toBe('rainy');
  });

  it('fetches city autocomplete suggestions and handles short queries', async () => {
    expect(await searchCitySuggestions('L')).toEqual([]);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 1,
              name: 'London',
              admin1: 'England',
              country: 'United Kingdom',
              latitude: 51.51,
              longitude: -0.13,
            },
            {
              id: 2,
              name: 'London',
              admin1: 'Ontario',
              country: 'Canada',
              latitude: 42.98,
              longitude: -81.23,
            },
          ],
        }),
        { status: 200 }
      )
    );

    const list = await searchCitySuggestions('Lon');
    expect(list).toHaveLength(2);
    expect(list[1].country).toBe('Canada');
  });

  it('still succeeds via fetchWeatherByCoords even when AQI endpoint fails', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            timezone: 'UTC',
            current: {
              temperature_2m: 14,
              relative_humidity_2m: 70,
              apparent_temperature: 13,
              is_day: 1,
              weather_code: 2,
              pressure_msl: 1012,
              wind_speed_10m: 12,
            },
            daily: {
              time: ['2026-12-11', '2026-12-12'],
              weather_code: [2, 3],
              temperature_2m_max: [15, 16],
              temperature_2m_min: [9, 10],
            },
          }),
          { status: 200 }
        )
      )
      .mockRejectedValueOnce(new Error('AQI offline'));

    const res = await fetchWeatherByCoords({
      latitude: 51.5,
      longitude: -0.12,
      cityName: 'My Location',
    });
    expect(res.city).toBe('My Location');
    expect(res.airQuality).toBeNull();
  });

  it('throws CITY_NOT_FOUND when geocoding returns no matches', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 })
    );

    await expect(fetchWeatherTelemetry({ city: 'NoSuchCityXYZ' })).rejects.toBeInstanceOf(
      WeatherApiError
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 200 })
    );
    await expect(fetchWeatherTelemetry({ city: 'NoSuchCityXYZ' })).rejects.toMatchObject({
      code: 'CITY_NOT_FOUND',
    });
  });

  it('validates OpenWeatherMap API key and parses OWM responses', async () => {
    await expect(
      fetchWeatherTelemetry({ city: 'London', provider: 'openweathermap', openWeatherApiKey: '' })
    ).rejects.toMatchObject({ code: 'INVALID_API_KEY' });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            name: 'Mumbai',
            coord: { lat: 19.07, lon: 72.87 },
            sys: { country: 'IN', sunrise: 1000, sunset: 5000 },
            dt: 2500,
            timezone: 19800,
            main: { temp: 31.2, feels_like: 34.0, humidity: 70, pressure: 1009 },
            wind: { speed: 5, deg: 270 },
            clouds: { all: 20 },
            weather: [{ id: 800, description: 'clear sky' }],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            list: [
              {
                dt: 1700000000,
                dt_txt: '2026-12-12 12:00:00',
                main: { temp: 29, temp_min: 25, temp_max: 32 },
                wind: { speed: 4 },
                pop: 0.1,
                weather: [{ id: 800, description: 'clear sky' }],
              },
              {
                dt: 1700086400,
                dt_txt: '2026-12-13 12:00:00',
                main: { temp: 27, temp_min: 24, temp_max: 30 },
                wind: { speed: 6 },
                pop: 0.6,
                weather: [{ id: 500, description: 'light rain' }],
              },
            ],
          }),
          { status: 200 }
        )
      );

    const owmResult = await fetchWeatherTelemetry({
      city: 'Mumbai',
      provider: 'openweathermap',
      openWeatherApiKey: 'test-key-123',
    });
    expect(owmResult.city).toBe('Mumbai');
    expect(owmResult.provider).toBe('openweathermap');
    expect(owmResult.windSpeedKmh).toBeCloseTo(18);
    expect(owmResult.forecast).toHaveLength(2);
    expect(owmResult.hourly).toHaveLength(2);
  });
});
