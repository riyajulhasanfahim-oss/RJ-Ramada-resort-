import { useResort } from '../context/ResortConfigContext';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function BrandLogo({ variant = 'light', compact = false }: BrandLogoProps) {
  const { settings } = useResort();
  const isDark = variant === 'dark';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      {settings.logoImage ? (
        <img
          src={settings.logoImage}
          alt={settings.brandName}
          className={
            compact
              ? 'h-8 w-8 rounded-lg object-cover shrink-0'
              : 'h-9 w-9 rounded-lg object-cover shrink-0'
          }
        />
      ) : (
        <svg
          viewBox="0 0 48 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={compact ? 'h-8 w-9 shrink-0' : 'h-9 w-10 shrink-0'}
          aria-hidden="true"
        >
          {/* Golden sun arc */}
          <circle cx="29" cy="18" r="8.5" fill="#F5B922" fillOpacity={isDark ? '0.95' : '0.92'} />
          {/* Palm trunk */}
          <path
            d="M17.5 31C17.2 24.5 18.6 18.2 22 12.2"
            stroke={isDark ? '#FCD056' : '#0A2240'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Palm fronds */}
          <path
            d="M21.8 12.6C17.5 9.2 12 9.4 7.5 12.2"
            stroke="#E5A916"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M21.8 12.6C16.8 11.4 12.2 13.8 9.2 18.2"
            stroke="#F5B922"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M22.2 12.2C21.5 7.4 25 4.2 29.5 3.6"
            stroke="#F5B922"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M22.2 12.4C26.4 9.6 31.6 9.8 35.8 12.8"
            stroke="#E5A916"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M22.2 12.8C26.2 13.2 29.8 15.6 31.8 19.2"
            stroke="#F5B922"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Ocean waves */}
          <path
            d="M5 33.5C11 29.8 18 29.8 24 33.2C30 36.6 36.5 36.2 43 32.8"
            stroke={isDark ? '#60A5FA' : '#1B4578'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M9 38.5C14.8 35.6 21 35.6 26.8 38.4C31.8 40.8 36.8 40.6 41.5 38.2"
            stroke="#F5B922"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}

      <span className="font-display text-lg sm:text-[1.22rem] font-bold tracking-tight leading-none">
        <span className={isDark ? 'text-white' : 'text-[#0A2240]'}>RJ Ramada</span>{' '}
        <span className={isDark ? 'text-[#F5B922]' : 'text-[#C88D0A]'}>Resort</span>
      </span>
    </span>
  );
}
