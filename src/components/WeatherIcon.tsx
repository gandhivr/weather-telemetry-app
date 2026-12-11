import type { WeatherConditionKind } from '../types/weather';

interface WeatherIconProps {
  condition: WeatherConditionKind;
  isDay?: boolean;
  size?: number;
  className?: string;
}

export function WeatherIcon({
  condition,
  isDay = true,
  size = 64,
  className = '',
}: WeatherIconProps) {
  const label = `${condition}${!isDay ? ' night' : ''} weather icon`;

  if (condition === 'sunny' && !isDay) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <path
          d="M39.5 14.5A17.5 17.5 0 1 0 51.5 39.8 14.5 14.5 0 0 1 39.5 14.5Z"
          fill="#E0E7FF"
          stroke="#C7D2FE"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="46" cy="18" r="2" fill="#FDE68A" className="twinkle-star" />
        <circle cx="52" cy="27" r="1.4" fill="#E0E7FF" className="twinkle-star-delay" />
        <circle cx="21" cy="15" r="1.3" fill="#C7D2FE" className="twinkle-star" />
      </svg>
    );
  }

  if (condition === 'sunny') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <g className="sun-rays" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round">
          <line x1="32" y1="6" x2="32" y2="12" />
          <line x1="32" y1="52" x2="32" y2="58" />
          <line x1="6" y1="32" x2="12" y2="32" />
          <line x1="52" y1="32" x2="58" y2="32" />
          <line x1="13.6" y1="13.6" x2="17.8" y2="17.8" />
          <line x1="46.2" y1="46.2" x2="50.4" y2="50.4" />
          <line x1="50.4" y1="13.6" x2="46.2" y2="17.8" />
          <line x1="17.8" y1="46.2" x2="13.6" y2="50.4" />
        </g>
        <circle cx="32" cy="32" r="13" fill="#FBBF24" stroke="#FDE68A" strokeWidth="2.5" />
      </svg>
    );
  }

  if (condition === 'partly-cloudy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        {isDay ? (
          <>
            <circle cx="23" cy="24" r="9.5" fill="#FBBF24" stroke="#FDE68A" strokeWidth="2" />
            <g stroke="#FCD34D" strokeWidth="2.4" strokeLinecap="round">
              <line x1="23" y1="8" x2="23" y2="11.5" />
              <line x1="9" y1="24" x2="12.5" y2="24" />
              <line x1="12.5" y1="13.5" x2="15" y2="16" />
              <line x1="33.5" y1="13.5" x2="31" y2="16" />
            </g>
          </>
        ) : (
          <path
            d="M27 13A10 10 0 1 0 34 27 8.5 8.5 0 0 1 27 13Z"
            fill="#C7D2FE"
            stroke="#E0E7FF"
            strokeWidth="1.6"
          />
        )}
        <path
          d="M22 48h25a9 9 0 0 0 1.4-17.9A12 12 0 0 0 25 27.5 10.5 10.5 0 0 0 22 48Z"
          fill="#E2E8F0"
          stroke="#F8FAFC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (condition === 'overcast') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <path
          d="M19 36h27a8 8 0 0 0 1.5-15.8A10.5 10.5 0 0 0 26.8 18 9 9 0 0 0 19 36Z"
          fill="#94A3B8"
          opacity="0.7"
        />
        <path
          d="M17 48h29a9.5 9.5 0 0 0 1.3-18.9A12.5 12.5 0 0 0 23 26.2 11 11 0 0 0 17 48Z"
          fill="#CBD5E1"
          stroke="#F1F5F9"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (condition === 'rainy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <path
          d="M18 39h28a9 9 0 0 0 1.4-17.9A12 12 0 0 0 23.5 18 10.5 10.5 0 0 0 18 39Z"
          fill="#CBD5E1"
          stroke="#F1F5F9"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" className="rain-drops">
          <line x1="23" y1="45" x2="20" y2="54" />
          <line x1="33" y1="45" x2="30" y2="56" />
          <line x1="43" y1="45" x2="40" y2="54" />
        </g>
      </svg>
    );
  }

  if (condition === 'stormy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <path
          d="M18 37h28a9 9 0 0 0 1.4-17.9A12 12 0 0 0 23.5 16 10.5 10.5 0 0 0 18 37Z"
          fill="#94A3B8"
          stroke="#E2E8F0"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M34 38l-6 10h6l-3 10 10-13h-6l3-7Z"
          fill="#FBBF24"
          stroke="#FDE68A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="21" y1="43" x2="18.5" y2="51" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="45" y1="43" x2="42.5" y2="51" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (condition === 'snowy') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={label}
        className={`weather-svg ${className}`}
      >
        <path
          d="M18 38h28a9 9 0 0 0 1.4-17.9A12 12 0 0 0 23.5 17 10.5 10.5 0 0 0 18 38Z"
          fill="#E2E8F0"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <g fill="#E0F2FE" className="snow-flakes">
          <circle cx="23" cy="46" r="2.4" />
          <circle cx="33" cy="51" r="2.6" />
          <circle cx="43" cy="46" r="2.4" />
          <circle cx="28" cy="56" r="2" />
          <circle cx="39" cy="56" r="2" />
        </g>
      </svg>
    );
  }

  // mist / fog
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={label}
      className={`weather-svg ${className}`}
    >
      <path
        d="M20 33h24a7.5 7.5 0 0 0 1.2-14.9A10 10 0 0 0 25 15.8 9 9 0 0 0 20 33Z"
        fill="#CBD5E1"
        stroke="#F1F5F9"
        strokeWidth="2"
      />
      <g stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" opacity="0.9">
        <line x1="14" y1="41" x2="50" y2="41" />
        <line x1="18" y1="48" x2="46" y2="48" />
        <line x1="22" y1="55" x2="42" y2="55" />
      </g>
    </svg>
  );
}
