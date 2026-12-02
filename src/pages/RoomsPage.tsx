import { useState, useMemo } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import {
  ROOM_CATEGORIES,
  type RoomCategory,
  type RoomConfig,
} from '../config/resortConfig';
import { RoomSearchBar } from '../components/RoomSearchBar';
import { RoomCard } from '../components/RoomCard';
import { RoomDetailModal } from '../components/RoomDetailModal';

type SortOption = 'recommended' | 'price-asc' | 'price-desc' | 'capacity';

export function RoomsPage() {
  const {
    rooms,
    searchCriteria,
    getNightsCount,
    getStayPricing,
    navigateTo,
    occupiedDatesByRoom,
    availabilityLoading,
    isRoomAvailable,
  } = useResort();

  const [selectedCategory, setSelectedCategory] = useState<'All' | RoomCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [filterByGuestCount, setFilterByGuestCount] = useState(false);
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [inspectedRoom, setInspectedRoom] = useState<RoomConfig | null>(null);

  const nights = getNightsCount();

  const availableCount = useMemo(
    () => rooms.filter((r) => isRoomAvailable(r.id)).length,
    [rooms, isRoomAvailable]
  );

  const displayedRooms = useMemo(() => {
    let list = [...rooms];

    if (selectedCategory !== 'All') {
      list = list.filter((r) => r.category === selectedCategory);
    }

    if (filterByGuestCount) {
      list = list.filter((r) => r.maxGuests >= searchCriteria.guests);
    }

    if (onlyAvailable && !availabilityLoading) {
      list = list.filter((r) => isRoomAvailable(r.id));
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort(
          (a, b) =>
            getStayPricing(a).effectiveNightlyRate - getStayPricing(b).effectiveNightlyRate
        );
        break;
      case 'price-desc':
        list.sort(
          (a, b) =>
            getStayPricing(b).effectiveNightlyRate - getStayPricing(a).effectiveNightlyRate
        );
        break;
      case 'capacity':
        list.sort((a, b) => b.maxGuests - a.maxGuests);
        break;
      default:
        break;
    }

    return list;
  }, [
    rooms,
    selectedCategory,
    filterByGuestCount,
    searchCriteria.guests,
    onlyAvailable,
    availabilityLoading,
    isRoomAvailable,
    sortBy,
    getStayPricing,
  ]);

  const handleBookRoom = (room: RoomConfig) => {
    navigateTo('booking', { roomId: room.id });
  };

  return (
    <div className="pb-16">
      {/* Page Header */}
      <section className="bg-[#0A2240] text-white pt-10 pb-20 sm:pt-14 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            Cox&apos;s Bazar Accommodations
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Our Rooms &amp; Suites
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
            Check real-time availability across Standard, Deluxe, Premium, Family Room, and Sea
            View Suite categories for your selected stay dates.
          </p>
        </div>
      </section>

      {/* Overlapping Search Bar */}
      <div className="mx-auto -mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <RoomSearchBar
          compact
          ctaLabel="Check Availability"
          onSearch={() => {
            setOnlyAvailable(true);
            setFilterByGuestCount(true);
          }}
        />
      </div>

      {/* Filters & Sorting Toolbar */}
      <div className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Tabs */}
          <div
            role="tablist"
            aria-label="Room categories"
            className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {(['All', ...ROOM_CATEGORIES] as const).map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedCategory(category)}
                  className={`min-h-[42px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0A2240] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0A2240]/35'
                  }`}
                >
                  {category === 'All' ? 'All Rooms' : category}
                </button>
              );
            })}
          </div>

          {/* Availability, Guest Fit & Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0A2240] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#0A2240]"
              />
              <span className="whitespace-nowrap">Available only</span>
            </label>

            <label className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0A2240] cursor-pointer">
              <input
                type="checkbox"
                checked={filterByGuestCount}
                onChange={(e) => setFilterByGuestCount(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#0A2240]"
              />
              <span className="whitespace-nowrap">
                Fits {searchCriteria.guests}{' '}
                {searchCriteria.guests === 1 ? 'guest' : 'guests'}
              </span>
            </label>

            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5">
              <SlidersHorizontal className="h-4 w-4 text-slate-500 shrink-0" />
              <label htmlFor="room-sort" className="sr-only">
                Sort rooms
              </label>
              <select
                id="room-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-8 bg-transparent text-xs sm:text-sm font-medium text-[#0A2240] focus:outline-none cursor-pointer"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="capacity">Highest Guest Capacity</option>
              </select>
            </div>
          </div>
        </div>

        {/* Result summary line */}
        <p className="mt-5 text-xs sm:text-sm text-slate-500 tabular-nums">
          {availabilityLoading ? (
            'Checking live room availability…'
          ) : (
            <>
              {availableCount} of {rooms.length} rooms available for{' '}
              <span className="font-medium text-[#0A2240]">
                {searchCriteria.checkIn} to {searchCriteria.checkOut}
              </span>{' '}
              ({nights} {nights === 1 ? 'night' : 'nights'}) · Showing {displayedRooms.length}
            </>
          )}
        </p>

        {/* Room Grid or Empty State */}
        {displayedRooms.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedRooms.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                nights={nights}
                stayPricing={getStayPricing(room)}
                occupiedDates={occupiedDatesByRoom[room.id] ?? []}
                availabilityLoading={availabilityLoading}
                onBook={handleBookRoom}
                onInspect={setInspectedRoom}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <h2 className="font-display text-xl font-semibold text-[#0A2240]">
              No rooms match your current dates and filters
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Try selecting different dates, clearing filters to view all rooms, or reach our
              reservation desk for custom group arrangements.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setFilterByGuestCount(false);
                  setOnlyAvailable(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#0A2240] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#11325B] cursor-pointer"
              >
                Show All Rooms
              </button>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
              >
                Contact Group Desk
              </button>
            </div>
          </div>
        )}
      </div>

      <RoomDetailModal
        room={inspectedRoom}
        nights={nights}
        stayPricing={inspectedRoom ? getStayPricing(inspectedRoom) : undefined}
        occupiedDates={inspectedRoom ? occupiedDatesByRoom[inspectedRoom.id] ?? [] : []}
        onClose={() => setInspectedRoom(null)}
        onBook={handleBookRoom}
      />
    </div>
  );
}
