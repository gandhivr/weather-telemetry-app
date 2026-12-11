import {
  WeatherApiError,
  type AirQualityTelemetry,
  type ApiProvider,
  type CitySuggestion,
  type ForecastDay,
  type HourlyPoint,
  type WeatherConditionKind,
  type WeatherTelemetry,
} from '../types/weather';

interface WmoMapping {
  condition: WeatherConditionKind;
  label: string;
}

const WMO_CODE_MAP: Record<number, WmoMapping> = {
  0: { condition: 'sunny', label: 'Clear Sky' },
  1: { condition: 'sunny', label: 'Mainly Clear' },
  2: { condition: 'partly-cloudy', label: 'Partly Cloudy' },
  3: { condition: 'overcast', label: 'Overcast' },
  45: { condition: 'mist', label: 'Fog' },
  48: { condition: 'mist', label: 'Depositing Rime Fog' },
  51: { condition: 'rainy', label: 'Light Drizzle' },
  53: { condition: 'rainy', label: 'Moderate Drizzle' },
  55: { condition: 'rainy', label: 'Dense Drizzle' },
  56: { condition: 'rainy', label: 'Freezing Drizzle' },
  57: { condition: 'rainy', label: 'Dense Freezing Drizzle' },
  61: { condition: 'rainy', label: 'Slight Rain' },
  63: { condition: 'rainy', label: 'Moderate Rain' },
  65: { condition: 'rainy', label: 'Heavy Rain' },
  66: { condition: 'rainy', label: 'Freezing Rain' },
  67: { condition: 'rainy', label: 'Heavy Freezing Rain' },
  71: { condition: 'snowy', label: 'Slight Snowfall' },
  73: { condition: 'snowy', label: 'Moderate Snowfall' },
  75: { condition: 'snowy', label: 'Heavy Snowfall' },
  77: { condition: 'snowy', label: 'Snow Grains' },
  80: { condition: 'rainy', label: 'Rain Showers' },
  81: { condition: 'rainy', label: 'Moderate Showers' },
  82: { condition: 'stormy', label: 'Violent Showers' },
  85: { condition: 'snowy', label: 'Snow Showers' },
  86: { condition: 'snowy', label: 'Heavy Snow Showers' },
  95: { condition: 'stormy', label: 'Thunderstorm' },
  96: { condition: 'stormy', label: 'Thunderstorm & Hail' },
  99: { condition: 'stormy', label: 'Severe Thunderstorm' },
};

export function mapWmoCode(code: number): WmoMapping {
  return WMO_CODE_MAP[code] ?? { condition: 'partly-cloudy', label: 'Variable Clouds' };
}

export function mapOwmConditionId(id: number, description?: string): WmoMapping {
  const formatted = description
    ? description.replace(/\b\w/g, (ch) => ch.toUpperCase())
    : undefined;

  if (id >= 200 && id < 300) {
    return { condition: 'stormy', label: formatted ?? 'Thunderstorm' };
  }
  if (id >= 300 && id < 600) {
    return { condition: 'rainy', label: formatted ?? 'Rain' };
  }
  if (id >= 600 && id < 700) {
    return { condition: 'snowy', label: formatted ?? 'Snow' };
  }
  if (id >= 700 && id < 800) {
    return { condition: 'mist', label: formatted ?? 'Atmospheric Haze' };
  }
  if (id === 800) {
    return { condition: 'sunny', label: formatted ?? 'Clear Sky' };
  }
  if (id === 801 || id === 802) {
    return { condition: 'partly-cloudy', label: formatted ?? 'Partly Cloudy' };
  }
  return { condition: 'overcast', label: formatted ?? 'Overcast Clouds' };
}

function formatDayAndShortDate(dateIso: string): { dayLabel: string; shortDate: string } {
  const parsed = new Date(`${dateIso}T12:00:00Z`);
  const dayLabel = parsed.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const shortDate = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return { dayLabel, shortDate };
}

function formatLocalTime(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }
}

