import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { AtmosphereInsights } from './components/AtmosphereInsights';
import { HourlyTelemetryChart } from './components/HourlyTelemetryChart';
import { WeatherIcon } from './components/WeatherIcon';
import { WeatherTaskTracker } from './components/WeatherTaskTracker';
import {
  fetchWeatherByCoords,
  fetchWeatherTelemetry,
  searchCitySuggestions,
} from './services/weatherApi';
import {
  WeatherApiError,
  type ApiProvider,
  type CitySuggestion,
  type PinnedStation,
  type TemperatureUnit,
  type WeatherTelemetry,
} from './types/weather';
import {
  classifyPressure,
  degreesToCompass,
  formatNumericTemp,
  formatTemperature,
  formatWindSpeed,
  resolveBackgroundTheme,
} from './utils/weatherTheme';

const QUICK_CITIES = ['London', 'Tokyo', 'New York', 'Mumbai', 'Reykjavik', 'Cairo'];
const STORAGE_KEYS = {
  history: 'climate_telemetry_recent_cities',
  pinned: 'climate_telemetry_pinned_stations',
  provider: 'climate_telemetry_provider',
  owmKey: 'climate_telemetry_owm_key',
  unit: 'climate_telemetry_unit',
};

function readStoredValue<T extends string>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    return (val as T) || fallback;
  } catch {
    return fallback;
  }
}

function readStoredHistory(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return ['London', 'Tokyo', 'New York'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string').slice(0, 6) : [];
  } catch {
    return ['London', 'Tokyo', 'New York'];
  }
}

