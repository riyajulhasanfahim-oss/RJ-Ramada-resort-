import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  MessageCircle,
  Phone,
  Loader2,
  LogIn,
  LogOut,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Building2,
  Ban,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import {
  buildWhatsAppLink,
  formatBDT,
  PAY_AT_HOTEL_BN_NOTE,
  PAY_AT_HOTEL_METHOD,
} from '../config/resortConfig';
import {
  BookingValidationError,
  canCustomerCancelByPolicy,
  cancelBookingByCustomerAtomic,
  fetchMyBookings,
  lookupBookingByIdAndPhone,
  type BookingLookupRecord,
  type BookingRecord,
  type BookingStatus,
  type PaymentStatus,
} from '../services/bookingService';

function getBookingStatusPresentation(status: BookingStatus) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'text-emerald-800 bg-emerald-50 border-emerald-200',
        icon: CheckCircle2,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'text-red-800 bg-red-50 border-red-200',
        icon: XCircle,
      };
    case 'pending':
    default:
      return {
        label: 'Pending Approval',
        className: 'text-amber-900 bg-amber-50 border-amber-200',
        icon: Clock,
      };
  }
}

function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid at Hotel';
    case 'partially_paid':
      return 'Partially Paid at Hotel';
    case 'unpaid':
    default:
      return 'Unpaid — Pay at Hotel';
  }
}

