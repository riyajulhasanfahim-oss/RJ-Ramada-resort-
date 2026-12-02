import { useState } from 'react';
import { Palmtree } from 'lucide-react';

interface ResortImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function ResortImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle = 'RJ Ramada Resort',
  loading = 'lazy',
}: ResortImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0A2240] via-[#11325B] to-[#06162B] p-6 text-center text-white"
      >
        <Palmtree className="mb-2.5 h-8 w-8 text-[#F5B922]" strokeWidth={1.6} />
        <span className="font-display text-base font-semibold tracking-tight text-white">
          {fallbackTitle}
        </span>
        <span className="mt-1 text-xs text-slate-300">Cox&apos;s Bazar, Bangladesh</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
