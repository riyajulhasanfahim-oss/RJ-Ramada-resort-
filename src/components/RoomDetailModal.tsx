import { useEffect, useState } from 'react';
import { X, Check, CalendarCheck, CalendarX2, Users, Maximize2, BedDouble, Eye } from 'lucide-react';
import { ResortImage } from './ResortImage';
import { formatBDT, type RoomConfig } from '../config/resortConfig';
import type { StayPriceBreakdown } from '../services/adminService';

interface RoomDetailModalProps {
  room: RoomConfig | null;
  nights: number;
  occupiedDates?: string[];
  stayPricing?: StayPriceBreakdown;
  onClose: () => void;
  onBook: (room: RoomConfig) => void;
}

export function RoomDetailModal({
  room,
  nights,
  occupiedDates = [],
  stayPricing,
  onClose,
  onBook,
}: RoomDetailModalProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [room?.id]);

  useEffect(() => {
    if (!room) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [room, onClose]);

  if (!room) return null;

  const photos =
    room.images && room.images.length > 0 ? room.images : [room.image];
  const activePhoto = photos[activePhotoIndex] ?? room.image;
  const estimatedTotal = stayPricing ? stayPricing.finalTotal : room.pricePerNight * nights;
  const effectiveNightly = stayPricing ? stayPricing.effectiveNightlyRate : room.pricePerNight;
  const isReserved = occupiedDates.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 backdrop-blur-xs sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sheet Handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300" aria-hidden="true" />
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close room details"
          className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0A2240] shadow-sm backdrop-blur-xs transition-colors hover:bg-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Scrollable Content */}
        <div className="overflow-y-auto">
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A2240]/10">
            <ResortImage
              src={activePhoto}
              alt={room.imageAlt}
              fallbackTitle={room.name}
              className="h-full w-full object-cover"
            />
          </div>

          {photos.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-100 bg-[#FAFBFD] px-5 py-2.5 sm:px-7">
              {photos.map((photoSrc, idx) => (
                <button
                  key={`${room.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`View photo ${idx + 1} of ${room.name}`}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                    idx === activePhotoIndex
                      ? 'border-[#0A2240]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <ResortImage
                    src={photoSrc}
                    alt={`${room.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="p-5 sm:p-7 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#B47D07]">
                {room.category} Category · {room.viewType}
              </p>
              <h3
                id="room-modal-title"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0A2240]"
              >
                {room.name}
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-slate-600">
                {room.description}
              </p>
              {stayPricing?.hasSeasonalAdjustment && stayPricing.appliedSeasonName && (
                <p className="mt-2.5 text-xs font-semibold text-[#9A6A04] bg-[#FEF5D7]/70 border border-[#E5A916]/40 rounded-lg px-3 py-2">
                  Seasonal rate applied ({stayPricing.appliedSeasonName}):{' '}
                  {formatBDT(effectiveNightly)} / night avg.
                </p>
              )}
              {isReserved && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-medium text-amber-900 tabular-nums">
                  Already reserved on {occupiedDates.join(', ')}. Adjust your check-in or check-out
                  dates to reserve this room.
                </div>
              )}
            </div>

            {/* Key Room Specs */}
            <div className="grid grid-cols-2 gap-3 border-y border-slate-100 py-4 sm:grid-cols-4">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#1B4578] shrink-0" />
                <div className="text-xs">
                  <p className="text-slate-500">Capacity</p>
                  <p className="font-semibold text-[#0A2240] tabular-nums">
                    Up to {room.maxGuests}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <BedDouble className="h-4 w-4 text-[#1B4578] shrink-0" />
                <div className="text-xs">
                  <p className="text-slate-500">Bedding</p>
                  <p className="font-semibold text-[#0A2240]">{room.bedType}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Maximize2 className="h-4 w-4 text-[#1B4578] shrink-0" />
                <div className="text-xs">
                  <p className="text-slate-500">Room Size</p>
                  <p className="font-semibold text-[#0A2240] tabular-nums">
                    {room.sizeSqFt} sq ft
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Eye className="h-4 w-4 text-[#1B4578] shrink-0" />
                <div className="text-xs">
                  <p className="text-slate-500">Outlook</p>
                  <p className="font-semibold text-[#0A2240] truncate">{room.viewType}</p>
                </div>
              </div>
            </div>

            {/* Facilities & Highlights */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold text-[#0A2240]">Room Facilities</h4>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {room.facilities.map((facility) => (
                    <li key={facility} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-[#C88D0A] shrink-0" strokeWidth={2.3} />
                      <span>{facility}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-sm font-semibold text-[#0A2240]">Stay Highlights</h4>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {room.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 text-[#1B4578] shrink-0" strokeWidth={2.3} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Bottom Action Bar */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-[#FAFBFD] px-5 py-4 sm:px-7 pb-safe">
          <div>
            <p className="text-xs text-slate-500 tabular-nums">
              {formatBDT(effectiveNightly)} / night · Est. {nights}{' '}
              {nights === 1 ? 'night' : 'nights'}
            </p>
            <p className="text-lg sm:text-xl font-bold text-[#0A2240] tabular-nums">
              {formatBDT(estimatedTotal)}
            </p>
          </div>
          {isReserved ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-500 cursor-not-allowed whitespace-nowrap"
            >
              <CalendarX2 className="h-4 w-4 shrink-0" />
              <span>Reserved for Dates</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBook(room);
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#F5B922] px-6 py-2.5 text-sm font-semibold text-[#0A2240] transition-colors hover:bg-[#E5A916] active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" />
              <span>Book This Room</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
