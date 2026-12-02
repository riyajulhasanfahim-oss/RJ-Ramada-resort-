import { useState } from 'react';
import { useResort } from '../context/ResortConfigContext';
import { RESORT_MEDIA } from '../config/resortConfig';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function BrandLogo({ variant = 'light', compact = false }: BrandLogoProps) {
  const { settings } = useResort();
  const [imgFailed, setImgFailed] = useState(false);
  const isDark = variant === 'dark';
  const logoSrc = settings.logoImage || RESORT_MEDIA.brandLogo;

  if (logoSrc && !imgFailed) {
    return (
      <span
        className={`inline-flex items-center shrink-0 select-none ${
          isDark
            ? compact
              ? 'rounded-xl bg-white px-2.5 py-1 shadow-xs'
              : 'rounded-xl bg-white px-3.5 py-2 shadow-sm'
            : ''
        }`}
      >
        <img
          src={logoSrc}
          alt={`${settings.brandName} — Relax, Refresh, Rejuvenate`}
          onError={() => setImgFailed(true)}
          className={
            compact
              ? 'h-9 w-auto max-w-[155px] object-contain block'
              : isDark
              ? 'h-12 sm:h-14 w-auto max-w-[210px] object-contain block'
              : 'h-11 sm:h-14 w-auto max-w-[185px] sm:max-w-[215px] object-contain block'
          }
        />
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none">
      <span className="font-display text-lg sm:text-[1.22rem] font-bold tracking-tight leading-none">
        <span className={isDark ? 'text-white' : 'text-[#0A2240]'}>RJ Ramada</span>{' '}
        <span className={isDark ? 'text-[#F5B922]' : 'text-[#C88D0A]'}>Resort</span>
      </span>
    </span>
  );
}
