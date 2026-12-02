import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  MessageCircle,
  Phone,
  Users,
  Calendar,
  ShieldCheck,
  Building2,
  Copy,
  Check,
  Loader2,
  LogIn,
  LogOut,
  ClipboardList,
  AlertCircle,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import {
  formatBDT,
  buildWhatsAppLink,
  PAY_AT_HOTEL_METHOD,
  PAY_AT_HOTEL_BN_NOTE,
} from '../config/resortConfig';
import { ResortImage } from '../components/ResortImage';
import {
  BookingConflictError,
  BookingValidationError,
  createBookingAtomic,
  getTodayDateString,
  type BookingRecord,
} from '../services/bookingService';

interface GuestFormState {
  fullName: string;
  phone: string;
  email: string;
  specialRequests: string;
  acceptedPolicy: boolean;
}

export function BookingPage() {
  const {
    settings,
    rooms,
    seasonalRules,
    selectedRoomId,
    setSelectedRoomId,
    searchCriteria,
    setSearchCriteria,
    getNightsCount,
    getStayPricing,
    occupiedDatesByRoom,
    availabilityLoading,
    currentUser,
    authReady,
    signInWithGoogle,
    signOutUser,
    navigateTo,
  } = useResort();

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  const nights = getNightsCount();
  const occupiedForSelected = occupiedDatesByRoom[selectedRoom.id] ?? [];
  const isSelectedRoomReserved = occupiedForSelected.length > 0;
  const stayPricing = getStayPricing(selectedRoom);
  const totalAmount = stayPricing.finalTotal;

  const availableRooms = rooms.filter((r) => (occupiedDatesByRoom[r.id] ?? []).length === 0);
  const [showUnavailableRooms, setShowUnavailableRooms] = useState(false);

  const [guest, setGuest] = useState<GuestFormState>({
    fullName: '',
    phone: '',
    email: '',
    specialRequests: '',
    acceptedPolicy: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Auto-populate name & email from signed-in Google user if blank
  useEffect(() => {
    if (!currentUser) return;
    setGuest((prev) => ({
      ...prev,
      fullName: prev.fullName || currentUser.displayName || '',
      email: prev.email || currentUser.email || '',
    }));
  }, [currentUser]);

  // Clamp guests to selected room max capacity if needed
  useEffect(() => {
    if (searchCriteria.guests > selectedRoom.maxGuests) {
      setSearchCriteria((prev) => ({ ...prev, guests: selectedRoom.maxGuests }));
    }
  }, [selectedRoom.maxGuests, searchCriteria.guests, setSearchCriteria]);

  const today = getTodayDateString();

  const handleCheckInChange = (value: string) => {
    setSearchCriteria((prev) => {
      const nextOut =
        prev.checkOut <= value
          ? (() => {
              const d = new Date(`${value}T00:00:00Z`);
              d.setUTCDate(d.getUTCDate() + 1);
              return d.toISOString().slice(0, 10);
            })()
          : prev.checkOut;
      return { ...prev, checkIn: value, checkOut: nextOut };
    });
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      if (!msg.includes('popup-closed-by-user')) {
        setError('Could not sign in with Google. Please allow popups and try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentUser) {
      setError('Please sign in with Google first to secure your room reservation.');
      return;
    }

    if (isSelectedRoomReserved) {
      setError(
        `${selectedRoom.name} is already reserved on ${occupiedForSelected.join(
          ', '
        )}. Please pick different dates or another available room.`
      );
      return;
    }

    if (!guest.acceptedPolicy) {
      setError('Please acknowledge the Booking Policy before confirming.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBookingAtomic({
        room: selectedRoom,
        customerName: guest.fullName,
        customerPhone: guest.phone,
        customerEmail: guest.email,
        guests: searchCriteria.guests,
        checkIn: searchCriteria.checkIn,
        checkOut: searchCriteria.checkOut,
        specialRequests: guest.specialRequests,
        seasonalRules,
      });

      setConfirmedBooking(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof BookingConflictError || err instanceof BookingValidationError) {
        setError(err.message);
      } else {
        setError(
          'Unable to complete your reservation right now. Please verify your dates and try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyBookingId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const whatsappBookingMessage = confirmedBooking
    ? `Hello ${settings.brandName}, I have placed a Pay at Hotel booking.\nBooking ID: ${confirmedBooking.bookingId}\nRoom: ${confirmedBooking.roomName}\nCheck-in: ${confirmedBooking.checkIn}\nCheck-out: ${confirmedBooking.checkOut} (${confirmedBooking.nights} nights)\nGuests: ${confirmedBooking.guests}\nTotal Amount: ${formatBDT(confirmedBooking.totalAmount)}\nPayment Method: ${PAY_AT_HOTEL_METHOD}\nBooking Status: Pending\nName: ${confirmedBooking.customerName}\nPhone: ${confirmedBooking.customerPhone}`
    : `Hello ${settings.brandName}, I would like assistance booking ${selectedRoom.name} from ${searchCriteria.checkIn} to ${searchCriteria.checkOut} for ${searchCriteria.guests} guest(s).`;

  const visibleRoomsForPicker =
    showUnavailableRooms || availabilityLoading
      ? rooms
      : availableRooms.length > 0
      ? availableRooms
      : rooms;

  // =========================================================================
  // Booking Confirmation View (Pay at Hotel)
  // =========================================================================
  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 shadow-xs space-y-6">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0A2240] text-[#F5B922]">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <p className="mt-4 text-xs font-semibold tracking-wider text-[#B47D07]">
              Booking Request Received · Status: Pending
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#0A2240]">
              Thank You, {confirmedBooking.customerName}
            </h1>
            <p className="mt-2 max-w-lg text-sm text-slate-600 leading-relaxed">
              Your dates are reserved pending confirmation by our Cox&apos;s Bazar resort desk. Save
              your unique Booking ID below to track status in My Bookings.
            </p>

            {/* Unique Booking ID Highlight */}
            <div className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-[#0A2240]/15 bg-[#F3F7FB] px-5 py-3">
              <div className="text-left">
                <p className="text-[11px] font-medium text-slate-500">Unique Booking ID</p>
                <p className="text-lg sm:text-xl font-bold tracking-wide text-[#0A2240] tabular-nums">
                  {confirmedBooking.bookingId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyBookingId(confirmedBooking.bookingId)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Pay at Hotel Highlight Box */}
          <div className="rounded-2xl border border-[#E5A916]/50 bg-[#FEF5D7]/55 p-4 sm:p-5 flex items-start gap-3">
            <Building2 className="mt-0.5 h-5 w-5 text-[#9A6A04] shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#0A2240]">
                Payment Method: {PAY_AT_HOTEL_METHOD}
              </p>
              <p className="text-sm font-medium text-[#0A2240]">{PAY_AT_HOTEL_BN_NOTE}</p>
              <p className="text-xs text-slate-700 leading-relaxed">
                No online payment is required. Once our reception approves your request, your status
                will update to <strong>Confirmed</strong>, and you can pay directly upon arrival at
                the hotel desk.
              </p>
            </div>
          </div>

          {/* Complete Booking Details */}
          <div className="rounded-2xl bg-[#FAFBFD] border border-slate-200/80 p-5 sm:p-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Room</span>
              <span className="font-semibold text-[#0A2240] text-right">
                {confirmedBooking.roomName} ({confirmedBooking.roomCategory})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Check-in / Check-out</span>
              <span className="font-semibold text-[#0A2240] tabular-nums text-right">
                {confirmedBooking.checkIn} to {confirmedBooking.checkOut} ({confirmedBooking.nights}{' '}
                {confirmedBooking.nights === 1 ? 'night' : 'nights'})
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Nightly Rate</span>
              <span className="font-semibold text-[#0A2240] tabular-nums text-right">
                {formatBDT(confirmedBooking.pricePerNight)} × {confirmedBooking.nights}{' '}
                {confirmedBooking.nights === 1 ? 'night' : 'nights'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Guests &amp; Phone</span>
              <span className="font-semibold text-[#0A2240] tabular-nums text-right">
                {confirmedBooking.guests} {confirmedBooking.guests === 1 ? 'Guest' : 'Guests'} ·{' '}
                {confirmedBooking.customerPhone}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Booking Status</span>
              <span className="font-semibold text-amber-800">Pending (Awaiting Admin Approval)</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Payment Method</span>
              <span className="font-semibold text-[#0A2240]">{PAY_AT_HOTEL_METHOD}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Payment Status</span>
              <span className="font-semibold text-amber-900">Unpaid (Pay at Hotel Desk)</span>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-3">
              <span className="font-semibold text-[#0A2240]">Total Payable at Hotel</span>
              <span className="text-xl font-bold text-[#0A2240] tabular-nums">
                {formatBDT(confirmedBooking.totalAmount)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
            <a
              href={buildWhatsAppLink(whatsappBookingMessage, settings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>WhatsApp Booking Support</span>
            </a>
            <button
              type="button"
              onClick={() => navigateTo('my-bookings')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F5B922] px-6 py-3 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] cursor-pointer"
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span>Go to My Bookings</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
            >
              Book Another Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // Main Booking Flow (Pay at Hotel Only)
  // =========================================================================
  return (
    <div className="pb-16">
      {/* Page Header with Quick Switch to My Bookings */}
      <section className="bg-[#0A2240] py-8 sm:py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
                Pay at Hotel Reservations
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-5xl font-semibold tracking-tight text-white">
                Book Your Stay
              </h1>
              <p className="mt-2 max-w-2xl text-xs sm:text-base text-slate-300">
                {PAY_AT_HOTEL_BN_NOTE} Check real-time room availability and reserve with zero
                online prepayment.
              </p>
            </div>

            <div className="inline-flex self-start rounded-xl bg-white/10 p-1">
              <button
                type="button"
                className="min-h-[40px] rounded-lg bg-[#F5B922] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#0A2240] whitespace-nowrap cursor-pointer"
              >
                New Booking
              </button>
              <button
                type="button"
                onClick={() => navigateTo('my-bookings')}
                className="min-h-[40px] rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
              >
                My Bookings
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Booking Form Column */}
          <form onSubmit={handleSubmitBooking} noValidate className="space-y-6 lg:col-span-7">
            {/* Firebase Auth Bar */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-4 sm:p-5">
              {!authReady ? (
                <div className="flex items-center gap-2.5 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#0A2240]" />
                  <span>Checking account status…</span>
                </div>
              ) : currentUser ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">Signed in as</p>
                    <p className="text-sm font-semibold text-[#0A2240] truncate">
                      {currentUser.displayName || currentUser.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('my-bookings')}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                    >
                      <ClipboardList className="h-3.5 w-3.5" />
                      <span>My Bookings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0A2240]">
                      Sign in with Google to reserve your room
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Protects your booking record and lets you track or cancel stays in My
                      Bookings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={signingIn}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0A2240] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#11325B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {signingIn ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4 text-[#F5B922]" />
                    )}
                    <span>Sign in with Google</span>
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Step 1: Stay Dates & Guest Count */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0A2240]">
                  1. Check-in, Check-out &amp; Guests
                </h2>
                <span className="text-xs font-semibold text-[#B47D07] tabular-nums">
                  {nights} {nights === 1 ? 'night' : 'nights'}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="booking-checkin"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Check-in Date *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <input
                      id="booking-checkin"
                      type="date"
                      min={today}
                      required
                      value={searchCriteria.checkIn}
                      onChange={(e) => handleCheckInChange(e.target.value)}
                      className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm font-medium text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-checkout"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Check-out Date *
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <input
                      id="booking-checkout"
                      type="date"
                      min={searchCriteria.checkIn || today}
                      required
                      value={searchCriteria.checkOut}
                      onChange={(e) =>
                        setSearchCriteria((prev) => ({ ...prev, checkOut: e.target.value }))
                      }
                      className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm font-medium text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="booking-guests"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Number of Guests *
                  </label>
                  <div className="relative">
                    <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1B4578]" />
                    <select
                      id="booking-guests"
                      value={Math.min(searchCriteria.guests, selectedRoom.maxGuests)}
                      onChange={(e) =>
                        setSearchCriteria((prev) => ({
                          ...prev,
                          guests: Number(e.target.value),
                        }))
                      }
                      className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] pl-10 pr-4 text-sm font-medium text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none cursor-pointer"
                    >
                      {Array.from({ length: selectedRoom.maxGuests }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Select Available Room */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0A2240]">
                    2. Select Available Room
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {availabilityLoading
                      ? 'Checking live availability…'
                      : `${availableRooms.length} of ${rooms.length} room categories available for selected dates`}
                  </p>
                </div>
                {!availabilityLoading && availableRooms.length < rooms.length && (
                  <button
                    type="button"
                    onClick={() => setShowUnavailableRooms((v) => !v)}
                    className="text-xs font-semibold text-[#1B4578] hover:text-[#0A2240] underline underline-offset-2 cursor-pointer"
                  >
                    {showUnavailableRooms ? 'Show available only' : 'Show booked rooms too'}
                  </button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {visibleRoomsForPicker.map((room) => {
                  const isSelected = room.id === selectedRoom.id;
                  const roomOccupied = occupiedDatesByRoom[room.id] ?? [];
                  const roomReserved = roomOccupied.length > 0;
                  const roomPricing = getStayPricing(room);
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setSelectedRoomId(room.id);
                        setError(null);
                      }}
                      className={`flex min-h-[76px] items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? roomReserved
                            ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-500'
                            : 'border-[#0A2240] bg-[#F3F7FB] ring-1 ring-[#0A2240]'
                          : roomReserved
                          ? 'border-slate-200 bg-slate-50/70 opacity-75'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[#0A2240]/10">
                          <ResortImage
                            src={room.image}
                            alt={room.imageAlt}
                            fallbackTitle={room.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0A2240] truncate">
                            {room.name}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            Up to {room.maxGuests} guests · {room.bedType}
                          </p>
                          {!availabilityLoading && (
                            <p
                              className={`mt-0.5 text-[11px] font-semibold ${
                                roomReserved ? 'text-amber-700' : 'text-emerald-700'
                              }`}
                            >
                              {roomReserved
                                ? `Reserved (${roomOccupied[0]})`
                                : 'Available for dates'}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-[#0A2240] tabular-nums">
                          {formatBDT(roomPricing.effectiveNightlyRate)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {roomPricing.hasSeasonalAdjustment ? '/ night*' : '/ night'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {isSelectedRoomReserved && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-medium text-amber-900 tabular-nums">
                  {selectedRoom.name} is already reserved on {occupiedForSelected.join(', ')}.
                  Select another available room above or adjust your check-in/check-out dates.
                </div>
              )}
            </div>

            {/* Step 3: Customer Information */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0A2240]">
                3. Guest Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="guest-name"
                    className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                  >
                    Customer Full Name *
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    required
                    maxLength={100}
                    placeholder="Primary guest full name"
                    value={guest.fullName}
                    onChange={(e) => setGuest({ ...guest, fullName: e.target.value })}
                    className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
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
                    maxLength={20}
                    placeholder="01XXX-XXXXXX"
                    value={guest.phone}
                    onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                    className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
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
                  maxLength={160}
                  placeholder="Optional for booking reference"
                  value={guest.email}
                  onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                  className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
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
                  rows={2}
                  maxLength={500}
                  placeholder="Estimated arrival time or special stay notes"
                  value={guest.specialRequests}
                  onChange={(e) => setGuest({ ...guest, specialRequests: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] p-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Step 4: Pay at Hotel (Only Payment Method) */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0A2240]">
                    4. Payment Method
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">
                    No online payment is required to place a booking request.
                  </p>
                </div>
              </div>

              {/* Single Locked Pay at Hotel Card */}
              <div className="rounded-2xl border-2 border-[#0A2240] bg-[#F3F7FB] p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A2240] text-[#F5B922]">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm sm:text-base font-bold text-[#0A2240]">
                        {PAY_AT_HOTEL_METHOD}
                      </p>
                      <p className="text-[11px] font-medium text-emerald-700">
                        Selected · Only Payment Method
                      </p>
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-[#0A2240] shrink-0" />
                </div>

                <div className="rounded-xl border border-[#E5A916]/45 bg-[#FEF5D7]/70 px-3.5 py-2.5">
                  <p className="text-xs sm:text-sm font-semibold text-[#0A2240]">
                    {PAY_AT_HOTEL_BN_NOTE}
                  </p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Your booking starts with <strong>Pending</strong> status until approved by our
                  Cox&apos;s Bazar resort desk. Payment is collected directly at the hotel front
                  desk upon arrival and marked Paid by our team.
                </p>
              </div>

              <label className="flex items-start gap-3 pt-1 text-xs sm:text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guest.acceptedPolicy}
                  onChange={(e) => setGuest({ ...guest, acceptedPolicy: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#0A2240] shrink-0"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => navigateTo('policy')}
                    className="font-semibold text-[#0A2240] underline decoration-[#F5B922] underline-offset-2 cursor-pointer"
                  >
                    Booking Policy
                  </button>{' '}
                  and understand my reservation remains <strong>Pending</strong> until confirmed by
                  the hotel desk.
                </span>
              </label>

              {/* Clear Pre-Confirmation Total Banner */}
              <div className="rounded-xl bg-[#F3F7FB] border border-slate-200/80 px-4 py-3.5 flex items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-slate-600">
                  <p className="font-semibold text-[#0A2240]">
                    Pay at Hotel ({nights} {nights === 1 ? 'night' : 'nights'})
                  </p>
                  <p className="tabular-nums">
                    {formatBDT(stayPricing.effectiveNightlyRate)} × {nights}{' '}
                    {nights === 1 ? 'night' : 'nights'}
                    {stayPricing.hasSeasonalAdjustment && stayPricing.appliedSeasonName
                      ? ` · ${stayPricing.appliedSeasonName}`
                      : ''}
                  </p>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-[#0A2240] tabular-nums">
                  {formatBDT(totalAmount)}
                </p>
              </div>

              {isSelectedRoomReserved ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-slate-200 px-6 py-3 text-sm sm:text-base font-semibold text-slate-500 cursor-not-allowed"
                >
                  <CalendarX2 className="h-5 w-5 shrink-0" />
                  <span>Room Unavailable for Selected Dates</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || !currentUser}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#F5B922] px-6 py-3 text-sm sm:text-base font-semibold text-[#0A2240] shadow-xs transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                      <span>Confirming Availability &amp; Saving…</span>
                    </>
                  ) : (
                    <>
                      <CalendarCheck className="h-5 w-5 shrink-0" />
                      <span>Reserve Now (Pay at Hotel) · {formatBDT(totalAmount)}</span>
                    </>
                  )}
                </button>
              )}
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

                {/* Facilities */}
                <div className="flex flex-wrap gap-1.5">
                  {selectedRoom.facilities.slice(0, 5).map((item) => (
                    <span
                      key={item}
                      className="rounded-lg bg-[#F3F7FB] border border-slate-200/70 px-2.5 py-1 text-[11px] font-medium text-[#0A2240]"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                <div className="space-y-2.5 border-y border-slate-100 py-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Stay Dates</span>
                    <span className="font-medium text-[#0A2240] tabular-nums">
                      {searchCriteria.checkIn} → {searchCriteria.checkOut}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      {formatBDT(stayPricing.effectiveNightlyRate)} × {nights}{' '}
                      {nights === 1 ? 'night' : 'nights'}
                    </span>
                    <span className="font-medium text-[#0A2240] tabular-nums">
                      {formatBDT(totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Payment Method</span>
                    <span className="font-semibold text-[#0A2240]">{PAY_AT_HOTEL_METHOD}</span>
                  </div>
                  {stayPricing.hasSeasonalAdjustment && stayPricing.appliedSeasonName && (
                    <div className="flex justify-between text-xs text-[#9A6A04]">
                      <span>Seasonal Rate Applied</span>
                      <span className="font-semibold">{stayPricing.appliedSeasonName}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="font-semibold text-[#0A2240]">Total Due at Hotel</span>
                    <span className="text-xl font-bold text-[#0A2240] tabular-nums">
                      {formatBDT(totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-[#1B4578] shrink-0" />
                  <span>
                    Atomic date reservation prevents double-booking. No advance online payment
                    needed — settle directly at the hotel desk.
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Phone / WhatsApp Help */}
            <div className="rounded-2xl bg-[#0A2240] p-5 text-white space-y-3">
              <p className="font-display text-lg font-semibold">Need Booking Assistance?</p>
              <p className="text-xs leading-relaxed text-slate-300">
                Reach our Cox&apos;s Bazar reservation desk anytime by phone or WhatsApp for room
                questions, family group stays, or arrival guidance.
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
                  href={buildWhatsAppLink(whatsappBookingMessage, settings.whatsappNumber)}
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
