import { useState } from 'react';
import { ArrowRight, MapPin, ShieldCheck, Clock, FileText } from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import {
  RESORT_MEDIA,
  ROOM_CATEGORIES,
  type RoomCategory,
  type RoomConfig,
} from '../config/resortConfig';
import { ResortImage } from '../components/ResortImage';
import { RoomSearchBar } from '../components/RoomSearchBar';
import { RoomCard } from '../components/RoomCard';
import { RoomDetailModal } from '../components/RoomDetailModal';
import { WhyChooseSection } from '../components/WhyChooseSection';
import { PhotoGallerySection } from '../components/PhotoGallerySection';
import { GuestReviewsSection } from '../components/GuestReviewsSection';

export function HomePage() {
  const { settings, rooms, navigateTo, getNightsCount } = useResort();
  const [selectedCategory, setSelectedCategory] = useState<'All' | RoomCategory>('All');
  const [inspectedRoom, setInspectedRoom] = useState<RoomConfig | null>(null);

  const nights = getNightsCount();

  const filteredRooms =
    selectedCategory === 'All'
      ? rooms
      : rooms.filter((room) => room.category === selectedCategory);

  const handleBookRoom = (room: RoomConfig) => {
    navigateTo('booking', { roomId: room.id });
  };

  return (
    <div>
      {/* 1. Large Resort Hero Banner */}
      <section className="relative overflow-hidden bg-[#06162B]">
        <div className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] w-full">
          <div className="absolute inset-0 overflow-hidden">
            <ResortImage
              src={RESORT_MEDIA.heroResortPool}
              alt="RJ Ramada Resort infinity swimming pool overlooking the golden sandy Cox's Bazar beach at sunset"
              fallbackTitle={settings.brandName}
              loading="eager"
              className="h-full w-full object-cover object-[14%_62%] scale-[1.12] sm:scale-[1.16] origin-bottom-left"
            />
            {/* Measured multi-stop scrim for crisp WCAG AAA legibility */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#06162B]/88 via-[#0A2240]/62 to-[#06162B]/30"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#06162B]/80 via-transparent to-[#06162B]/25"
            />
          </div>

          <div className="relative mx-auto flex min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] max-w-7xl flex-col justify-center px-4 pb-20 pt-14 sm:px-6 sm:pb-24 lg:px-8">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium tracking-wide text-[#F5B922]">
                <MapPin className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>{settings.location}</span>
              </p>

              <h1 className="mt-3 font-display text-[2.25rem] sm:text-5xl lg:text-[3.75rem] font-semibold leading-[1.08] tracking-tight text-white">
                {settings.tagline}
              </h1>

              <p className="mt-4 max-w-xl text-sm sm:text-base lg:text-lg leading-relaxed text-slate-100/92">
                Unwind at {settings.brandName} with sunlit coastal suites, an infinity pool facing
                the sea, and calm five-star hospitality in Cox&apos;s Bazar.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigateTo('rooms')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#F5B922] px-6 py-3 text-sm font-semibold text-[#0A2240] shadow-md transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Explore Rooms &amp; Suites</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('resort-gallery')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex min-h-[48px] items-center rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors duration-150 hover:bg-white/20 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B922]"
                >
                  View Gallery
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Elevated Room Search Bar */}
      <section
        aria-label="Room availability search"
        className="relative z-20 mx-auto -mt-12 sm:-mt-16 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <RoomSearchBar onSearch={() => navigateTo('rooms')} />
      </section>

      {/* 3. Our Rooms & Suites Section */}
      <section
        aria-labelledby="our-rooms-heading"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Accommodations
            </p>
            <h2
              id="our-rooms-heading"
              className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A2240]"
            >
              Our Rooms &amp; Suites
            </h2>
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-600">
              Choose from five distinct room categories crafted for couples, solo travelers, and
              families visiting Cox&apos;s Bazar.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('rooms')}
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-[#0A2240] transition-colors hover:text-[#B47D07] lg:self-end whitespace-nowrap cursor-pointer"
          >
            <span>Compare All Rooms</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        </div>

        {/* Category Filter Bar (Mobile horizontal scroll, zero wrapping) */}
        <div
          role="tablist"
          aria-label="Filter rooms by category"
          className="mt-7 flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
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
                className={`min-h-[42px] rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240] ${
                  isActive
                    ? 'bg-[#0A2240] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0A2240]/35 hover:text-[#0A2240]'
                }`}
              >
                {category === 'All' ? 'All Categories' : category}
              </button>
            );
          })}
        </div>

        {/* Responsive Room Cards Grid */}
        <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              nights={nights}
              onBook={handleBookRoom}
              onInspect={setInspectedRoom}
            />
          ))}
        </div>
      </section>

      {/* 4. Why Choose RJ Ramada */}
      <WhyChooseSection />

      {/* 5. Resort Photo Gallery */}
      <PhotoGallerySection />

      {/* 6. Guest Reviews */}
      <GuestReviewsSection />

      {/* 7. Booking Policy & Direct Stay Summary Band */}
      <section
        aria-labelledby="policy-preview-heading"
        className="bg-white py-14 sm:py-16 border-t border-slate-200/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
                Clear &amp; Hassle-Free Stays
              </p>
              <h2
                id="policy-preview-heading"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2240]"
              >
                Booking Policy At A Glance
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 max-w-2xl">
                We keep check-in procedures, date changes, and cancellation terms straightforward so
                you can plan your Cox&apos;s Bazar trip with full peace of mind.
              </p>

              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-[#C88D0A] shrink-0" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-[#0A2240]">Check-in / Check-out</p>
                    <p className="text-slate-500">
                      {settings.checkInTime} / {settings.checkOutTime}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-[#C88D0A] shrink-0" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-[#0A2240]">Guest ID Required</p>
                    <p className="text-slate-500">Valid NID or Passport</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <FileText className="mt-0.5 h-4 w-4 text-[#C88D0A] shrink-0" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-[#0A2240]">Flexible Support</p>
                    <p className="text-slate-500">Direct desk rescheduling</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={() => navigateTo('policy')}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2240] transition-colors hover:border-[#0A2240] hover:bg-[#F3F7FB] whitespace-nowrap cursor-pointer"
              >
                Read Full Booking Policy
              </button>
              <button
                type="button"
                onClick={() => navigateTo('booking')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#F5B922] px-6 py-2.5 text-sm font-semibold text-[#0A2240] transition-colors hover:bg-[#E5A916] whitespace-nowrap cursor-pointer"
              >
                <span>Book Your Stay</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <RoomDetailModal
        room={inspectedRoom}
        nights={nights}
        onClose={() => setInspectedRoom(null)}
        onBook={handleBookRoom}
      />
    </div>
  );
}
