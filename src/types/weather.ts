export type WeatherConditionKind =
  | 'sunny'
  | 'partly-cloudy'
  | 'overcast'
  | 'rainy'
  | 'stormy'
  | 'snowy'
  | 'mist';

export type BackgroundThemeKey = 'sunny' | 'rainy' | 'overcast' | 'snowy' | 'night';

export type ApiProvider = 'open-meteo' | 'openweathermap';

export type TemperatureUnit = 'C' | 'F';

export interface CitySuggestion {
  id: string;
  name: string;
  region?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface HourlyPoint {
  timeIso: string;
  hourLabel: string;
  temperatureC: number;
  precipChance: number | null;
  condition: WeatherConditionKind;
  windSpeedKmh: number;
  isDay: boolean;
}

export interface AirQualityTelemetry {
  usAqi: number;
  pm25: number | null;
  pm10: number | null;
  ozone: number | null;
}

export interface ForecastDay {
  date: string;
  dayLabel: string;
  shortDate: string;
  condition: WeatherConditionKind;
  conditionLabel: string;
  tempMaxC: number;
  tempMinC: number;
  precipChance: number | null;
  windMaxKmh: number | null;
}

export interface WeatherTelemetry {
  city: string;
  region?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  localTimeText: string;
  isDay: boolean;
  condition: WeatherConditionKind;
  conditionLabel: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  pressureHpa: number;
  cloudCover: number;
  precipMm: number | null;
  uvIndex: number | null;
  sunriseIso: string | null;
  sunsetIso: string | null;
  airQuality: AirQualityTelemetry | null;
  hourly: HourlyPoint[];
  provider: ApiProvider;
  fetchedAtIso: string;
  forecast: ForecastDay[];
}

export interface PinnedStation {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  condition: WeatherConditionKind;
  isDay: boolean;
}

export type TaskProfile = 'outdoor' | 'commute' | 'drone' | 'solar';

export interface WeatherTask {
  id: string;
  title: string;
  profile: TaskProfile;
  completed: boolean;
  createdAt: string;
}

export type WeatherErrorCode =
  | 'EMPTY_QUERY'
  | 'CITY_NOT_FOUND'
  | 'INVALID_API_KEY'
  | 'RATE_LIMIT'
  | 'NETWORK_ERROR'
  | 'GEOLOCATION_ERROR'
  | 'ABORTED';

export class WeatherApiError extends Error {
  readonly code: WeatherErrorCode;
  readonly status?: number;

  constructor(message: string, code: WeatherErrorCode, status?: number) {
    super(message);
    this.name = 'WeatherApiError';
    this.code = code;
    this.status = status;
  }
}
