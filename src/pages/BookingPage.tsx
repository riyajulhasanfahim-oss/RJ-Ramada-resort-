import React, { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  Phone,
  Users,
  Calendar,
  ShieldCheck,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import { formatBDT, buildWhatsAppLink } from '../config/resortConfig';
import { ResortImage } from '../components/ResortImage';

interface GuestDetails {
  fullName: string;
  phone: string;
  email: string;
  roomsCount: number;
  specialRequests: string;
  acceptedPolicy: boolean;
}

export function BookingPage() {
  const {
    settings,
    rooms,
    selectedRoomId,
    setSelectedRoomId,
    searchCriteria,
    setSearchCriteria,
    getNightsCount,
    navigateTo,
  } = useResort();

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  const nights = getNightsCount();

  const [guest, setGuest] = useState<GuestDetails>({
    fullName: '',
    phone: '',
    email: '',
    roomsCount: 1,
    specialRequests: '',
    acceptedPolicy: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [confirmationRef, setConfirmationRef] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];
  const subtotal = selectedRoom.pricePerNight * nights * guest.roomsCount;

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
    if (!guest.fullName.trim() || !guest.phone.trim()) {
      setError('Please provide your full name and mobile phone number to request a booking.');
      return;
    }
    if (guest.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guest.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!guest.acceptedPolicy) {
      setError('Please acknowledge the Booking Policy before submitting.');
      return;
    }

    setError(null);
    const ref = `RJR-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmationRef(ref);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappBookingMessage = `Hello ${settings.brandName}, I would like to confirm my booking request${
    confirmationRef ? ` (Ref: ${confirmationRef})` : ''
  }.\nRoom: ${selectedRoom.name} (${guest.roomsCount} room${guest.roomsCount > 1 ? 's' : ''})\nCheck-in: ${
    searchCriteria.checkIn
  }\nCheck-out: ${searchCriteria.checkOut} (${nights} night${nights > 1 ? 's' : ''})\nGuests: ${
    searchCriteria.guests
  }\nEstimated Total: ${formatBDT(subtotal)}\nName: ${guest.fullName || 'Guest'}\nPhone: ${
    guest.phone || ''
  }`;

  if (confirmationRef) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0A2240] text-[#F5B922]">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-wider text-[#B47D07]">
              Reservation Request Received
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#0A2240]">
              Thank You, {guest.fullName}
            </h1>
            <p className="mt-2 max-w-lg text-sm text-slate-600">
              Reference <span className="font-semibold text-[#0A2240] tabular-nums">{confirmationRef}</span>{' '}
              is ready. Our reservation desk will verify availability and reach out on{' '}
              <span className="font-semibold text-[#0A2240] tabular-nums">{guest.phone}</span>.
            </p>
          </div>

          <div className="mt-8 rounded-2xl bg-[#F3F7FB] p-5 sm:p-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Selected Room</span>
              <span className="font-semibold text-[#0A2240] text-right">
                {selectedRoom.name} × {guest.roomsCount}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Stay Dates</span>
              <span className="font-semibold text-[#0A2240] tabular-nums text-right">
                {searchCriteria.checkIn} to {searchCriteria.checkOut} ({nights}{' '}
                {nights === 1 ? 'night' : 'nights'})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Guests</span>
              <span className="font-semibold text-[#0A2240] tabular-nums">
                {searchCriteria.guests} {searchCriteria.guests === 1 ? 'Guest' : 'Guests'}
              </span>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-3">
              <span className="font-semibold text-[#0A2240]">Estimated Total</span>
              <span className="text-lg font-bold text-[#0A2240] tabular-nums">
                {formatBDT(subtotal)}
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href={buildWhatsAppLink(whatsappBookingMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Confirm Instantly via WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => setConfirmationRef(null)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
            >
              Modify or Book Another Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Page Header */}
      <section className="bg-[#0A2240] py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            Direct Reservation Request
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Reserve Your Stay
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-slate-300">
            Select your room category and dates below. No online prepayment is charged on this
            form—our Cox&apos;s Bazar desk confirms directly with you.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Booking Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 lg:col-span-7"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {error}
              </div>
            )}

            {/* Step 1: Room Selection */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-[#0A2240]">
                1. Choose Room Category
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {rooms.map((room) => {
                  const isSelected = room.id === selectedRoom.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelectedRoomId(room.id)}
                      className={`flex min-h-[64px] items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#0A2240] bg-[#F3F7FB] ring-1 ring-[#0A2240]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0A2240] truncate">
                          {room.name}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Up to {room.maxGuests} guests · {room.bedType}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-[#0A2240] tabular-nums">
                          {formatBDT(room.pricePerNight)}
                        </p>
                        <p className="text-[11px] text-slate-500">/ night</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Stay Dates & Party */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-[#0A2240]">
                2. Stay Dates &amp; Guests
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="booking-checkin"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Check-in Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <input
                      id="booking-checkin"
                      type="date"
                      min={today}
                      value={searchCriteria.checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm font-medium text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-checkout"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Check-out Date
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <input
                      id="booking-checkout"
                      type="date"
                      min={searchCriteria.checkIn || today}
                      value={searchCriteria.checkOut}
                      onChange={(e) =>
                        setSearchCriteria((prev) => ({ ...prev, checkOut: e.target.value }))
                      }
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm font-medium text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-guests"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Total Guests
                  </label>
                  <div className="relative">
                    <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <select
                      id="booking-guests"
                      value={searchCriteria.guests}
                      onChange={(e) =>
                        setSearchCriteria((prev) => ({
                          ...prev,
                          guests: Number(e.target.value),
                        }))
                      }
                      className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-4 text-sm font-medium text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none cursor-pointer"
                    >
                      {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-rooms-count"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Number of Rooms
                  </label>
                  <select
                    id="booking-rooms-count"
                    value={guest.roomsCount}
                    onChange={(e) =>
                      setGuest((prev) => ({ ...prev, roomsCount: Number(e.target.value) }))
                    }
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm font-medium text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {[1, 2, 3, 4].map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? 'Room' : 'Rooms'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Step 3: Guest Details */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#0A2240]">
                3. Guest Information
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-name"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Full Name *
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    required
                    placeholder="Primary guest full name"
                    value={guest.fullName}
                    onChange={(e) => setGuest({ ...guest, fullName: e.target.value })}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="guest-phone"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="guest-phone"
                    type="tel"
                    required
                    placeholder="01XXX-XXXXXX"
                    value={guest.phone}
                    onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="guest-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                >
                  Email Address (Optional)
                </label>
                <input
                  id="guest-email"
                  type="email"
                  placeholder="For written reservation details"
                  value={guest.email}
                  onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="guest-requests"
                  className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                >
                  Special Requests (Optional)
                </label>
                <textarea
                  id="guest-requests"
                  rows={3}
                  placeholder="Arrival time estimate, extra pillow, high floor preference, etc."
                  value={guest.specialRequests}
                  onChange={(e) => setGuest({ ...guest, specialRequests: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] p-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-3 pt-1 text-xs sm:text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guest.acceptedPolicy}
                  onChange={(e) => setGuest({ ...guest, acceptedPolicy: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0A2240] shrink-0"
                />
                <span>
                  I have reviewed the{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('policy')}
                    className="font-semibold text-[#0A2240] underline decoration-[#F5B922] underline-offset-2 cursor-pointer"
                  >
                    Booking Policy
                  </button>{' '}
                  (Check-in {settings.checkInTime}, Check-out {settings.checkOutTime}, valid NID or
                  Passport required at check-in).
                </span>
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5B922] px-6 py-3 text-sm sm:text-base font-semibold text-[#0A2240] shadow-xs transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.99] cursor-pointer"
              >
                <CalendarCheck className="h-5 w-5 shrink-0" />
                <span>Submit Booking Request · {formatBDT(subtotal)}</span>
              </button>
            </div>
          </form>

          {/* Sticky Stay Summary Sidebar */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200/85 bg-white">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#0A2240]/5">
                <ResortImage
                  src={selectedRoom.image}
                  alt={selectedRoom.imageAlt}
                  fallbackTitle={selectedRoom.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#B47D07]">
                    {selectedRoom.category} · {selectedRoom.viewType}
                  </p>
                  <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#0A2240]">
                    {selectedRoom.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    Up to {selectedRoom.maxGuests} Guests · {selectedRoom.bedType} ·{' '}
                    {selectedRoom.sizeSqFt} sq ft
                  </p>
                </div>

                <div className="space-y-2.5 border-y border-slate-100 py-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      {formatBDT(selectedRoom.pricePerNight)} × {nights}{' '}
                      {nights === 1 ? 'night' : 'nights'}
                    </span>
                    <span className="font-medium text-[#0A2240] tabular-nums">
                      {formatBDT(selectedRoom.pricePerNight * nights)}
                    </span>
                  </div>
                  {guest.roomsCount > 1 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Rooms selected</span>
                      <span className="font-medium text-[#0A2240] tabular-nums">
                        × {guest.roomsCount}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="font-semibold text-[#0A2240]">Estimated Total</span>
                    <span className="text-xl font-bold text-[#0A2240] tabular-nums">
                      {formatBDT(subtotal)}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-[#1B4578] shrink-0" />
                  <span>
                    Direct resort rate in Bangladeshi Taka ({settings.currencyCode}). Room rates are
                    transparent and confirmed with our desk prior to payment.
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Phone / WhatsApp Help */}
            <div className="rounded-2xl bg-[#0A2240] p-5 text-white space-y-3">
              <p className="font-display text-lg font-semibold">Prefer Instant Phone Booking?</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Our reservation team is happy to confirm your room directly by call or WhatsApp.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={settings.phoneHref}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
                >
                  <Phone className="h-4 w-4 text-[#F5B922]" />
                  <span className="tabular-nums">{settings.phoneDisplay}</span>
                </a>
                <a
                  href={buildWhatsAppLink(whatsappBookingMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366]/20 px-4 py-2 text-xs font-semibold text-[#86EFAC] ring-1 ring-inset ring-[#25D366]/35 hover:bg-[#25D366]/30 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Desk</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
