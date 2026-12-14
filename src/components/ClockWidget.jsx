import React, { useEffect, useState } from 'react';

const FONT_CLASSES = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
};

const SIZE_CLASSES = {
  sm: 'text-5xl sm:text-6xl',
  md: 'text-7xl sm:text-8xl',
  lg: 'text-8xl sm:text-9xl',
};

function getFormattedTime(now, format) {
  let hours = now.getHours();
  let period = '';

  if (format === '12h') {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
  }

  const hoursStr = String(hours).padStart(2, '0');
  const minutesStr = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return { time: `${hoursStr}:${minutesStr}`, period, dateLabel };
}

export default function ClockWidget({ settings }) {
  const [clock, setClock] = useState(() => getFormattedTime(new Date(), settings.clockFormat));

  useEffect(() => {
    setClock(getFormattedTime(new Date(), settings.clockFormat));
    const interval = setInterval(() => {
      setClock(getFormattedTime(new Date(), settings.clockFormat));
    }, 1000);
    return () => clearInterval(interval);
  }, [settings.clockFormat]);

  const fontClass = FONT_CLASSES[settings.clockFont] || FONT_CLASSES.sans;
  const sizeClass = SIZE_CLASSES[settings.clockSize] || SIZE_CLASSES.md;

  return (
    <div className="flex flex-col items-center text-center text-white select-none">
      <div className="flex items-baseline justify-center gap-2">
        <h1
          style={
            settings.adaptiveTheme
              ? { textShadow: '0 4px 28px rgba(0,0,0,0.65), 0 0 36px color-mix(in srgb, var(--accent-color) 28%, transparent)' }
              : undefined
          }
          className={`${fontClass} ${sizeClass} font-semibold tracking-tight tabular-nums drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] transition-all duration-300`}
        >
          {clock.time}
        </h1>
        {clock.period && (
          <span className="text-lg sm:text-2xl font-medium tracking-wider text-(--accent-color) drop-shadow">
            {clock.period}
          </span>
        )}
      </div>

      <p className="mt-2 text-sm sm:text-base font-medium tracking-wide text-white/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
        {clock.dateLabel}
      </p>
    </div>
  );
}