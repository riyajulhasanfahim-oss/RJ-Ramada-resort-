import { useMemo, useState } from 'react';
import {
  Search,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  MessageCircle,
  Phone,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  buildWhatsAppLink,
  formatBDT,
  PAY_AT_HOTEL_METHOD,
  type ResortSettings,
} from '../../config/resortConfig';
import {
  getTodayDateString,
  type BookingRecord,
  type BookingStatus,
  type PaymentStatus,
} from '../../services/bookingService';
import { adminUpdateBookingTransaction } from '../../services/adminService';

interface AdminBookingsPanelProps {
  bookings: BookingRecord[];
  settings: ResortSettings;
  onRefresh: () => Promise<void>;
}

function bookingStatusStyle(status: BookingStatus) {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        cls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
        icon: CheckCircle2,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        cls: 'text-red-800 bg-red-50 border-red-200',
        icon: XCircle,
      };
    case 'pending':
    default:
      return {
        label: 'Pending',
        cls: 'text-amber-900 bg-amber-50 border-amber-200',
        icon: Clock,
      };
  }
}

function paymentStatusLabel(status: PaymentStatus) {
  switch (status) {
    case 'paid':
      return { label: 'Paid at Hotel', cls: 'text-emerald-700' };
    case 'partially_paid':
      return { label: 'Partially Paid', cls: 'text-amber-700' };
    case 'unpaid':
    default:
      return { label: 'Unpaid (Pay at Hotel)', cls: 'text-slate-600' };
  }
}

function toPhoneHref(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('88')) return `tel:+${digits}`;
  if (digits.startsWith('0')) return `tel:+88${digits}`;
  return `tel:+${digits}`;
}

