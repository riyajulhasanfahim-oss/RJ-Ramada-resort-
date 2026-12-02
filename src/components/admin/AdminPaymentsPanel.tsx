import { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  Wallet,
  AlertCircle,
  Loader2,
  Save,
  Building2,
} from 'lucide-react';
import { formatBDT, PAY_AT_HOTEL_METHOD } from '../../config/resortConfig';
import {
  getTodayDateString,
  type BookingRecord,
  type PaymentStatus,
} from '../../services/bookingService';
import { adminUpdateBookingTransaction } from '../../services/adminService';

interface AdminPaymentsPanelProps {
  bookings: BookingRecord[];
  onRefresh: () => Promise<void>;
}

const PAYMENT_FILTERS: Array<{ value: 'all' | PaymentStatus; label: string }> = [
  { value: 'all', label: 'All Stays' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'paid', label: 'Paid at Hotel' },
];

interface PaymentEditDraft {
  status: PaymentStatus;
  amountReceived: string;
  paymentDate: string;
  note: string;
}

export function AdminPaymentsPanel({ bookings, onRefresh }: AdminPaymentsPanelProps) {
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PaymentEditDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelled'),
    [bookings]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter !== 'all' && b.paymentStatus !== filter) return false;
      if (q) {
        const hay = `${b.bookingId} ${b.customerName} ${b.customerPhone} ${b.roomName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, filter, query]);

  const totals = useMemo(() => {
    const receivable = activeBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const collected = activeBookings.reduce((sum, b) => sum + (b.amountReceived || 0), 0);
    const unpaidAmount = activeBookings.reduce((sum, b) => sum + (b.remainingBalance || 0), 0);
    const paidCount = activeBookings.filter((b) => b.paymentStatus === 'paid').length;
    return { receivable, collected, unpaidAmount, paidCount };
  }, [activeBookings]);

  const openEditor = (booking: BookingRecord) => {
    setEditingId(booking.bookingId);
    setDraft({
      status: booking.paymentStatus,
      amountReceived: String(booking.amountReceived || 0),
      paymentDate: booking.paymentDate || getTodayDateString(),
      note: booking.paymentNote || '',
    });
    setError(null);
    setNotice(null);
  };

  const handleSaveLedger = async (
    booking: BookingRecord,
    nextStatus: PaymentStatus,
    amountReceivedNum: number,
    paymentDateStr: string,
    noteStr: string
  ) => {
    setBusyId(booking.bookingId);
    setError(null);
    setNotice(null);
    try {
      const clampedReceived = Math.min(
        booking.totalAmount,
        Math.max(0, Math.round(Number.isFinite(amountReceivedNum) ? amountReceivedNum : 0))
      );

      let effectiveStatus: PaymentStatus = nextStatus;
      if (effectiveStatus === 'paid' && clampedReceived === 0) {
        effectiveStatus = 'unpaid';
      } else if (clampedReceived >= booking.totalAmount && booking.totalAmount > 0) {
        effectiveStatus = 'paid';
      } else if (clampedReceived > 0 && clampedReceived < booking.totalAmount) {
        effectiveStatus = 'partially_paid';
      } else {
        effectiveStatus = 'unpaid';
      }

      await adminUpdateBookingTransaction(booking, {
        status: booking.status,
        paymentStatus: effectiveStatus,
        amountReceived: clampedReceived,
        paymentDate: effectiveStatus === 'unpaid' ? '' : paymentDateStr || getTodayDateString(),
        paymentNote:
          noteStr ||
          (effectiveStatus === 'paid'
            ? 'Full payment collected at hotel reception.'
            : effectiveStatus === 'partially_paid'
            ? `Partial payment of ${formatBDT(clampedReceived)} collected at hotel reception.`
            : 'Marked unpaid (Pay at Hotel).'),
      });
      setEditingId(null);
      setDraft(null);
      await onRefresh();
      setNotice(
        `Updated Pay at Hotel ledger for ${booking.bookingId}: Received ${formatBDT(clampedReceived)}, Remaining ${formatBDT(Math.max(0, booking.totalAmount - clampedReceived))}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update payment record.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Pay at Hotel Policy Reminder */}
      <div className="rounded-xl border border-[#E5A916]/45 bg-[#FEF5D7]/55 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-[#0A2240]">
        <Building2 className="h-4 w-4 text-[#9A6A04] shrink-0" />
        <span>
          <strong>{PAY_AT_HOTEL_METHOD} Ledger:</strong> Bookings are never auto-marked Paid. Record
          partial or full cash/desk payments here when guests arrive at the hotel.
        </span>
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Active Bookings</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-[#0A2240] tabular-nums">
            {formatBDT(totals.receivable)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Collected at Hotel</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums">
            {formatBDT(totals.collected)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Outstanding Unpaid</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-amber-800 tabular-nums">
            {formatBDT(totals.unpaidAmount)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Fully Paid Stays</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-[#0A2240] tabular-nums">
            {totals.paidCount}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {PAYMENT_FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === item.value
                  ? 'bg-[#0A2240] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-[#F3F7FB]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Booking ID, phone, guest…"
            className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Payment Ledger Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No bookings found for this payment filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((booking) => {
            const busy = busyId === booking.bookingId;
            const isEditing = editingId === booking.bookingId && draft !== null;
            const draftReceivedNum = draft ? Math.max(0, Number(draft.amountReceived) || 0) : 0;
            const draftRemaining = Math.max(0, booking.totalAmount - draftReceivedNum);

            return (
              <article
                key={booking.bookingId}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0A2240] tabular-nums">
                        {booking.bookingId}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-sm font-semibold text-[#0A2240]">
                        {booking.customerName}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        ({booking.customerPhone})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {booking.roomName} · {booking.checkIn} → {booking.checkOut} · Booking:{' '}
                      <strong className="capitalize text-[#0A2240]">{booking.status}</strong> ·{' '}
                      {PAY_AT_HOTEL_METHOD}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                      booking.paymentStatus === 'paid'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : booking.paymentStatus === 'partially_paid'
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {booking.paymentStatus === 'paid' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {booking.paymentStatus === 'paid'
                        ? 'Paid at Hotel'
                        : booking.paymentStatus === 'partially_paid'
                        ? 'Partially Paid'
                        : 'Unpaid'}
                    </span>
                  </span>
                </div>

                {/* Pay at Hotel Breakdown Grid */}
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-[#FAFBFD] p-3.5 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-slate-500">Total Amount</p>
                    <p className="mt-0.5 text-sm font-bold text-[#0A2240] tabular-nums">
                      {formatBDT(booking.totalAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Amount Received</p>
                    <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                      {formatBDT(booking.amountReceived)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Remaining Balance</p>
                    <p className="mt-0.5 text-sm font-bold text-amber-800 tabular-nums">
                      {formatBDT(booking.remainingBalance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Payment Date</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#0A2240] tabular-nums">
                      {booking.paymentDate || 'Not recorded'}
                    </p>
                  </div>
                </div>

                {booking.paymentNote && !isEditing && (
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold text-[#0A2240]">Receipt Note:</span>{' '}
                    {booking.paymentNote}
                  </p>
                )}

                {/* Quick Actions */}
                {booking.status !== 'cancelled' && !isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {booking.paymentStatus !== 'paid' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleSaveLedger(
                            booking,
                            'paid',
                            booking.totalAmount,
                            getTodayDateString(),
                            booking.paymentNote || 'Full payment collected at hotel desk.'
                          )
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span>Mark Full Paid Today ({formatBDT(booking.totalAmount)})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEditor(booking)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
                    >
                      <Wallet className="h-3.5 w-3.5 text-[#9A6A04]" />
                      <span>Record / Edit Payment</span>
                    </button>
                  </div>
                )}

                {/* Inline Payment Recorder Form */}
                {isEditing && draft && (
                  <div className="rounded-xl border border-[#0A2240]/20 bg-[#F3F7FB] p-4 space-y-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                          Payment Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) => {
                            const next = e.target.value as PaymentStatus;
                            setDraft({
                              ...draft,
                              status: next,
                              amountReceived:
                                next === 'paid'
                                  ? String(booking.totalAmount)
                                  : next === 'unpaid'
                                  ? '0'
                                  : draft.amountReceived === '0'
                                  ? String(Math.round(booking.totalAmount / 2))
                                  : draft.amountReceived,
                            });
                          }}
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#0A2240]"
                        >
                          <option value="unpaid">Unpaid</option>
                          <option value="partially_paid">Partially Paid</option>
                          <option value="paid">Paid</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                          Amount Received (৳)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={booking.totalAmount}
                          value={draft.amountReceived}
                          onChange={(e) => {
                            const val = e.target.value;
                            const num = Number(val) || 0;
                            const inferredStatus: PaymentStatus =
                              num >= booking.totalAmount
                                ? 'paid'
                                : num > 0
                                ? 'partially_paid'
                                : 'unpaid';
                            setDraft({
                              ...draft,
                              amountReceived: val,
                              status: inferredStatus,
                            });
                          }}
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A2240] tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                          Payment Date
                        </label>
                        <input
                          type="date"
                          value={draft.paymentDate}
                          onChange={(e) => setDraft({ ...draft, paymentDate: e.target.value })}
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0A2240] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                      <div className="sm:col-span-8">
                        <label className="mb-1 block text-xs font-semibold text-[#0A2240]">
                          Desk Receipt / Payment Note
                        </label>
                        <input
                          type="text"
                          maxLength={300}
                          value={draft.note}
                          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                          placeholder="e.g., Cash received at front desk by Receptionist"
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#0A2240]"
                        />
                      </div>
                      <div className="sm:col-span-4 rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs">
                        <span className="text-slate-500">Auto Remaining: </span>
                        <strong className="text-amber-800 tabular-nums">
                          {formatBDT(draftRemaining)}
                        </strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleSaveLedger(
                            booking,
                            draft.status,
                            Number(draft.amountReceived),
                            draft.paymentDate,
                            draft.note
                          )
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0A2240] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#11325B] disabled:opacity-50 cursor-pointer"
                      >
                        {busy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5 text-[#F5B922]" />
                        )}
                        <span>Save Payment Update</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDraft(null);
                        }}
                        className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
