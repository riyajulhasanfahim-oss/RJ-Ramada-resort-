import { ArrowRight, CalendarCheck } from 'lucide-react';
import { ResortImage } from './ResortImage';
import { formatBDT, type RoomConfig } from '../config/resortConfig';

interface RoomCardProps {
  room: RoomConfig;
  onBook: (room: RoomConfig) => void;
  onInspect: (room: RoomConfig) => void;
  nights?: number;
}

export function RoomCard({ room, onBook, onInspect, nights }: RoomCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200/85 transition-shadow duration-200 hover:shadow-[0_14px_34px_rgba(10,34,64,0.08)]">
      {/* 4:3 Room Photography */}
      <button
        type="button"
        onClick={() => onInspect(room)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A2240]/5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
        aria-label={`View details for ${room.name}`}
      >
        <ResortImage
          src={room.image}
          alt={room.imageAlt}
          fallbackTitle={room.name}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#06162B]/65 via-[#06162B]/20 to-transparent"
        />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
          <span className="text-xs font-medium tracking-wide text-white/95">
            {room.viewType}
          </span>
        </div>
      </button>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata kicker */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 tabular-nums">
          <span>Up to {room.maxGuests} Guests</span>
          <span aria-hidden="true">·</span>
          <span>{room.bedType}</span>
          <span aria-hidden="true">·</span>
          <span>{room.sizeSqFt} sq ft</span>
        </div>

        <h3 className="mt-2 font-display text-xl font-semibold text-[#0A2240] leading-snug">
          {room.name}
        </h3>

        <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-2">
          {room.tagline}.
        </p>

        {/* Clean inline facility list (Zero-Pill discipline) */}
        <p className="mt-3.5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
          {room.facilities.slice(0, 4).join('  ·  ')}
        </p>

        {/* Price + Actions */}
        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-2 pb-4">
            <div>
              <span className="text-2xl font-bold tracking-tight text-[#0A2240] tabular-nums">
                {formatBDT(room.pricePerNight)}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">/ night</span>
            </div>
            {nights && nights > 1 && (
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {formatBDT(room.pricePerNight * nights)} for {nights} nights
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onBook(room)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5B922] px-4 py-2.5 text-sm font-semibold text-[#0A2240] transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>Book Now</span>
            </button>
            <button
              type="button"
              onClick={() => onInspect(room)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0A2240] transition-colors duration-150 hover:border-[#0A2240]/30 hover:bg-[#F3F7FB] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
            >
              <span>Details</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