function readStoredPinned(): PinnedStation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pinned);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const [searchInput, setSearchInput] = useState('London');
  const [activeCity, setActiveCity] = useState('London');
  const [telemetry, setTelemetry] = useState<WeatherTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<{ message: string; code: string } | null>(null);

  const [unit, setUnit] = useState<TemperatureUnit>(() =>
    readStoredValue<TemperatureUnit>(STORAGE_KEYS.unit, 'C')
  );
  const [provider, setProvider] = useState<ApiProvider>(() =>
    readStoredValue<ApiProvider>(STORAGE_KEYS.provider, 'open-meteo')
  );
  const [owmApiKey, setOwmApiKey] = useState<string>(() =>
    readStoredValue<string>(STORAGE_KEYS.owmKey, '')
  );
  const [recentCities, setRecentCities] = useState<string[]>(readStoredHistory);
  const [pinnedStations, setPinnedStations] = useState<PinnedStation[]>(readStoredPinned);
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  const commitTelemetrySuccess = useCallback((result: WeatherTelemetry) => {
    setTelemetry(result);
    setActiveCity(result.city);
    setSearchInput(result.city);
    setShowSuggestions(false);

    setRecentCities((prev) => {
      const updated = [
        result.city,
        ...prev.filter((item) => item.toLowerCase() !== result.city.toLowerCase()),
      ].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });

    setPinnedStations((prev) => {
      const idx = prev.findIndex(
        (s) => s.city.toLowerCase() === result.city.toLowerCase()
      );
      if (idx === -1) return prev;
      const updated = prev.map((s, i) =>
        i === idx
          ? {
              city: result.city,
              country: result.country,
              latitude: result.latitude,
              longitude: result.longitude,
              temperatureC: result.temperatureC,
              condition: result.condition,
              isDay: result.isDay,
            }
          : s
      );
      try {
        localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const loadCityWeather = useCallback(
    async (
      cityToFetch: string,
      overrideProvider: ApiProvider = provider,
      overrideKey: string = owmApiKey
    ) => {
      const trimmed = cityToFetch.trim();
      if (!trimmed) {
        setError({
          code: 'EMPTY_QUERY',
          message: 'Please enter a global city name before querying telemetry.',
        });
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);

      try {
        const result = await fetchWeatherTelemetry({
          city: trimmed,
          provider: overrideProvider,
          openWeatherApiKey: overrideKey,
          signal: controller.signal,
        });
        commitTelemetrySuccess(result);
      } catch (err) {
        if (err instanceof WeatherApiError && err.code === 'ABORTED') {
          return;
        }
        if (err instanceof WeatherApiError) {
          setError({ message: err.message, code: err.code });
        } else {
          setError({
            code: 'NETWORK_ERROR',
            message: 'Unexpected error while retrieving atmospheric telemetry.',
          });
        }
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [provider, owmApiKey, commitTelemetrySuccess]
  );

  const loadSuggestionWeather = useCallback(
    async (suggestion: CitySuggestion) => {
      setShowSuggestions(false);
      if (provider === 'openweathermap') {
        await loadCityWeather(suggestion.name);
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchWeatherByCoords({
          latitude: suggestion.latitude,
          longitude: suggestion.longitude,
          cityName: suggestion.name,
          region: suggestion.region,
          country: suggestion.country,
          timezone: suggestion.timezone,
          signal: controller.signal,
        });
        commitTelemetrySuccess(result);
      } catch (err) {
        if (err instanceof WeatherApiError && err.code === 'ABORTED') return;
        setError({
          code: err instanceof WeatherApiError ? err.code : 'NETWORK_ERROR',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to retrieve telemetry for selected location.',
        });
      } finally {
        if (abortControllerRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [provider, loadCityWeather, commitTelemetrySuccess]
  );

  useEffect(() => {
    void loadCityWeather('London');
    return () => {
      abortControllerRef.current?.abort();
    };
    // Initial boot load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced city autocomplete suggestions
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed.length < 2 || trimmed.toLowerCase() === activeCity.toLowerCase()) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const results = await searchCitySuggestions(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setShowSuggestions(results.length > 0);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, activeCity]);

  // Close autocomplete on outside click
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Optional 5-minute live auto-refresh
  useEffect(() => {
    if (!autoRefreshEnabled) return;
    const intervalId = window.setInterval(() => {
      void loadCityWeather(activeCity || 'London');
    }, 5 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [autoRefreshEnabled, activeCity, loadCityWeather]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setShowSuggestions(false);
    void loadCityWeather(searchInput);
  };

  const handleCitySelect = (cityName: string) => {
    setSearchInput(cityName);
    setShowSuggestions(false);
    void loadCityWeather(cityName);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setError({
        code: 'GEOLOCATION_ERROR',
        message: 'Browser geolocation is unavailable on this device.',
      });
      return;
    }

    setIsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const result = await fetchWeatherByCoords({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            cityName: 'My Location',
          });
          commitTelemetrySuccess(result);
        } catch (err) {
          setError({
            code: err instanceof WeatherApiError ? err.code : 'NETWORK_ERROR',
            message:
              err instanceof Error
                ? err.message
                : 'Failed to retrieve weather for your coordinates.',
          });
        } finally {
          setIsLoading(false);
        }
      },
      (geoErr) => {
        setIsLoading(false);
        setError({
          code: 'GEOLOCATION_ERROR',
          message:
            geoErr.message || 'Location permission was denied. Search any city manually instead.',
        });
      },
      { timeout: 10000 }
    );
  };

  const handleTogglePin = () => {
    if (!telemetry) return;
    setPinnedStations((prev) => {
      const exists = prev.some(
        (s) => s.city.toLowerCase() === telemetry.city.toLowerCase()
      );
      const updated = exists
        ? prev.filter((s) => s.city.toLowerCase() !== telemetry.city.toLowerCase())
        : [
            {
              city: telemetry.city,
              country: telemetry.country,
              latitude: telemetry.latitude,
              longitude: telemetry.longitude,
              temperatureC: telemetry.temperatureC,
              condition: telemetry.condition,
              isDay: telemetry.isDay,
            },
            ...prev,
          ].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleExportSnapshot = () => {
    if (!telemetry) return;
    const blob = new Blob([JSON.stringify(telemetry, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `telemetry-${telemetry.city.toLowerCase().replace(/\s+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleUnit = () => {
    setUnit((prev) => {
      const next: TemperatureUnit = prev === 'C' ? 'F' : 'C';
      try {
        localStorage.setItem(STORAGE_KEYS.unit, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSaveSettings = (nextProvider: ApiProvider, nextKey: string) => {
    setProvider(nextProvider);
    setOwmApiKey(nextKey);
    try {
      localStorage.setItem(STORAGE_KEYS.provider, nextProvider);
      localStorage.setItem(STORAGE_KEYS.owmKey, nextKey);
    } catch {
      // ignore
    }
    void loadCityWeather(activeCity || searchInput || 'London', nextProvider, nextKey);
  };

  const isCurrentPinned = useMemo(() => {
    if (!telemetry) return false;
    return pinnedStations.some(
      (s) => s.city.toLowerCase() === telemetry.city.toLowerCase()
    );
  }, [pinnedStations, telemetry]);

  const themePalette = useMemo(() => {
    if (!telemetry) {
      return resolveBackgroundTheme('partly-cloudy', true);
    }
    return resolveBackgroundTheme(telemetry.condition, telemetry.isDay);
  }, [telemetry]);

  const forecastBounds = useMemo(() => {
    if (!telemetry?.forecast.length) {
      return { min: 0, max: 30 };
    }
    const mins = telemetry.forecast.map((d) => d.tempMinC);
    const maxs = telemetry.forecast.map((d) => d.tempMaxC);
    return {
      min: Math.min(...mins),
      max: Math.max(...maxs),
    };
  }, [telemetry]);

  const pressureStatus = telemetry ? classifyPressure(telemetry.pressureHpa) : null;

  return (
    <div
      className={`app-viewport theme-${themePalette.key}`}
      style={{ backgroundImage: themePalette.gradient }}
      data-theme={themePalette.key}
    >
      <div className="ambient-overlay" aria-hidden="true" />

      <main className="dashboard-shell">
        <header className="top-bar">
          <div className="brand-block">
            <div className="brand-badge">
              <span className="pulse-dot" />
              <span>LIVE CLIMATE TELEMETRY</span>
            </div>
            <h1>Atmospheric Forecast &amp; Telemetry</h1>
            <p className="brand-subtitle">
              Real-time REST telemetry, 24h curve, AQI/UV insights, and weather-aware task tracking
            </p>
          </div>

          <div className="controls-cluster">
            <button
              type="button"
              className="control-pill"
              onClick={handleToggleUnit}
              aria-label={`Switch temperature unit to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}
            >
              <span className={unit === 'C' ? 'unit-active' : 'unit-muted'}>°C</span>
              <span className="unit-divider">/</span>
              <span className={unit === 'F' ? 'unit-active' : 'unit-muted'}>°F</span>
            </button>

            <button
              type="button"
              className={`control-pill ${autoRefreshEnabled ? 'pill-active' : ''}`}
              onClick={() => setAutoRefreshEnabled((prev) => !prev)}
              aria-pressed={autoRefreshEnabled}
            >
              <span>{autoRefreshEnabled ? '● Auto 5m' : '○ Auto Off'}</span>
            </button>

            <button
              type="button"
              className="control-pill"
              onClick={() => setIsSettingsOpen(true)}
            >
              <span className="provider-dot" />
              <span>{provider === 'open-meteo' ? 'Open-Meteo Live' : 'OpenWeatherMap'}</span>
            </button>

            <button
              type="button"
              className="control-pill"
              onClick={() => void loadCityWeather(activeCity || 'London')}
              disabled={isLoading}
              aria-label="Refresh weather telemetry"
            >
              {isLoading ? 'Syncing…' : '↻ Sync'}
            </button>
          </div>
        </header>

        <section className="search-panel" aria-label="City Search" ref={searchBoxRef}>
          <form onSubmit={handleSearchSubmit} className="search-form" noValidate>
            <div className="search-input-wrap">
              <span className="search-icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowSuggestions(false);
                }}
                placeholder="Search any global city (e.g., Tokyo, Reykjavik, Nairobi, Mumbai)…"
                aria-label="Search city name"
                aria-autocomplete="list"
              />

              {showSuggestions && suggestions.length > 0 && (
                <div className="autocomplete-dropdown" role="listbox" aria-label="City suggestions">
                  {suggestions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      className="autocomplete-item"
                      onClick={() => void loadSuggestionWeather(item)}
                    >
                      <span>
                        <strong>{item.name}</strong>
                        <small>
                          {item.region ? `${item.region}, ` : ''}
                          {item.country}
                        </small>
                      </span>
                      <span className="autocomplete-coords">
                        {item.latitude.toFixed(1)}°, {item.longitude.toFixed(1)}°
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="locate-btn"
              onClick={handleLocateMe}
              disabled={isLoading}
              title="Use my current location"
            >
              ⌖ Locate Me
            </button>

            <button type="submit" className="search-submit-btn" disabled={isLoading}>
              {isLoading ? (
                <span className="btn-spinner-wrap">
                  <span className="spinner-ring" aria-hidden="true" />
                  <span>Fetching…</span>
                </span>
              ) : (
                'Fetch Telemetry'
              )}
            </button>
          </form>

          <div className="chips-row">
            <span className="chips-label">Global Stations:</span>
            <div className="chips-list">
              {QUICK_CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  className={`city-chip ${
                    telemetry?.city.toLowerCase() === city.toLowerCase() ? 'active' : ''
                  }`}
                  onClick={() => handleCitySelect(city)}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {recentCities.length > 0 && (
            <div className="chips-row recent-row">
              <span className="chips-label">Recent Lookups:</span>
              <div className="chips-list">
                {recentCities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    className="city-chip subtle"
                    onClick={() => handleCitySelect(city)}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {pinnedStations.length > 0 && (
          <section className="pinned-bar" aria-label="Pinned Weather Stations">
            <div className="pinned-head">
              <span className="chips-label">PINNED TELEMETRY STATIONS ({pinnedStations.length})</span>
            </div>
            <div className="pinned-flex-row">
              {pinnedStations.map((station) => (
                <button
                  key={station.city}
                  type="button"
                  className={`pinned-card ${
                    telemetry?.city.toLowerCase() === station.city.toLowerCase() ? 'active' : ''
                  }`}
                  onClick={() => handleCitySelect(station.city)}
                >
                  <WeatherIcon condition={station.condition} isDay={station.isDay} size={30} />
                  <div className="pinned-meta">
                    <strong>{station.city}</strong>
                    <span>{station.country || 'Station'}</span>
                  </div>
                  <span className="pinned-temp">
                    {formatTemperature(station.temperatureC, unit)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {error && (
          <section className="error-banner" role="alert" aria-live="assertive">
            <div className="error-content">
              <span className="error-code-pill">{error.code}</span>
              <div>
                <strong>Telemetry Request Failed</strong>
                <p>{error.message}</p>
              </div>
            </div>
            <div className="error-actions">
              <button
                type="button"
                className="btn-secondary small"
                onClick={() => setError(null)}
              >
                Dismiss
              </button>
              <button
                type="button"
                className="btn-primary small"
                onClick={() => handleCitySelect('London')}
              >
                Load London
              </button>
            </div>
          </section>
        )}

        {isLoading && (
          <div className="loading-strip" role="status" aria-live="polite">
            <span className="spinner-ring large" aria-hidden="true" />
            <span>
              Querying live atmospheric telemetry for <strong>{searchInput || activeCity}</strong>…
            </span>
          </div>
        )}

        {telemetry && (
          <>
            <section className="hero-card" aria-label="Current Weather Telemetry">
              <div className="hero-left">
                <div className="hero-meta-row">
                  <span
                    className="atmosphere-badge"
                    style={{ borderColor: themePalette.accentColor }}
                  >
                    {themePalette.badgeLabel}
                  </span>
                  <span className="time-pill">
                    {telemetry.localTimeText} • {telemetry.isDay ? 'Daylight' : 'Nighttime'}
                  </span>
                </div>

                <div className="location-heading">
                  <div className="location-title-row">
                    <h2>
                      {telemetry.city}
                      {telemetry.country ? `, ${telemetry.country}` : ''}
                    </h2>
                    <div className="hero-action-pills">
                      <button
                        type="button"
                        className={`mini-action-btn ${isCurrentPinned ? 'pinned' : ''}`}
                        onClick={handleTogglePin}
                      >
                        {isCurrentPinned ? '★ Pinned' : '☆ Pin Station'}
                      </button>
                      <button
                        type="button"
                        className="mini-action-btn"
                        onClick={handleExportSnapshot}
                      >
                        ⬇ Export JSON
                      </button>
                    </div>
                  </div>
                  <p className="coords-line">
                    {telemetry.region ? `${telemetry.region} • ` : ''}
                    LAT {telemetry.latitude.toFixed(2)}° / LON {telemetry.longitude.toFixed(2)}° •{' '}
                    {telemetry.timezone}
                  </p>
                </div>

                <div className="temp-primary-row">
                  <span className="temp-value" data-testid="current-temperature">
                    {formatTemperature(telemetry.temperatureC, unit)}
                  </span>
                  <div className="condition-stack">
                    <span className="condition-title">{telemetry.conditionLabel}</span>
                    <span className="feels-like">
                      Feels like {formatTemperature(telemetry.feelsLikeC, unit)}
                    </span>
                    <span className="atmosphere-hint">{themePalette.atmosphereHint}</span>
                  </div>
                </div>
              </div>

              <div className="hero-right">
                <div
                  className="icon-stage"
                  style={{ boxShadow: `0 0 60px ${themePalette.glowColor}` }}
                >
                  <WeatherIcon
                    condition={telemetry.condition}
                    isDay={telemetry.isDay}
                    size={120}
                  />
                </div>
                {telemetry.forecast[0] && (
                  <div className="today-range-pill">
                    Next Day Range: {formatTemperature(telemetry.forecast[0].tempMinC, unit)} /{' '}
                    {formatTemperature(telemetry.forecast[0].tempMaxC, unit)}
                  </div>
                )}
              </div>
            </section>

            <section className="metrics-flex-row" aria-label="Atmospheric Telemetry Metrics">
              <article className="metric-card">
                <div className="metric-header">
                  <span className="metric-label">RELATIVE HUMIDITY</span>
                  <span className="metric-tag">HYGROMETER</span>
                </div>
                <div className="metric-value">{Math.round(telemetry.humidity)}%</div>
                <div className="progress-track" aria-hidden="true">
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(100, Math.max(0, telemetry.humidity))}%` }}
                  />
                </div>
                <p className="metric-foot">
                  {telemetry.humidity >= 75
                    ? 'High moisture saturation'
                    : telemetry.humidity <= 35
                    ? 'Dry ambient air mass'
                    : 'Balanced moisture comfort'}
                </p>
              </article>

              <article className="metric-card">
                <div className="metric-header">
                  <span className="metric-label">WIND VELOCITY</span>
                  <span className="metric-tag">ANEMOMETER</span>
                </div>
                <div className="metric-value">
                  {formatWindSpeed(telemetry.windSpeedKmh, unit)}
                </div>
                <p className="metric-sub">
                  Bearing {degreesToCompass(telemetry.windDirectionDeg)} (
                  {Math.round(telemetry.windDirectionDeg)}°)
                </p>
                <p className="metric-foot">
                  {telemetry.windSpeedKmh >= 35
                    ? 'Strong gust advisory'
                    : telemetry.windSpeedKmh >= 18
                    ? 'Moderate surface breeze'
                    : 'Calm surface airflow'}
                </p>
              </article>

              <article className="metric-card">
                <div className="metric-header">
                  <span className="metric-label">ATMOSPHERIC PRESSURE</span>
                  <span className="metric-tag">BAROMETER</span>
                </div>
                <div className="metric-value">{Math.round(telemetry.pressureHpa)} hPa</div>
                <p className="metric-sub">
                  System: <strong>{pressureStatus?.label}</strong>
                </p>
                <p className="metric-foot">Sea-level barometric equilibrium</p>
              </article>

              <article className="metric-card">
                <div className="metric-header">
                  <span className="metric-label">CLOUD COVER &amp; PRECIP</span>
                  <span className="metric-tag">CEILOMETER</span>
                </div>
                <div className="metric-value">{Math.round(telemetry.cloudCover)}%</div>
                <p className="metric-sub">
                  {telemetry.precipMm !== null
                    ? `Current Precip: ${telemetry.precipMm.toFixed(1)} mm`
                    : 'Live Sky Opacity'}
                </p>
                <p className="metric-foot">
                  {telemetry.cloudCover >= 75
                    ? 'Dense overcast canopy'
                    : telemetry.cloudCover >= 30
                    ? 'Broken cloud layers'
                    : 'Minimal sky obstruction'}
                </p>
              </article>
            </section>

            <AtmosphereInsights telemetry={telemetry} />

            <HourlyTelemetryChart hourly={telemetry.hourly} unit={unit} />

            <section className="forecast-section" aria-label="5-Day Temperature Forecast">
              <div className="section-head">
                <div>
                  <p className="eyebrow">EXTENDED HORIZON</p>
                  <h3>5-Day Temperature Forecast</h3>
                </div>
                <span className="telemetry-stamp">
                  Source: {telemetry.provider === 'open-meteo' ? 'Open-Meteo' : 'OpenWeatherMap'} •
                  Updated {new Date(telemetry.fetchedAtIso).toLocaleTimeString()}
                </span>
              </div>

              <div className="forecast-flex-grid">
                {telemetry.forecast.map((day) => {
                  const totalSpan = Math.max(1, forecastBounds.max - forecastBounds.min);
                  const leftPct = ((day.tempMinC - forecastBounds.min) / totalSpan) * 100;
                  const widthPct = Math.max(
                    12,
                    ((day.tempMaxC - day.tempMinC) / totalSpan) * 100
                  );

                  return (
                    <article key={day.date} className="forecast-card" data-testid="forecast-card">
                      <div className="forecast-card-top">
                        <div>
                          <div className="forecast-day">{day.dayLabel}</div>
                          <div className="forecast-date">{day.shortDate}</div>
                        </div>
                        <WeatherIcon condition={day.condition} isDay={true} size={46} />
                      </div>

                      <div className="forecast-condition">{day.conditionLabel}</div>

                      <div className="forecast-temp-row">
                        <span className="temp-min">
                          {formatNumericTemp(day.tempMinC, unit)}°
                        </span>
                        <div className="range-bar-track" aria-hidden="true">
                          <div
                            className="range-bar-fill"
                            style={{
                              left: `${Math.max(0, Math.min(88, leftPct))}%`,
                              width: `${Math.min(100 - leftPct, widthPct)}%`,
                            }}
                          />
                        </div>
                        <span className="temp-max">
                          {formatNumericTemp(day.tempMaxC, unit)}°
                        </span>
                      </div>

                      <div className="forecast-meta-foot">
                        <span>
                          💧 {day.precipChance !== null ? `${Math.round(day.precipChance)}%` : '—'}
                        </span>
                        <span>
                          💨{' '}
                          {day.windMaxKmh !== null
                            ? formatWindSpeed(day.windMaxKmh, unit)
                            : '—'}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <WeatherTaskTracker telemetry={telemetry} />
          </>
        )}
      </main>

      <ApiSettingsModal
        key={`${provider}-${owmApiKey}-${isSettingsOpen}`}
        isOpen={isSettingsOpen}
        provider={provider}
        apiKey={owmApiKey}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
}

export default App;