export function MyBookingsPage() {
  const {
    settings,
    currentUser,
    authReady,
    isAdminUser,
    signInWithGoogle,
    signOutUser,
    navigateTo,
  } = useResort();

  // Public Booking ID + Phone Lookup state
  const [lookupId, setLookupId] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<BookingLookupRecord | null>(null);
  const [lookupSearched, setLookupSearched] = useState(false);

  // Signed-in customer bookings state
  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [loadingMyBookings, setLoadingMyBookings] = useState(false);
  const [myBookingsError, setMyBookingsError] = useState<string | null>(null);

  // Inline cancellation confirmation state
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelFeedback, setCancelFeedback] = useState<{
    bookingId: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadCustomerBookings = useCallback(async () => {
    if (!currentUser) {
      setMyBookings([]);
      return;
    }
    setLoadingMyBookings(true);
    setMyBookingsError(null);
    try {
      const list = await fetchMyBookings(currentUser.uid);
      setMyBookings(list);
    } catch {
      setMyBookingsError('Unable to load your bookings right now. Please try refreshing.');
    } finally {
      setLoadingMyBookings(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (authReady && currentUser) {
      void loadCustomerBookings();
    } else if (authReady) {
      setMyBookings([]);
    }
  }, [authReady, currentUser, loadCustomerBookings]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);
    setLookupSearched(false);
    setLookupLoading(true);

    try {
      const record = await lookupBookingByIdAndPhone(lookupId, lookupPhone);
      setLookupResult(record);
      setLookupSearched(true);
    } catch (err) {
      if (err instanceof BookingValidationError) {
        setLookupError(err.message);
      } else {
        setLookupError('Unable to verify booking right now. Please try again.');
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleConfirmCustomerCancel = async (booking: BookingRecord) => {
    setCancellingId(booking.bookingId);
    setCancelFeedback(null);
    try {
      await cancelBookingByCustomerAtomic(booking);
      setConfirmCancelId(null);
      setCancelFeedback({
        bookingId: booking.bookingId,
        type: 'success',
        message: 'Your booking has been cancelled and the reserved dates have been released.',
      });
      await loadCustomerBookings();
    } catch (err) {
      setCancelFeedback({
        bookingId: booking.bookingId,
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to cancel this booking right now. Please contact our desk.',
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="bg-[#0A2240] py-8 sm:py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
                Reservation Tracker
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-5xl font-semibold tracking-tight text-white">
                My Bookings
              </h1>
              <p className="mt-2 max-w-2xl text-xs sm:text-base text-slate-300">
                Check live confirmation &amp; Pay at Hotel status using your Booking ID and mobile
                number, or sign in to view and manage your reservations.
              </p>
            </div>

            <div className="inline-flex self-start rounded-xl bg-white/10 p-1">
              <button
                type="button"
                onClick={() => navigateTo('booking')}
                className="min-h-[40px] rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-white/90 hover:text-white whitespace-nowrap cursor-pointer"
              >
                New Booking
              </button>
              <button
                type="button"
                className="min-h-[40px] rounded-lg bg-[#F5B922] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#0A2240] whitespace-nowrap cursor-pointer"
              >
                My Bookings
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10 lg:px-8 space-y-9">
        {/* 1. Booking Status Lookup by Booking ID + Phone Number */}
        <section
          aria-labelledby="lookup-heading"
          className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-7 shadow-xs"
        >
          <div className="max-w-2xl">
            <h2
              id="lookup-heading"
              className="font-display text-xl sm:text-2xl font-semibold text-[#0A2240]"
            >
              Check Status by Booking ID &amp; Mobile Number
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Enter your unique Booking ID (e.g., <span className="font-semibold">RJR-8K4P2X9A</span>
              ) along with the mobile number used during booking.
            </p>
          </div>

          <form
            onSubmit={handleLookupSubmit}
            noValidate
            className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="lookup-booking-id"
                className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
              >
                Booking ID *
              </label>
              <input
                id="lookup-booking-id"
                type="text"
                required
                placeholder="RJR-XXXXXXXX"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value.toUpperCase())}
                className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm font-semibold tracking-wide text-[#0A2240] uppercase focus:border-[#0A2240] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="lookup-phone"
                className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
              >
                Mobile Number *
              </label>
              <input
                id="lookup-phone"
                type="tel"
                required
                placeholder="01XXX-XXXXXX"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                className="h-11 sm:h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={lookupLoading}
                className="flex h-11 sm:h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0A2240] px-5 text-sm font-semibold text-white hover:bg-[#11325B] disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {lookupLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4 text-[#F5B922]" />
                )}
                <span>Check Status</span>
              </button>
            </div>
          </form>

          {lookupError && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}

          {lookupSearched && !lookupResult && !lookupError && (
            <div className="mt-5 rounded-xl border border-slate-200 bg-[#FAFBFD] p-5 text-sm text-slate-600">
              No booking matched Booking ID{' '}
              <strong className="text-[#0A2240]">{lookupId.trim().toUpperCase()}</strong> with that
              mobile number. Double-check both fields or reach us on WhatsApp ({settings.phoneDisplay}
              ).
            </div>
          )}

          {lookupResult && (
            <div className="mt-6 rounded-2xl border border-[#0A2240]/15 bg-[#F3F7FB] p-5 sm:p-6">
              {(() => {
                const statusInfo = getBookingStatusPresentation(lookupResult.status);
                const StatusIcon = statusInfo.icon;
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Booking ID · Guest: {lookupResult.guestFirstName}
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-[#0A2240] tabular-nums">
                          {lookupResult.bookingId}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${statusInfo.className}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <p className="text-xs text-slate-500">Room</p>
                        <p className="font-semibold text-[#0A2240]">{lookupResult.roomName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Stay Dates</p>
                        <p className="font-semibold text-[#0A2240] tabular-nums">
                          {lookupResult.checkIn} → {lookupResult.checkOut} ({lookupResult.nights}N)
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Total / Due at Hotel</p>
                        <p className="font-bold text-[#0A2240] tabular-nums">
                          {formatBDT(lookupResult.totalAmount)}
                        </p>
                        {lookupResult.status !== 'cancelled' && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            Paid: {formatBDT(lookupResult.amountReceived)} · Due:{' '}
                            <strong>{formatBDT(lookupResult.remainingBalance)}</strong>
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Payment ({PAY_AT_HOTEL_METHOD})</p>
                        <p className="font-semibold text-[#0A2240]">
                          {getPaymentStatusLabel(lookupResult.paymentStatus)}
                        </p>
                        {lookupResult.paymentDate && (
                          <p className="text-xs text-slate-500 tabular-nums">
                            Paid on: {lookupResult.paymentDate}
                          </p>
                        )}
                      </div>
                    </div>

                    {lookupResult.status !== 'cancelled' &&
                      lookupResult.paymentStatus !== 'paid' && (
                        <div className="rounded-xl border border-[#E5A916]/45 bg-[#FEF5D7]/70 px-3.5 py-2.5 text-xs font-medium text-[#0A2240] flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-[#9A6A04] shrink-0" />
                          <span>{PAY_AT_HOTEL_BN_NOTE}</span>
                        </div>
                      )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <p className="text-xs text-slate-600">
                        Need to modify dates or cancel? Sign in below or contact our WhatsApp desk.
                      </p>
                      <a
                        href={buildWhatsAppLink(
                          `Hello ${settings.brandName}, I am checking on Booking ID ${lookupResult.bookingId} (${lookupResult.roomName}, ${lookupResult.checkIn} to ${lookupResult.checkOut}).`,
                          settings.whatsappNumber
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>WhatsApp Support</span>
                      </a>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </section>

        {/* 2. Signed-in Customer Reservations */}
        <section aria-labelledby="account-bookings-heading" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="account-bookings-heading"
                className="font-display text-xl sm:text-2xl font-semibold text-[#0A2240]"
              >
                Your Account Reservations
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                View your confirmed/pending bookings, Pay at Hotel balances, or cancel according to
                our Booking Policy.
              </p>
            </div>

            {currentUser && (
              <div className="flex flex-wrap items-center gap-2">
                {isAdminUser && (
                  <button
                    type="button"
                    onClick={() => navigateTo('admin')}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 py-2 text-xs font-semibold text-[#F5B922] hover:bg-[#11325B] cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Open Admin Dashboard</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadCustomerBookings()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>

          {!authReady ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading account…
            </div>
          ) : !currentUser ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Sign in with the Google account you used to book to view all your reservations and
                manage cancellations online.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0A2240] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#11325B] cursor-pointer"
              >
                <LogIn className="h-4 w-4 text-[#F5B922]" />
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : loadingMyBookings ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading your bookings…
            </div>
          ) : myBookingsError ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
              {myBookingsError}
            </div>
          ) : myBookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#0A2240]">
                No Reservations Yet
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Ready for Cox&apos;s Bazar? Check live dates and reserve your preferred room with
                Pay at Hotel convenience.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('rooms')}
                className="inline-flex min-h-[46px] items-center rounded-xl bg-[#F5B922] px-6 py-2.5 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] cursor-pointer"
              >
                Explore Available Rooms
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {myBookings.map((booking) => {
                const statusInfo = getBookingStatusPresentation(booking.status);
                const StatusIcon = statusInfo.icon;
                const cancelPolicy = canCustomerCancelByPolicy(booking);
                const isConfirmingCancel = confirmCancelId === booking.bookingId;
                const isCancelling = cancellingId === booking.bookingId;
                const feedbackForThis =
                  cancelFeedback?.bookingId === booking.bookingId ? cancelFeedback : null;

                return (
                  <article
                    key={booking.bookingId}
                    className="rounded-2xl border border-slate-200/85 bg-white p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                          Booking ID:{' '}
                          <strong className="text-[#0A2240]">{booking.bookingId}</strong>
                        </p>
                        <h3 className="mt-0.5 font-display text-xl font-semibold text-[#0A2240]">
                          {booking.roomName}
                        </h3>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {booking.checkIn} to {booking.checkOut} · {booking.nights}{' '}
                          {booking.nights === 1 ? 'night' : 'nights'} · {booking.guests}{' '}
                          {booking.guests === 1 ? 'guest' : 'guests'}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${statusInfo.className}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">Total Amount</p>
                        <p className="text-lg font-bold text-[#0A2240] tabular-nums">
                          {formatBDT(booking.totalAmount)}
                        </p>
                        {booking.status !== 'cancelled' && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            Paid: {formatBDT(booking.amountReceived)} · Due:{' '}
                            <strong className="text-[#0A2240]">
                              {formatBDT(booking.remainingBalance)}
                            </strong>
                          </p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Payment Method &amp; Status</p>
                        <p className="font-semibold text-[#0A2240]">{PAY_AT_HOTEL_METHOD}</p>
                        <p className="text-xs font-medium text-slate-600">
                          {getPaymentStatusLabel(booking.paymentStatus)}
                          {booking.paymentDate ? ` (${booking.paymentDate})` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Guest Contact</p>
                        <p className="font-medium text-[#0A2240] tabular-nums">
                          {booking.customerPhone}
                        </p>
                        {booking.customerEmail && (
                          <p className="text-xs text-slate-500 truncate">{booking.customerEmail}</p>
                        )}
                      </div>
                    </div>

                    {booking.status !== 'cancelled' && booking.paymentStatus !== 'paid' && (
                      <div className="rounded-xl border border-[#E5A916]/45 bg-[#FEF5D7]/60 px-3.5 py-2.5 text-xs font-medium text-[#0A2240] flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#9A6A04] shrink-0" />
                        <span>{PAY_AT_HOTEL_BN_NOTE}</span>
                      </div>
                    )}

                    {booking.paymentNote && (
                      <p className="text-xs text-slate-600 bg-[#FAFBFD] rounded-lg px-3 py-2 border border-slate-100">
                        Desk Note: {booking.paymentNote}
                      </p>
                    )}

                    {feedbackForThis && (
                      <div
                        role="status"
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                          feedbackForThis.type === 'success'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                        }`}
                      >
                        {feedbackForThis.message}
                      </div>
                    )}

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <a
                        href={buildWhatsAppLink(
                          `Hello ${settings.brandName}, regarding my Pay at Hotel booking ${booking.bookingId} (${booking.roomName}, ${booking.checkIn} to ${booking.checkOut}, Total ${formatBDT(booking.totalAmount)}).`,
                          settings.whatsappNumber
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#16A34A] shrink-0" />
                        <span>WhatsApp Support</span>
                      </a>

                      {booking.status !== 'cancelled' && cancelPolicy.allowed && !isConfirmingCancel && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(booking.bookingId)}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs sm:text-sm font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
                        >
                          <Ban className="h-4 w-4 shrink-0" />
                          <span>Cancel Booking</span>
                        </button>
                      )}

                      {booking.status !== 'cancelled' && !cancelPolicy.allowed && (
                        <a
                          href={settings.phoneHref}
                          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#0A2240]" />
                          <span>Call Desk to Cancel ({settings.phoneDisplay})</span>
                        </a>
                      )}
                    </div>

                    {booking.status !== 'cancelled' && !cancelPolicy.allowed && (
                      <p className="text-[11px] text-slate-500">{cancelPolicy.reason}</p>
                    )}

                    {/* Inline Cancellation Confirmation Box */}
                    {isConfirmingCancel && (
                      <div className="rounded-xl border border-red-200 bg-red-50/75 p-4 space-y-3">
                        <div>
                          <p className="text-sm font-semibold text-red-900">
                            Cancel reservation {booking.bookingId}?
                          </p>
                          <p className="mt-0.5 text-xs text-red-800/90">
                            {cancelPolicy.reason} Cancelling releases your reserved room dates
                            immediately.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => void handleConfirmCustomerCancel(booking)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60 cursor-pointer"
                          >
                            {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            <span>Yes, Cancel Booking</span>
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmCancelId(null)}
                            className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Keep Reservation
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