function formatHourLabel(isoTime: string): string {
  const match = isoTime.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoTime;
  const hour24 = Number(match[1]);
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}${suffix}`;
}

export interface FetchWeatherOptions {
  city: string;
  provider?: ApiProvider;
  openWeatherApiKey?: string;
  signal?: AbortSignal;
}

export interface FetchWeatherByCoordsOptions {
  latitude: number;
  longitude: number;
  cityName?: string;
  region?: string;
  country?: string;
  timezone?: string;
  signal?: AbortSignal;
}

interface OpenMeteoGeoResult {
  results?: Array<{
    id?: number;
    name: string;
    country?: string;
    admin1?: string;
    latitude: number;
    longitude: number;
    timezone?: string;
  }>;
}

interface OpenMeteoForecastResponse {
  timezone?: string;
  current?: {
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation?: number;
    weather_code: number;
    cloud_cover?: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_direction_10m?: number;
    uv_index?: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability?: Array<number | null>;
    weather_code: number[];
    wind_speed_10m?: number[];
    is_day?: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
    sunrise?: string[];
    sunset?: string[];
  };
}

interface OpenMeteoAirQualityResponse {
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
  };
}

export async function searchCitySuggestions(
  query: string,
  signal?: AbortSignal
): Promise<CitySuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=5&language=en&format=json`;
    const res = await fetch(geoUrl, { signal });
    if (!res.ok) return [];
    const json = (await res.json()) as OpenMeteoGeoResult;
    return (json.results ?? []).map((item, idx) => ({
      id: `${item.id ?? idx}-${item.latitude}-${item.longitude}`,
      name: item.name,
      region: item.admin1,
      country: item.country ?? '',
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
    }));
  } catch {
    return [];
  }
}