export function AdminBookingsPanel({
  bookings,
  settings,
  onRefresh,
}: AdminBookingsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (dateFilter) {
        const matchesDate =
          b.checkIn === dateFilter ||
          b.checkOut === dateFilter ||
          (dateFilter >= b.checkIn && dateFilter < b.checkOut);
        if (!matchesDate) return false;
      }
      if (q) {
        const hay = `${b.bookingId} ${b.customerPhone} ${b.customerName} ${b.roomName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, searchQuery, statusFilter, dateFilter]);

  const openModal = (booking: BookingRecord) => {
    setSelectedBooking(booking);
    setAdminNote(booking.paymentNote || '');
    setActionError(null);
    setActionSuccess(null);
  };

  const runUpdate = async (
    booking: BookingRecord,
    nextStatus: BookingStatus,
    nextPaymentStatus: PaymentStatus,
    noteText: string,
    overrideAmountReceived?: number
  ) => {
    setBusyId(booking.bookingId);
    setActionError(null);
    setActionSuccess(null);
    try {
      const amountReceived =
        typeof overrideAmountReceived === 'number'
          ? overrideAmountReceived
          : nextPaymentStatus === 'paid'
          ? booking.totalAmount
          : nextPaymentStatus === 'unpaid'
          ? 0
          : booking.amountReceived;

      const paymentDate =
        nextPaymentStatus === 'unpaid'
          ? ''
          : booking.paymentDate || getTodayDateString();

      await adminUpdateBookingTransaction(booking, {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        amountReceived,
        paymentDate,
        paymentNote: noteText,
      });
      await onRefresh();
      setSelectedBooking((prev) =>
        prev && prev.bookingId === booking.bookingId
          ? {
              ...prev,
              status: nextStatus,
              paymentStatus: nextPaymentStatus,
              amountReceived,
              remainingBalance: Math.max(0, prev.totalAmount - amountReceived),
              paymentDate,
              paymentNote: noteText,
            }
          : prev
      );
      setActionSuccess(
        nextStatus === 'cancelled'
          ? `Booking ${booking.bookingId} cancelled and room dates released.`
          : `Booking ${booking.bookingId} updated (${nextStatus} · ${nextPaymentStatus.replace('_', ' ')}).`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update booking status right now.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Booking ID, phone number, or guest name…"
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 relative">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter bookings by stay date"
              className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex flex-wrap items-center gap-1.5">
            {(['all', 'pending', 'confirmed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[42px] flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0A2240] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F3F7FB]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {(searchQuery || dateFilter || statusFilter !== 'all') && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {filteredBookings.length} of {bookings.length} bookings
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDateFilter('');
                setStatusFilter('all');
              }}
              className="font-semibold text-[#0A2240] underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {actionError && !selectedBooking && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && !selectedBooking && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {actionSuccess}
        </div>
      )}

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No bookings match your search or filter criteria.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#FAFBFD] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Booking ID &amp; Guest</th>
                  <th className="px-4 py-3.5">Room &amp; Dates</th>
                  <th className="px-4 py-3.5">Total / Due</th>
                  <th className="px-4 py-3.5">Pay at Hotel</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((booking) => {
                  const st = bookingStatusStyle(booking.status);
                  const StIcon = st.icon;
                  const pay = paymentStatusLabel(booking.paymentStatus);
                  const busy = busyId === booking.bookingId;

                  return (
                    <tr key={booking.bookingId} className="hover:bg-[#FAFBFD]">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-bold text-[#0A2240] tabular-nums">
                          {booking.bookingId}
                        </p>
                        <p className="text-xs font-medium text-slate-700">
                          {booking.customerName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {booking.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-[#0A2240]">{booking.roomName}</p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          {booking.checkIn} → {booking.checkOut} ({booking.nights}N ·{' '}
                          {booking.guests}G)
                        </p>
                        {booking.appliedSeasonName && (
                          <p className="text-[11px] font-medium text-[#9A6A04]">
                            Season: {booking.appliedSeasonName}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <p className="font-bold text-[#0A2240] tabular-nums">
                          {formatBDT(booking.totalAmount)}
                        </p>
                        {booking.status !== 'cancelled' && (
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            Due: {formatBDT(booking.remainingBalance)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className={`text-xs font-semibold ${pay.cls}`}>{pay.label}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Paid: {formatBDT(booking.amountReceived)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${st.cls}`}
                        >
                          <StIcon className="h-3.5 w-3.5" />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {booking.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runUpdate(
                                  booking,
                                  'confirmed',
                                  booking.paymentStatus,
                                  booking.paymentNote ||
                                    'Booking confirmed by resort desk. Pay at Hotel upon arrival.'
                                )
                              }
                              className="min-h-[36px] rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              {busy ? '…' : 'Confirm'}
                            </button>
                          )}
                          {booking.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runUpdate(
                                  booking,
                                  'cancelled',
                                  booking.paymentStatus,
                                  booking.paymentNote || 'Cancelled by admin; room dates released.'
                                )
                              }
                              className="min-h-[36px] rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                            >
                              {booking.status === 'pending' ? 'Reject' : 'Cancel'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openModal(booking)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Details</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3.5 lg:hidden">
            {filteredBookings.map((booking) => {
              const st = bookingStatusStyle(booking.status);
              const StIcon = st.icon;
              const pay = paymentStatusLabel(booking.paymentStatus);
              const busy = busyId === booking.bookingId;

              return (
                <article
                  key={booking.bookingId}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0A2240] tabular-nums">
                        {booking.bookingId}
                      </p>
                      <h3 className="text-base font-semibold text-[#0A2240]">
                        {booking.customerName}
                      </h3>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {booking.customerPhone}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${st.cls}`}
                    >
                      <StIcon className="h-3.5 w-3.5" />
                      <span>{st.label}</span>
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#FAFBFD] border border-slate-100 p-3 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Room</span>
                      <span className="font-semibold text-[#0A2240]">{booking.roomName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Stay</span>
                      <span className="font-medium text-[#0A2240] tabular-nums">
                        {booking.checkIn} → {booking.checkOut} ({booking.nights}N)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total / Due</span>
                      <span className="font-bold text-[#0A2240] tabular-nums">
                        {formatBDT(booking.totalAmount)} / Due {formatBDT(booking.remainingBalance)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment</span>
                      <span className={`font-semibold ${pay.cls}`}>{pay.label}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {booking.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void runUpdate(
                            booking,
                            'confirmed',
                            booking.paymentStatus,
                            booking.paymentNote ||
                              'Booking confirmed by resort desk. Pay at Hotel upon arrival.'
                          )
                        }
                        className="min-h-[42px] flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                      >
                        {busy ? 'Updating…' : 'Confirm Stay'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openModal(booking)}
                      className="min-h-[42px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                    >
                      Manage Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Detailed Booking Management Modal */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-booking-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#06162B]/65 p-0 sm:items-center sm:p-4"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-semibold text-[#9A6A04] tabular-nums">
                  {selectedBooking.bookingId}
                </p>
                <h3
                  id="admin-booking-modal-title"
                  className="font-display text-xl font-semibold text-[#0A2240]"
                >
                  {selectedBooking.customerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {actionError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-medium text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              {actionSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800">
                  {actionSuccess}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-2 text-xs sm:text-sm">
                  <p className="text-xs font-bold text-[#0A2240]">Guest &amp; Stay</p>
                  <p>
                    <span className="text-slate-500">Phone:</span>{' '}
                    <strong className="tabular-nums">{selectedBooking.customerPhone}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Email:</span>{' '}
                    <strong>{selectedBooking.customerEmail || 'Not provided'}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Room:</span>{' '}
                    <strong>
                      {selectedBooking.roomName} ({selectedBooking.roomCategory})
                    </strong>
                  </p>
                  <p className="tabular-nums">
                    <span className="text-slate-500">Dates:</span>{' '}
                    <strong>
                      {selectedBooking.checkIn} → {selectedBooking.checkOut} ({selectedBooking.nights}
                      N)
                    </strong>
                  </p>
                  <p className="tabular-nums">
                    <span className="text-slate-500">Guests:</span>{' '}
                    <strong>{selectedBooking.guests}</strong>
                  </p>
                  {selectedBooking.specialRequests && (
                    <p>
                      <span className="text-slate-500">Requests:</span>{' '}
                      {selectedBooking.specialRequests}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-2 text-xs sm:text-sm">
                  <p className="text-xs font-bold text-[#0A2240]">Pay at Hotel Ledger</p>
                  <p>
                    <span className="text-slate-500">Booking Status:</span>{' '}
                    <strong className="capitalize">{selectedBooking.status}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Payment Method:</span>{' '}
                    <strong>{PAY_AT_HOTEL_METHOD}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Payment Status:</span>{' '}
                    <strong className="capitalize">
                      {selectedBooking.paymentStatus.replace('_', ' ')}
                    </strong>
                  </p>
                  <p className="tabular-nums">
                    <span className="text-slate-500">Total Amount:</span>{' '}
                    <strong>{formatBDT(selectedBooking.totalAmount)}</strong>
                  </p>
                  <p className="tabular-nums">
                    <span className="text-slate-500">Amount Received:</span>{' '}
                    <strong className="text-emerald-700">
                      {formatBDT(selectedBooking.amountReceived)}
                    </strong>
                  </p>
                  <p className="tabular-nums">
                    <span className="text-slate-500">Remaining Balance:</span>{' '}
                    <strong className="text-amber-800">
                      {formatBDT(selectedBooking.remainingBalance)}
                    </strong>
                  </p>
                  {selectedBooking.paymentDate && (
                    <p className="tabular-nums">
                      <span className="text-slate-500">Payment Date:</span>{' '}
                      <strong>{selectedBooking.paymentDate}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Admin Note */}
              <div>
                <label
                  htmlFor="admin-booking-note"
                  className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                >
                  Front Desk Note (visible to guest in My Bookings)
                </label>
                <input
                  id="admin-booking-note"
                  type="text"
                  maxLength={300}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="e.g., Reservation confirmed. Pay at Hotel desk upon check-in."
                  className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={busyId === selectedBooking.bookingId}
                  onClick={() =>
                    void runUpdate(
                      selectedBooking,
                      'confirmed',
                      selectedBooking.paymentStatus,
                      adminNote ||
                        'Booking confirmed by resort desk. Please settle payment at hotel reception.'
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0A2240] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#11325B] disabled:opacity-50 cursor-pointer"
                >
                  {busyId === selectedBooking.bookingId && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Confirm Booking (Pay at Hotel)</span>
                </button>

                {selectedBooking.paymentStatus !== 'paid' && (
                  <button
                    type="button"
                    disabled={busyId === selectedBooking.bookingId}
                    onClick={() =>
                      void runUpdate(
                        selectedBooking,
                        'confirmed',
                        'paid',
                        adminNote || 'Full payment received at hotel front desk.',
                        selectedBooking.totalAmount
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                  >
                    <span>Mark Paid at Hotel &amp; Confirm</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyId === selectedBooking.bookingId}
                  onClick={() =>
                    void runUpdate(
                      selectedBooking,
                      'cancelled',
                      selectedBooking.paymentStatus,
                      adminNote || 'Booking cancelled and room dates released.'
                    )
                  }
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs sm:text-sm font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                >
                  <span>Cancel / Reject &amp; Release Dates</span>
                </button>

                {selectedBooking.customerPhone && (
                  <a
                    href={toPhoneHref(selectedBooking.customerPhone)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB]"
                  >
                    <Phone className="h-4 w-4 text-[#0A2240]" />
                    <span>Call Guest</span>
                  </a>
                )}

                <a
                  href={buildWhatsAppLink(
                    `Hello ${selectedBooking.customerName}, regarding your ${settings.brandName} Pay at Hotel booking ${selectedBooking.bookingId} (${selectedBooking.roomName}, ${selectedBooking.checkIn} to ${selectedBooking.checkOut}).`,
                    selectedBooking.customerPhone.replace(/\D/g, '').startsWith('0')
                      ? `88${selectedBooking.customerPhone.replace(/\D/g, '')}`
                      : selectedBooking.customerPhone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2240] hover:bg-[#F3F7FB]"
                >
                  <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                  <span>WhatsApp Guest</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
