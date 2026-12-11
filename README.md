# Real-Time Weather Forecast & Climate Telemetry App

A live atmospheric telemetry, 24-hour curve, AQI/UV insights, and weather-aware task tracking dashboard built with **React**, **TypeScript**, **Vite**, **CSS Flexbox**, and asynchronous **`fetch()` / `async-await`** REST API integration.

**Live app:** https://gandhivr.github.io/weather-telemetry-app/

## Features

- **Live Global Weather Telemetry & City Autocomplete**: Debounced global city search suggestions with coordinates, plus one-click **Geolocation (`⌖ Locate Me`)** lookup.
- **24-Hour Hourly Telemetry Chart**: Interactive SVG temperature curve + precipitation probability bars with click-to-inspect hourly cards.
- **Air Quality (US AQI) & Solar/UV Insights**: Real-time US AQI, PM2.5, PM10, Ozone (O₃), UV index classification, and Sunrise/Sunset daylight progress arc.
- **Pinned Stations Watchlist**: Pin multiple global cities (`☆ Pin Station`) to compare live temperatures and conditions at a glance.
- **Weather-Aware Dynamic Task Tracker**: Add and filter tasks (`Outdoor`, `Commute`, `Drone / Aerial`, `Solar / Field`) automatically scored as `OPTIMAL`, `CAUTION`, or `HOLD` against the active city's live telemetry.
- **Dynamic Background Gradients & Animated SVG Icons**: Smooth viewport gradient transitions for `sunny`, `rainy`, `overcast`, `snowy`, and `night` conditions.
- **5-Day Forecast Strip**: Rendered dynamically via `Array.map()` in a responsive CSS Flexbox layout with temperature range bars, precipitation chance, and peak wind speed.
- **Dual REST API Provider Support + JSON Export + Auto-Refresh**: Default zero-config **Open-Meteo Live** mode, optional **OpenWeatherMap API** key mode, 5-minute auto-refresh toggle, and telemetry JSON snapshot download.

## Scripts

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit & component tests
npm run build    # Type-check and build production bundle
npm run preview  # Preview production build on port 4173
```

## Deploying (GitHub Pages)

The site is served by GitHub Pages from the `docs/` folder of the `main` branch. `npm run build` writes the production files there (`vite.config.ts` sets `outDir: 'docs'` and `base: './'`, so the app works from the `/weather-telemetry-app/` address). To update the live site:

```bash
npm test
npm run build
git add -A
git commit -m "Describe the change"
git push
```

GitHub Pages publishes the new version about a minute after the push.

## Notes

- Sunrise, sunset and the daylight bar are shown in the **city's** local time. Open-Meteo sends these times without a timezone offset, so they are read as the city's clock time rather than parsed with `new Date()`, which would use the viewer's timezone. `src/test/weatherTheme.test.ts` covers this for London, Ahmedabad and OpenWeatherMap's fixed offsets such as `UTC+5:30`.
- No API key is needed: the default Open-Meteo mode is free. An optional OpenWeatherMap key is typed in by each visitor and kept only in their own browser (`localStorage`); it is never part of the code.