async function fetchOpenMeteoAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<AirQualityTelemetry | null> {
  try {
    const aqiUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}` +
      `&current=us_aqi,pm2_5,pm10,ozone`;
    const res = await fetch(aqiUrl, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as OpenMeteoAirQualityResponse;
    if (typeof data.current?.us_aqi !== 'number') return null;
    return {
      usAqi: Math.round(data.current.us_aqi),
      pm25: data.current.pm2_5 ?? null,
      pm10: data.current.pm10 ?? null,
      ozone: data.current.ozone ?? null,
    };
  } catch {
    return null;
  }
}

export async function fetchWeatherByCoords({
  latitude,
  longitude,
  cityName,
  region,
  country,
  timezone: fallbackTz,
  signal,
}: FetchWeatherByCoordsOptions): Promise<WeatherTelemetry> {
  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,uv_index` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset` +
    `&timezone=auto&forecast_days=6&forecast_hours=24`;

  const [weatherRes, airQuality] = await Promise.all([
    fetch(forecastUrl, { signal }),
    fetchOpenMeteoAirQuality(latitude, longitude, signal),
  ]);

  if (!weatherRes.ok) {
    throw new WeatherApiError(
      `Forecast telemetry service returned HTTP ${weatherRes.status}.`,
      weatherRes.status === 429 ? 'RATE_LIMIT' : 'NETWORK_ERROR',
      weatherRes.status
    );
  }

  const weatherData = (await weatherRes.json()) as OpenMeteoForecastResponse;
  const current = weatherData.current;
  const daily = weatherData.daily;

  if (!current || !daily || !daily.time?.length) {
    throw new WeatherApiError(
      'Incomplete atmospheric telemetry received from upstream API.',
      'NETWORK_ERROR'
    );
  }

  const timezone = weatherData.timezone ?? fallbackTz ?? 'UTC';
  const mappedCurrent = mapWmoCode(current.weather_code);

  const startIndex = daily.time.length > 5 ? 1 : 0;
  const forecast: ForecastDay[] = daily.time
    .slice(startIndex, startIndex + 5)
    .map((dateStr, offset) => {
      const idx = startIndex + offset;
      const mappedDay = mapWmoCode(daily.weather_code[idx] ?? 0);
      const { dayLabel, shortDate } = formatDayAndShortDate(dateStr);
      return {
        date: dateStr,
        dayLabel,
        shortDate,
        condition: mappedDay.condition,
        conditionLabel: mappedDay.label,
        tempMaxC: daily.temperature_2m_max[idx] ?? current.temperature_2m,
        tempMinC: daily.temperature_2m_min[idx] ?? current.temperature_2m,
        precipChance: daily.precipitation_probability_max?.[idx] ?? null,
        windMaxKmh: daily.wind_speed_10m_max?.[idx] ?? null,
      };
    });

  const hourly: HourlyPoint[] = (weatherData.hourly?.time ?? []).slice(0, 24).map((t, idx) => {
    const mappedHour = mapWmoCode(weatherData.hourly?.weather_code?.[idx] ?? current.weather_code);
    return {
      timeIso: t,
      hourLabel: idx === 0 ? 'Now' : formatHourLabel(t),
      temperatureC: weatherData.hourly?.temperature_2m?.[idx] ?? current.temperature_2m,
      precipChance: weatherData.hourly?.precipitation_probability?.[idx] ?? null,
      condition: mappedHour.condition,
      windSpeedKmh: weatherData.hourly?.wind_speed_10m?.[idx] ?? current.wind_speed_10m,
      isDay: (weatherData.hourly?.is_day?.[idx] ?? current.is_day) === 1,
    };
  });

  const resolvedCity =
    cityName?.trim() || `Station ${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`;

  return {
    city: resolvedCity,
    region,
    country: country ?? '',
    latitude,
    longitude,
    timezone,
    localTimeText: formatLocalTime(timezone),
    isDay: current.is_day === 1,
    condition: mappedCurrent.condition,
    conditionLabel: mappedCurrent.label,
    temperatureC: current.temperature_2m,
    feelsLikeC: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    windSpeedKmh: current.wind_speed_10m,
    windDirectionDeg: current.wind_direction_10m ?? 0,
    pressureHpa: current.pressure_msl,
    cloudCover: current.cloud_cover ?? 0,
    precipMm: current.precipitation ?? 0,
    uvIndex: current.uv_index ?? null,
    sunriseIso: daily.sunrise?.[0] ?? null,
    sunsetIso: daily.sunset?.[0] ?? null,
    airQuality,
    hourly,
    provider: 'open-meteo',
    fetchedAtIso: new Date().toISOString(),
    forecast,
  };
}

async function fetchViaOpenMeteo(
  city: string,
  signal?: AbortSignal
): Promise<WeatherTelemetry> {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1&language=en&format=json`;

  const geoRes = await fetch(geoUrl, { signal });
  if (!geoRes.ok) {
    throw new WeatherApiError(
      `Geocoding telemetry service returned HTTP ${geoRes.status}.`,
      geoRes.status === 429 ? 'RATE_LIMIT' : 'NETWORK_ERROR',
      geoRes.status
    );
  }

  const geoData = (await geoRes.json()) as OpenMeteoGeoResult;
  const location = geoData.results?.[0];
  if (!location) {
    throw new WeatherApiError(
      `No matching city found for "${city}". Check the spelling or try a nearby major city.`,
      'CITY_NOT_FOUND',
      404
    );
  }

  return fetchWeatherByCoords({
    latitude: location.latitude,
    longitude: location.longitude,
    cityName: location.name,
    region: location.admin1,
    country: location.country ?? '',
    timezone: location.timezone,
    signal,
  });
}

interface OwmCurrentResponse {
  name: string;
  coord: { lat: number; lon: number };
  sys: { country: string; sunrise: number; sunset: number };
  dt: number;
  timezone: number;
  main: { temp: number; feels_like: number; humidity: number; pressure: number };
  wind: { speed: number; deg?: number };
  clouds?: { all: number };
  weather: Array<{ id: number; description: string }>;
}

interface OwmForecastResponse {
  list: Array<{
    dt: number;
    dt_txt: string;
    main: { temp: number; temp_min: number; temp_max: number };
    wind?: { speed: number };
    pop?: number;
    weather: Array<{ id: number; description: string }>;
  }>;
}

async function fetchViaOpenWeatherMap(
  city: string,
  apiKey: string,
  signal?: AbortSignal
): Promise<WeatherTelemetry> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new WeatherApiError(
      'OpenWeatherMap API key is missing. Add your key in API Settings or switch to Open-Meteo Live.',
      'INVALID_API_KEY',
      401
    );
  }

  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
    city
  )}&units=metric&appid=${encodeURIComponent(trimmedKey)}`;
  const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
    city
  )}&units=metric&appid=${encodeURIComponent(trimmedKey)}`;

  const [currentRes, forecastRes] = await Promise.all([
    fetch(currentUrl, { signal }),
    fetch(forecastUrl, { signal }),
  ]);

  if (currentRes.status === 401 || forecastRes.status === 401) {
    throw new WeatherApiError(
      'Invalid OpenWeatherMap API key. Verify your key in API Settings or switch to Open-Meteo Live.',
      'INVALID_API_KEY',
      401
    );
  }
  if (currentRes.status === 404) {
    throw new WeatherApiError(
      `City "${city}" was not found on OpenWeatherMap.`,
      'CITY_NOT_FOUND',
      404
    );
  }
  if (currentRes.status === 429 || forecastRes.status === 429) {
    throw new WeatherApiError(
      'OpenWeatherMap API rate limit reached. Please wait a moment or switch providers.',
      'RATE_LIMIT',
      429
    );
  }
  if (!currentRes.ok || !forecastRes.ok) {
    throw new WeatherApiError(
      `OpenWeatherMap returned an unexpected error (${currentRes.status}).`,
      'NETWORK_ERROR',
      currentRes.status
    );
  }

  const current = (await currentRes.json()) as OwmCurrentResponse;
  const forecastJson = (await forecastRes.json()) as OwmForecastResponse;

  const primaryWeather = current.weather[0] ?? { id: 800, description: 'clear sky' };
  const mappedCurrent = mapOwmConditionId(primaryWeather.id, primaryWeather.description);
  const isDay = current.dt >= current.sys.sunrise && current.dt < current.sys.sunset;

  const groupedByDate = new Map<
    string,
    {
      tempsMin: number[];
      tempsMax: number[];
      pops: number[];
      winds: number[];
      weatherSamples: Array<{ id: number; description: string }>;
    }
  >();

  const todayStr = new Date((current.dt + current.timezone) * 1000).toISOString().slice(0, 10);

  for (const item of forecastJson.list) {
    const dateKey = item.dt_txt.slice(0, 10);
    if (dateKey === todayStr) continue;
    const bucket = groupedByDate.get(dateKey) ?? {
      tempsMin: [],
      tempsMax: [],
      pops: [],
      winds: [],
      weatherSamples: [],
    };
    bucket.tempsMin.push(item.main.temp_min);
    bucket.tempsMax.push(item.main.temp_max);
    bucket.pops.push((item.pop ?? 0) * 100);
    bucket.winds.push((item.wind?.speed ?? 0) * 3.6);
    if (item.weather[0]) {
      bucket.weatherSamples.push(item.weather[0]);
    }
    groupedByDate.set(dateKey, bucket);
  }

  const forecast: ForecastDay[] = Array.from(groupedByDate.entries())
    .slice(0, 5)
    .map(([dateStr, bucket]) => {
      const midSample =
        bucket.weatherSamples[Math.floor(bucket.weatherSamples.length / 2)] ?? primaryWeather;
      const mapped = mapOwmConditionId(midSample.id, midSample.description);
      const { dayLabel, shortDate } = formatDayAndShortDate(dateStr);
      return {
        date: dateStr,
        dayLabel,
        shortDate,
        condition: mapped.condition,
        conditionLabel: mapped.label,
        tempMaxC: Math.max(...bucket.tempsMax),
        tempMinC: Math.min(...bucket.tempsMin),
        precipChance: Math.round(Math.max(...bucket.pops)),
        windMaxKmh: Math.round(Math.max(...bucket.winds)),
      };
    });

  const hourly: HourlyPoint[] = forecastJson.list.slice(0, 8).map((item) => {
    const sample = item.weather[0] ?? primaryWeather;
    const mapped = mapOwmConditionId(sample.id, sample.description);
    const localIso = new Date((item.dt + current.timezone) * 1000).toISOString();
    return {
      timeIso: localIso,
      hourLabel: formatHourLabel(localIso),
      temperatureC: item.main.temp ?? item.main.temp_max,
      precipChance: Math.round((item.pop ?? 0) * 100),
      condition: mapped.condition,
      windSpeedKmh: (item.wind?.speed ?? 0) * 3.6,
      isDay,
    };
  });

  // OpenWeatherMap gives the offset in seconds. Keep the minutes: India is UTC+5:30, not UTC+6.
  const offsetMinutes = Math.round(current.timezone / 60);
  const absOffset = Math.abs(offsetMinutes);
  const offsetLabel = `UTC${offsetMinutes < 0 ? '-' : '+'}${Math.floor(absOffset / 60)}${
    absOffset % 60 ? `:${String(absOffset % 60).padStart(2, '0')}` : ''
  }`;
  const localMs = (current.dt + current.timezone) * 1000;
  const localTimeText = new Date(localMs).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });

  return {
    city: current.name,
    country: current.sys.country,
    latitude: current.coord.lat,
    longitude: current.coord.lon,
    timezone: offsetLabel,
    localTimeText,
    isDay,
    condition: mappedCurrent.condition,
    conditionLabel: mappedCurrent.label,
    temperatureC: current.main.temp,
    feelsLikeC: current.main.feels_like,
    humidity: current.main.humidity,
    windSpeedKmh: current.wind.speed * 3.6,
    windDirectionDeg: current.wind.deg ?? 0,
    pressureHpa: current.main.pressure,
    cloudCover: current.clouds?.all ?? 0,
    precipMm: null,
    uvIndex: null,
    sunriseIso: new Date(current.sys.sunrise * 1000).toISOString(),
    sunsetIso: new Date(current.sys.sunset * 1000).toISOString(),
    airQuality: null,
    hourly,
    provider: 'openweathermap',
    fetchedAtIso: new Date().toISOString(),
    forecast,
  };
}

export async function fetchWeatherTelemetry({
  city,
  provider = 'open-meteo',
  openWeatherApiKey = '',
  signal,
}: FetchWeatherOptions): Promise<WeatherTelemetry> {
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    throw new WeatherApiError('Please enter a city name to fetch weather telemetry.', 'EMPTY_QUERY');
  }

  try {
    if (provider === 'openweathermap') {
      return await fetchViaOpenWeatherMap(trimmedCity, openWeatherApiKey, signal);
    }
    return await fetchViaOpenMeteo(trimmedCity, signal);
  } catch (error) {
    if (error instanceof WeatherApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new WeatherApiError('Previous weather request cancelled.', 'ABORTED');
    }
    throw new WeatherApiError(
      'Unable to reach the weather telemetry server. Check your internet connection and retry.',
      'NETWORK_ERROR'
    );
  }
}
