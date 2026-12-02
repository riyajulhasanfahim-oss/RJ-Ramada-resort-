import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Clock,
  Users,
  Wallet,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import {
  formatBDT,
  PAY_AT_HOTEL_BN_NOTE,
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
  const {
    settings,
    rooms,
    navigateTo,
    getNightsCount,
    getStayPricing,
    occupiedDatesByRoom,
    availabilityLoading,
  } = useResort();

  const [selectedCategory, setSelectedCategory] = useState<'All' | RoomCategory>('All');
  const [inspectedRoom, setInspectedRoom] = useState<RoomConfig | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  const heroSlides = [
    {
      id: 'night-tower',
      image: RESORT_MEDIA.heroHotelNight,
      alt: "RJ Ramada Resort illuminated beachfront hotel tower reflecting on Cox's Bazar shore at night",
      badge: "Cox's Bazar Seafront · Evening View",
      title: settings.tagline,
      subtitle:
        'হোটেলে পৌঁছে পেমেন্ট করুন — Pay at Hotel সুবিধা সহ কক্সবাজার সমুদ্রতীরে আধুনিক রুম ও সি-ভিউ স্যুট।',
      imageClass: 'object-cover object-center',
    },
    {
      id: 'pool-resort',
      image: settings.heroBannerImage || RESORT_MEDIA.heroResortPool,
      alt: "RJ Ramada Resort infinity swimming pool overlooking the golden sandy Cox's Bazar beach at sunset",
      badge: settings.location,
      title: settings.tagline,
      subtitle:
        settings.heroSubtitle ||
        `Unwind at ${settings.brandName} with sunlit coastal suites, an infinity pool facing the sea, and calm five-star hospitality in Cox's Bazar.`,
      imageClass: 'object-cover object-[14%_62%] scale-[1.08] origin-bottom-left',
    },
  ];

  useEffect(() => {
    if (sliderPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [sliderPaused, heroSlides.length]);

  const currentSlide = heroSlides[activeSlide] ?? heroSlides[0];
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
      {/* 1. Compact Mobile-First Resort Hero Slider */}
      <section
        aria-label="Featured resort views"
        onMouseEnter={() => setSliderPaused(true)}
        onMouseLeave={() => setSliderPaused(false)}
        className="relative overflow-hidden bg-[#06162B]"
      >
        <div className="relative min-h-[248px] sm:min-h-[380px] lg:min-h-[470px] w-full">
          {heroSlides.map((slide, idx) => (
            <div
              key={slide.id}
              aria-hidden={idx !== activeSlide}
              className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
                idx === activeSlide ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
              }`}
            >
              <ResortImage
                src={slide.image}
                alt={slide.alt}
                fallbackTitle={settings.brandName}
                loading={idx === 0 ? 'eager' : 'lazy'}
                className={`h-full w-full ${slide.imageClass}`}
              />
              {/* Measured scrim for crisp contrast on both night tower and pool daylight slides */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#06162B]/86 via-[#0A2240]/56 to-[#06162B]/25"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#06162B]/82 via-transparent to-[#06162B]/25"
              />
            </div>
          ))}

          {/* Slide Prev / Next Arrows */}
          <button
            type="button"
            aria-label="Previous hero photo"
            onClick={() =>
              setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
            }
            className="absolute left-2.5 sm:left-4 top-1/2 z-20 flex h-9 w-9 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#06162B]/55 text-white border border-white/20 backdrop-blur-xs transition-colors hover:bg-[#06162B]/80 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            aria-label="Next hero photo"
            onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
            className="absolute right-2.5 sm:right-4 top-1/2 z-20 flex h-9 w-9 sm:h-10 sm:w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#06162B]/55 text-white border border-white/20 backdrop-blur-xs transition-colors hover:bg-[#06162B]/80 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* Compact Hero Copy */}
          <div className="relative z-10 mx-auto flex min-h-[248px] sm:min-h-[380px] lg:min-h-[470px] max-w-7xl flex-col justify-center px-11 sm:px-14 pb-12 pt-7 sm:pb-16 sm:pt-10 lg:px-16">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-wide text-[#F5B922]">
                <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{currentSlide.badge}</span>
              </p>

              <h1 className="mt-1.5 sm:mt-2 font-display text-[1.6rem] sm:text-4xl lg:text-5xl font-semibold leading-[1.1] tracking-tight text-white">
                {currentSlide.title}
              </h1>

              <p className="mt-2 sm:mt-3 max-w-lg text-xs sm:text-sm lg:text-base leading-relaxed text-slate-100/92 line-clamp-2 sm:line-clamp-none">
                {currentSlide.subtitle}
              </p>

              <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('booking')}
                  className="inline-flex min-h-[40px] sm:min-h-[46px] items-center gap-1.5 rounded-xl bg-[#F5B922] px-4 sm:px-6 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] shadow-md transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span>Book Now · Pay at Hotel</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('quick-room-rates')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex min-h-[40px] sm:min-h-[46px] items-center rounded-xl border border-white/35 bg-white/10 px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap cursor-pointer"
                >
                  Room Prices
                </button>
              </div>
            </div>
          </div>

          {/* Slide Dots */}
          <div className="absolute bottom-8 sm:bottom-11 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {heroSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`View slide ${idx + 1}`}
                aria-pressed={idx === activeSlide}
                onClick={() => setActiveSlide(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeSlide ? 'w-6 bg-[#F5B922]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Elevated Compact Room Search Bar */}
      <section
        aria-label="Room availability search"
        className="relative z-20 mx-auto -mt-6 sm:-mt-9 max-w-7xl px-3 sm:px-6 lg:px-8"
      >
        <RoomSearchBar onSearch={() => navigateTo('rooms')} />
      </section>

      {/* 3. Mobile-First At-a-Glance Room Rates Strip (এক নজরে রুম ভাড়া) */}
      <section
        id="quick-room-rates"
        aria-labelledby="quick-rates-heading"
        className="mx-auto max-w-7xl px-3 pt-5 sm:px-6 sm:pt-7 lg:px-8"
      >
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2
                id="quick-rates-heading"
                className="font-display text-base sm:text-xl font-semibold text-[#0A2240]"
              >
                Room Prices at a Glance · এক নজরে রুম ভাড়া
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                {PAY_AT_HOTEL_BN_NOTE}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('rooms')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A2240] hover:text-[#B47D07] whitespace-nowrap cursor-pointer"
            >
              <span>All Rooms</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {rooms.map((room) => {
              const pricing = getStayPricing(room);
              const occupied = occupiedDatesByRoom[room.id] ?? [];
              const reserved = !availabilityLoading && occupied.length > 0;
              return (
                <div
                  key={room.id}
                  className="flex sm:flex-col items-center sm:items-stretch justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-2 sm:p-2.5 transition-colors hover:border-[#0A2240]/35"
                >
                  <div className="flex sm:flex-col items-center sm:items-stretch gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setInspectedRoom(room)}
                      className="h-14 w-16 sm:h-24 sm:w-full shrink-0 overflow-hidden rounded-lg bg-[#0A2240]/10 cursor-pointer"
                    >
                      <ResortImage
                        src={room.image}
                        alt={room.imageAlt}
                        fallbackTitle={room.name}
                        className="h-full w-full object-cover"
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-semibold text-[#0A2240] truncate">
                        {room.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                        <Users className="h-3 w-3 shrink-0 text-[#1B4578]" />
                        <span>Up to {room.maxGuests}</span>
                        <span>·</span>
                        <span className={reserved ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                          {availabilityLoading ? '…' : reserved ? 'Booked' : 'Available'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-row sm:items-center sm:justify-between flex-col items-end gap-1.5 shrink-0 sm:pt-1 sm:border-t sm:border-slate-200/70">
                    <div className="text-right sm:text-left">
                      <p className="text-sm sm:text-base font-bold text-[#0A2240] tabular-nums leading-tight">
                        {formatBDT(pricing.effectiveNightlyRate)}
                        <span className="text-[10px] font-medium text-slate-500"> / রাত</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={reserved}
                      onClick={() => handleBookRoom(room)}
                      className={`min-h-[32px] rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        reserved
                          ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                          : 'bg-[#F5B922] text-[#0A2240] hover:bg-[#E5A916] cursor-pointer'
                      }`}
                    >
                      {reserved ? 'Reserved' : 'Book'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Full Our Rooms & Suites Section */}
      <section
        aria-labelledby="our-rooms-heading"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Accommodations
            </p>
            <h2
              id="our-rooms-heading"
              className="mt-1 font-display text-2xl sm:text-4xl font-semibold tracking-tight text-[#0A2240]"
            >
              Our Rooms &amp; Suites
            </h2>
            <p className="mt-2 text-xs sm:text-base leading-relaxed text-slate-600">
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

        {/* Category Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter rooms by category"
          className="mt-5 flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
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
                className={`min-h-[38px] sm:min-h-[42px] rounded-xl px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240] ${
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
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRooms.map((room) => (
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
      </section>

      {/* 5. Why Choose RJ Ramada */}
      <WhyChooseSection />

      {/* 6. Resort Photo Gallery */}
      <PhotoGallerySection />

      {/* 7. Guest Reviews */}
      <GuestReviewsSection />

      {/* 8. Booking Policy & Pay at Hotel Summary Band */}
      <section
        aria-labelledby="policy-preview-heading"
        className="bg-white py-12 sm:py-16 border-t border-slate-200/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
                Pay at Hotel · Hassle-Free Stays
              </p>
              <h2
                id="policy-preview-heading"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2240]"
              >
                Booking Policy At A Glance
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600 max-w-2xl">
                {PAY_AT_HOTEL_BN_NOTE} Reserve your dates online with zero advance payment required
                and settle your bill directly at our Cox&apos;s Bazar front desk.
              </p>

              <div className="grid grid-cols-1 gap-4 pt-3 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Wallet className="mt-0.5 h-4 w-4 text-[#C88D0A] shrink-0" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-[#0A2240]">Pay at Hotel</p>
                    <p className="text-slate-500">Zero online prepayment</p>
                  </div>
                </div>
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
        stayPricing={inspectedRoom ? getStayPricing(inspectedRoom) : undefined}
        occupiedDates={inspectedRoom ? occupiedDatesByRoom[inspectedRoom.id] ?? [] : []}
        onClose={() => setInspectedRoom(null)}
        onBook={handleBookRoom}
      />
    </div>
  );
}
