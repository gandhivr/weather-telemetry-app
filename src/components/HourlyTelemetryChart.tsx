import { useState } from 'react';
import type { HourlyPoint, TemperatureUnit } from '../types/weather';
import { formatNumericTemp, formatWindSpeed } from '../utils/weatherTheme';
import { WeatherIcon } from './WeatherIcon';

interface HourlyTelemetryChartProps {
  hourly: HourlyPoint[];
  unit: TemperatureUnit;
}

export function HourlyTelemetryChart({ hourly, unit }: HourlyTelemetryChartProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!hourly.length) {
    return null;
  }

  const displayPoints = hourly.slice(0, 12);
  const activeIndex = Math.min(selectedIndex, displayPoints.length - 1);
  const activePoint = displayPoints[activeIndex];

  const temps = displayPoints.map((pt) => formatNumericTemp(pt.temperatureC, unit));
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const span = Math.max(2, maxTemp - minTemp);

  const svgWidth = 680;
  const svgHeight = 150;
  const padX = 28;
  const padTop = 26;
  const padBottom = 28;
  const usableWidth = svgWidth - padX * 2;
  const usableHeight = svgHeight - padTop - padBottom;

  const coords = displayPoints.map((pt, idx) => {
    const x =
      displayPoints.length === 1
        ? svgWidth / 2
        : padX + (idx / (displayPoints.length - 1)) * usableWidth;
    const normTemp = formatNumericTemp(pt.temperatureC, unit);
    const y = padTop + usableHeight - ((normTemp - minTemp) / span) * usableHeight;
    return { x, y, pt, tempLabel: `${normTemp}°` };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    svgHeight - padBottom
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(svgHeight - padBottom).toFixed(1)} Z`;

  return (
    <section className="hourly-section" aria-label="Hourly Telemetry Curve">
      <div className="section-head">
        <div>
          <p className="eyebrow">24H TELEMETRY TIMELINE</p>
          <h3>Hourly Temperature &amp; Precipitation</h3>
        </div>
        {activePoint && (
          <div className="hourly-inspector-pill" data-testid="hourly-inspector">
            <strong>{activePoint.hourLabel}</strong>
            <span>• {formatNumericTemp(activePoint.temperatureC, unit)}°{unit}</span>
            <span>• 💧 {activePoint.precipChance ?? 0}%</span>
            <span>• 💨 {formatWindSpeed(activePoint.windSpeedKmh, unit)}</span>
          </div>
        )}
      </div>

      <div className="chart-frame">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="hourly-svg"
          role="img"
          aria-label="Hourly temperature trend chart"
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {coords.map((c) => {
            const precipPct = c.pt.precipChance ?? 0;
            const barHeight = Math.max(0, (precipPct / 100) * 34);
            return (
              <rect
                key={`precip-${c.pt.timeIso}`}
                x={c.x - 7}
                y={svgHeight - padBottom - barHeight}
                width={14}
                height={barHeight}
                rx={3}
                fill="rgba(56, 189, 248, 0.25)"
              />
            );
          })}

          <path d={areaPath} fill="url(#tempAreaGrad)" />
          <path d={linePath} fill="none" stroke="#7dd3fc" strokeWidth="3" strokeLinecap="round" />

          {coords.map((c, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <g
                key={c.pt.timeIso}
                className="chart-node"
                onClick={() => setSelectedIndex(idx)}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 6.5 : 4}
                  fill={isSelected ? '#fbbf24' : '#e0f2fe'}
                  stroke="#0f172a"
                  strokeWidth="2"
                />
                <text
                  x={c.x}
                  y={c.y - 11}
                  textAnchor="middle"
                  fill={isSelected ? '#fde68a' : '#e2e8f0'}
                  fontSize="11"
                  fontWeight={isSelected ? '700' : '500'}
                >
                  {c.tempLabel}
                </text>
                <text
                  x={c.x}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fill={isSelected ? '#7dd3fc' : 'rgba(203, 213, 225, 0.7)'}
                  fontSize="10"
                >
                  {c.pt.hourLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="hourly-strip">
        {displayPoints.map((pt, idx) => (
          <button
            key={pt.timeIso}
            type="button"
            className={`hourly-pill ${idx === activeIndex ? 'active' : ''}`}
            onClick={() => setSelectedIndex(idx)}
          >
            <span className="hourly-pill-time">{pt.hourLabel}</span>
            <WeatherIcon condition={pt.condition} isDay={pt.isDay} size={28} />
            <span className="hourly-pill-temp">{formatNumericTemp(pt.temperatureC, unit)}°</span>
            <span className="hourly-pill-rain">💧 {pt.precipChance ?? 0}%</span>
          </button>
        ))}
      </div>
    </section>
  );
}
