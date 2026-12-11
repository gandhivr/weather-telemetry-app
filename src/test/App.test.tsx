import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as weatherApi from '../services/weatherApi';
import { WeatherApiError, type WeatherTelemetry } from '../types/weather';

const LONDON_MOCK: WeatherTelemetry = {
  city: 'London',
  region: 'England',
  country: 'United Kingdom',
  latitude: 51.51,
  longitude: -0.13,
  timezone: 'Europe/London',
  localTimeText: 'Fri, 03:00 PM',
  isDay: true,
  condition: 'rainy',
  conditionLabel: 'Moderate Rain',
  temperatureC: 11,
  feelsLikeC: 9,
  humidity: 86,
  windSpeedKmh: 24,
  windDirectionDeg: 225,
  pressureHpa: 1002,
  cloudCover: 90,
  precipMm: 2.4,
  uvIndex: 1.8,
  sunriseIso: '2026-12-11T07:55',
  sunsetIso: '2026-12-11T15:52',
  airQuality: { usAqi: 28, pm25: 6.2, pm10: 11.4, ozone: 39 },
  hourly: [
    {
      timeIso: '2026-12-11T15:00',
      hourLabel: 'Now',
      temperatureC: 11,
      precipChance: 80,
      condition: 'rainy',
      windSpeedKmh: 24,
      isDay: true,
    },
    {
      timeIso: '2026-12-11T16:00',
      hourLabel: '4PM',
      temperatureC: 10,
      precipChance: 65,
      condition: 'rainy',
      windSpeedKmh: 22,
      isDay: false,
    },
  ],
  provider: 'open-meteo',
  fetchedAtIso: '2026-12-11T15:00:00.000Z',
  forecast: [
    {
      date: '2026-12-12',
      dayLabel: 'Sat',
      shortDate: 'Dec 12',
      condition: 'overcast',
      conditionLabel: 'Overcast',
      tempMaxC: 12,
      tempMinC: 7,
      precipChance: 40,
      windMaxKmh: 20,
    },
    {
      date: '2026-12-13',
      dayLabel: 'Sun',
      shortDate: 'Dec 13',
      condition: 'sunny',
      conditionLabel: 'Clear Sky',
      tempMaxC: 14,
      tempMinC: 6,
      precipChance: 10,
      windMaxKmh: 12,
    },
    {
      date: '2026-12-14',
      dayLabel: 'Mon',
      shortDate: 'Dec 14',
      condition: 'partly-cloudy',
      conditionLabel: 'Partly Cloudy',
      tempMaxC: 13,
      tempMinC: 8,
      precipChance: 20,
      windMaxKmh: 16,
    },
    {
      date: '2026-12-15',
      dayLabel: 'Tue',
      shortDate: 'Dec 15',
      condition: 'rainy',
      conditionLabel: 'Slight Rain',
      tempMaxC: 10,
      tempMinC: 5,
      precipChance: 75,
      windMaxKmh: 28,
    },
    {
      date: '2026-12-16',
      dayLabel: 'Wed',
      shortDate: 'Dec 16',
      condition: 'sunny',
      conditionLabel: 'Mainly Clear',
      tempMaxC: 15,
      tempMinC: 7,
      precipChance: 5,
      windMaxKmh: 10,
    },
  ],
};

const TOKYO_NIGHT_MOCK: WeatherTelemetry = {
  ...LONDON_MOCK,
  city: 'Tokyo',
  region: 'Tokyo',
  country: 'Japan',
  isDay: false,
  condition: 'sunny',
  conditionLabel: 'Clear Sky',
  temperatureC: 20,
  feelsLikeC: 20,
  humidity: 55,
  windSpeedKmh: 10,
  pressureHpa: 1018,
  airQuality: { usAqi: 36, pm25: 8.5, pm10: 14.0, ozone: 44 },
};

describe('App Weather Telemetry Dashboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('loads telemetry, supports AQI/hourly/pinning/tasks, changes themes, and handles errors', async () => {
    vi.spyOn(weatherApi, 'searchCitySuggestions').mockResolvedValue([]);
    const spy = vi
      .spyOn(weatherApi, 'fetchWeatherTelemetry')
      .mockResolvedValueOnce(LONDON_MOCK)
      .mockResolvedValueOnce(TOKYO_NIGHT_MOCK)
      .mockRejectedValueOnce(
        new WeatherApiError('No matching city found for "Atlantis999".', 'CITY_NOT_FOUND', 404)
      );

    const { container } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('London, United Kingdom')).toBeInTheDocument();
    });

    expect(screen.getByTestId('current-temperature')).toHaveTextContent('11°C');
    expect(screen.getByTestId('aqi-value')).toHaveTextContent('28');
    expect(screen.getByTestId('hourly-inspector')).toHaveTextContent('Now');
    expect(screen.getAllByTestId('forecast-card')).toHaveLength(5);
    expect(container.querySelector('[data-theme="rainy"]')).toBeInTheDocument();

    // Pin London station
    fireEvent.click(screen.getByRole('button', { name: /Pin Station/i }));
    expect(screen.getByText(/PINNED TELEMETRY STATIONS \(1\)/i)).toBeInTheDocument();

    // Select 4PM hourly pill
    fireEvent.click(screen.getByRole('button', { name: /4PM/i }));
    expect(screen.getByTestId('hourly-inspector')).toHaveTextContent('4PM');

    // Add a weather-aware task
    const taskInput = screen.getByLabelText('New weather task title');
    fireEvent.change(taskInput, { target: { value: 'Check Balcony Sensors' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Track Task/i }));
    expect(screen.getByText('Check Balcony Sensors')).toBeInTheDocument();

    // Search Tokyo -> switches theme to night
    const input = screen.getByLabelText('Search city name');
    fireEvent.change(input, { target: { value: 'Tokyo' } });
    fireEvent.click(screen.getByRole('button', { name: /Fetch Telemetry/i }));

    await waitFor(() => {
      expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
    });
    expect(container.querySelector('[data-theme="night"]')).toBeInTheDocument();

    // Toggle to Fahrenheit
    fireEvent.click(screen.getByRole('button', { name: /Switch temperature unit/i }));
    expect(screen.getByTestId('current-temperature')).toHaveTextContent('68°F');

    // Search invalid city -> displays graceful error alert
    fireEvent.change(input, { target: { value: 'Atlantis999' } });
    fireEvent.click(screen.getByRole('button', { name: /Fetch Telemetry/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('CITY_NOT_FOUND');
    });
    expect(spy).toHaveBeenCalledTimes(3);
  });
});
