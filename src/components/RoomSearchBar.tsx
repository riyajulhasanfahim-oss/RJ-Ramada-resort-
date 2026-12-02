import React from 'react';
import { Calendar, Users, Search } from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';

interface RoomSearchBarProps {
  onSearch?: () => void;
  ctaLabel?: string;
  compact?: boolean;
}

export function RoomSearchBar({
  onSearch,
  ctaLabel = 'Find Rooms',
  compact = false,
}: RoomSearchBarProps) {
  const { searchCriteria, setSearchCriteria, getNightsCount, navigateTo } = useResort();
  const nights = getNightsCount();

  const handleCheckInChange = (value: string) => {
    setSearchCriteria((prev) => {
      const nextOut =
        prev.checkOut <= value
          ? (() => {
              const d = new Date(value);
              d.setDate(d.getDate() + 1);
              return d.toISOString().split('T')[0];
            })()
          : prev.checkOut;
      return { ...prev, checkIn: value, checkOut: nextOut };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch();
    } else {
      navigateTo('rooms');
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Search available resort rooms"
      className={`w-full rounded-2xl bg-white border border-slate-200/90 shadow-[0_10px_28px_rgba(10,34,64,0.09)] ${
        compact ? 'p-3 sm:p-4' : 'p-3.5 sm:p-5'
      }`}
    >
      {!compact && (
        <div className="mb-2.5 sm:mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-sm sm:text-lg font-semibold text-[#0A2240]">
            Check Room Availability
          </h2>
          <span className="text-[11px] sm:text-xs font-semibold text-[#B47D07] tabular-nums">
            {nights} {nights === 1 ? 'night' : 'nights'} · {searchCriteria.guests}{' '}
            {searchCriteria.guests === 1 ? 'guest' : 'guests'} · Pay at Hotel
          </span>
        </div>
      )}

      {/* Compact 2-column grid on mobile so Check-in/Check-out and Guests/Search sit side-by-side */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-12 lg:items-end">
        {/* Check-in */}
        <div className="lg:col-span-3">
          <label
            htmlFor="search-checkin"
            className="mb-1 block text-[11px] sm:text-xs font-semibold text-[#0A2240]"
          >
            Check-in
          </label>
          <div className="relative">
            <Calendar
              className="pointer-events-none absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-[#1B4578]"
              strokeWidth={2}
            />
            <input
              id="search-checkin"
              type="date"
              min={today}
              value={searchCriteria.checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              required
              className="h-10 sm:h-11 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-8 sm:pl-9 pr-2 text-xs sm:text-sm font-medium text-[#0A2240] tabular-nums transition-colors focus:border-[#0A2240] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Check-out */}
        <div className="lg:col-span-3">
          <label
            htmlFor="search-checkout"
            className="mb-1 block text-[11px] sm:text-xs font-semibold text-[#0A2240]"
          >
            Check-out
          </label>
          <div className="relative">
            <Calendar
              className="pointer-events-none absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-[#1B4578]"
              strokeWidth={2}
            />
            <input
              id="search-checkout"
              type="date"
              min={searchCriteria.checkIn || today}
              value={searchCriteria.checkOut}
              onChange={(e) =>
                setSearchCriteria((prev) => ({ ...prev, checkOut: e.target.value }))
              }
              required
              className="h-10 sm:h-11 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-8 sm:pl-9 pr-2 text-xs sm:text-sm font-medium text-[#0A2240] tabular-nums transition-colors focus:border-[#0A2240] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Guests */}
        <div className="lg:col-span-3">
          <label
            htmlFor="search-guests"
            className="mb-1 block text-[11px] sm:text-xs font-semibold text-[#0A2240]"
          >
            Guests
          </label>
          <div className="relative">
            <Users
              className="pointer-events-none absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-[#1B4578]"
              strokeWidth={2}
            />
            <select
              id="search-guests"
              value={searchCriteria.guests}
              onChange={(e) =>
                setSearchCriteria((prev) => ({
                  ...prev,
                  guests: Number(e.target.value),
                }))
              }
              className="h-10 sm:h-11 w-full appearance-none rounded-xl border border-slate-200 bg-[#FAFBFD] pl-8 sm:pl-9 pr-7 text-xs sm:text-sm font-medium text-[#0A2240] transition-colors focus:border-[#0A2240] focus:bg-white focus:outline-none cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-end lg:col-span-3">
          <button
            type="submit"
            className="flex h-10 sm:h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A2240] px-3 sm:px-5 text-xs sm:text-sm font-semibold text-white transition-all duration-150 hover:bg-[#11325B] active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B922]"
          >
            <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#F5B922] shrink-0" strokeWidth={2.2} />
            <span>{ctaLabel}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
