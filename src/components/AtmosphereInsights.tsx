import type { WeatherTelemetry } from '../types/weather';
import { classifyAqi, classifyUvIndex, computeDaylightInfo } from '../utils/weatherTheme';

interface AtmosphereInsightsProps {
  telemetry: WeatherTelemetry;
}

export function AtmosphereInsights({ telemetry }: AtmosphereInsightsProps) {
  const aqi = telemetry.airQuality;
  const aqiInfo = aqi ? classifyAqi(aqi.usAqi) : null;
  const uvInfo = telemetry.uvIndex !== null ? classifyUvIndex(telemetry.uvIndex) : null;
  const daylight = computeDaylightInfo(
    telemetry.sunriseIso,
    telemetry.sunsetIso,
    telemetry.timezone
  );

  return (
    <section className="insights-flex-row" aria-label="Air Quality and Solar Telemetry">
      <article className="insight-card">
        <div className="metric-header">
          <span className="metric-label">AIR QUALITY INDEX (US AQI)</span>
          <span className="metric-tag">SPECTROMETER</span>
        </div>

        {aqi && aqiInfo ? (
          <>
            <div className="insight-main-row">
              <span className="metric-value" data-testid="aqi-value">
                {aqi.usAqi}
              </span>
              <span className={`status-badge tone-${aqiInfo.tone}`}>{aqiInfo.label}</span>
            </div>
            <p className="metric-foot">{aqiInfo.advice}</p>
            <div className="pollutant-row">
              <span>PM2.5: {aqi.pm25 !== null ? `${aqi.pm25.toFixed(1)} µg/m³` : '—'}</span>
              <span>PM10: {aqi.pm10 !== null ? `${aqi.pm10.toFixed(1)} µg/m³` : '—'}</span>
              <span>O₃: {aqi.ozone !== null ? `${Math.round(aqi.ozone)} µg/m³` : '—'}</span>
            </div>
          </>
        ) : (
          <p className="metric-foot">
            Air quality spectrometer unavailable for the selected provider.
          </p>
        )}
      </article>

      <article className="insight-card">
        <div className="metric-header">
          <span className="metric-label">SOLAR ARC &amp; UV INDEX</span>
          <span className="metric-tag">PYRANOMETER</span>
        </div>

        <div className="insight-main-row">
          <span className="metric-value">
            {telemetry.uvIndex !== null ? `UV ${telemetry.uvIndex.toFixed(1)}` : 'Solar Cycle'}
          </span>
          {uvInfo && <span className={`status-badge tone-${uvInfo.tone}`}>{uvInfo.label}</span>}
        </div>

        <div className="daylight-arc-block">
          <div className="progress-track" aria-hidden="true">
            <div
              className="progress-fill solar-fill"
              style={{ width: `${daylight.progressPct}%` }}
            />
          </div>
          <div className="sun-times-row">
            <span>☀ Rise: {daylight.sunriseLabel}</span>
            <span>{daylight.progressPct}% daylight</span>
            <span>☾ Set: {daylight.sunsetLabel}</span>
          </div>
        </div>

        <p className="metric-foot">
          {uvInfo ? uvInfo.advice : 'Sunrise & sunset cycle synced to local timezone'}
        </p>
      </article>
    </section>
  );
}
