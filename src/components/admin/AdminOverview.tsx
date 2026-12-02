import {
  BedDouble,
  CheckCircle2,
  Clock,
  XCircle,
  Banknote,
  DoorOpen,
  LogIn,
  LogOut,
  Wallet,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { formatBDT, PAY_AT_HOTEL_METHOD, type RoomConfig } from '../../config/resortConfig';
import type { BookingRecord } from '../../services/bookingService';

interface AdminOverviewProps {
  rooms: RoomConfig[];
  bookings: BookingRecord[];
  todayBookedRoomIds: Record<string, string>;
  todayDate: string;
  onNavigateTab: (tab: 'bookings' | 'payments' | 'rooms') => void;
}

export function AdminOverview({
  rooms,
  bookings,
  todayBookedRoomIds,
  todayDate,
  onNavigateTab,
}: AdminOverviewProps) {
  const totalRooms = rooms.length;
  const activeRooms = rooms.filter((r) => r.isActive !== false);
  const bookedTodayRooms = activeRooms.filter((r) => Boolean(todayBookedRoomIds[r.id]));
  const availableTodayCount = Math.max(0, activeRooms.length - bookedTodayRooms.length);

  const pendingBookings = bookings.filter((b) => b.status === 'pending');
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const cancelledBookings = bookings.filter((b) => b.status === 'cancelled');

  const todaysCheckIns = bookings.filter(
    (b) => b.status !== 'cancelled' && b.checkIn === todayDate
  );
  const todaysCheckOuts = bookings.filter(
    (b) => b.status !== 'cancelled' && b.checkOut === todayDate
  );

  const confirmedRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const collectedRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.amountReceived || 0), 0);
  const unpaidBookingAmount = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.remainingBalance || 0), 0);

  const statCards = [
    {
      label: 'Total Rooms',
      value: String(totalRooms),
      sub: `${activeRooms.length} active · ${totalRooms - activeRooms.length} disabled`,
      icon: BedDouble,
      accent: 'text-[#0A2240] bg-[#F3F7FB]',
    },
    {
      label: 'Available Rooms',
      value: String(availableTodayCount),
      sub: `${bookedTodayRooms.length} occupied tonight (${todayDate})`,
      icon: DoorOpen,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Confirmed Bookings',
      value: String(confirmedBookings.length),
      sub: 'Approved reservations',
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Pending Bookings',
      value: String(pendingBookings.length),
      sub: 'Awaiting desk approval',
      icon: Clock,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Cancelled Bookings',
      value: String(cancelledBookings.length),
      sub: 'Dates released',
      icon: XCircle,
      accent: 'text-red-700 bg-red-50',
    },
    {
      label: "Today's Check-ins",
      value: String(todaysCheckIns.length),
      sub: `Arriving on ${todayDate}`,
      icon: LogIn,
      accent: 'text-[#0A2240] bg-[#F3F7FB]',
    },
    {
      label: "Today's Check-outs",
      value: String(todaysCheckOuts.length),
      sub: `Departing on ${todayDate}`,
      icon: LogOut,
      accent: 'text-[#1B4578] bg-[#F3F7FB]',
    },
    {
      label: 'Total Booking Revenue',
      value: formatBDT(confirmedRevenue),
      sub: `Collected at hotel: ${formatBDT(collectedRevenue)}`,
      icon: Banknote,
      accent: 'text-[#0A2240] bg-[#FEF5D7]',
    },
    {
      label: 'Unpaid Booking Amount',
      value: formatBDT(unpaidBookingAmount),
      sub: `Pending ${PAY_AT_HOTEL_METHOD} balance`,
      icon: Wallet,
      accent: 'text-[#9A6A04] bg-[#FEF5D7]',
    },
  ];

  const actionQueue = bookings
    .filter(
      (b) =>
        b.status === 'pending' ||
        (b.status === 'confirmed' && b.remainingBalance > 0)
    )
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 9-Card KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wide text-slate-500">
                  {card.label}
                </p>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.accent} shrink-0`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
              </div>
              <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Operational Split: Pending Approvals & Pay at Hotel Balances + Tonight's Rooms */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Action Queue */}
        <section className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                Pending Approvals &amp; Pay at Hotel Desk Queue
              </h2>
              <p className="text-xs text-slate-500">
                Requests awaiting confirmation or front-desk payment collection
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('payments')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
              >
                <span>Pay at Hotel Ledger</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('bookings')}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer"
              >
                <span>All Bookings</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#F5B922]" />
              </button>
            </div>
          </div>

          {actionQueue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All caught up — no pending approvals or unpaid hotel stays right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {actionQueue.map((booking) => (
                <div
                  key={booking.bookingId}
                  className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FAFBFD]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#0A2240] tabular-nums">
                        {booking.bookingId}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-sm font-semibold text-[#0A2240] truncate">
                        {booking.customerName}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        ({booking.customerPhone})
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {booking.roomName} · {booking.checkIn} → {booking.checkOut} ({booking.nights}N)
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold text-[#0A2240] tabular-nums">
                        Due: {formatBDT(booking.remainingBalance)}
                      </p>
                      <p
                        className={`text-[11px] font-semibold ${
                          booking.status === 'pending'
                            ? 'text-amber-700'
                            : booking.paymentStatus === 'partially_paid'
                            ? 'text-[#9A6A04]'
                            : 'text-slate-600'
                        }`}
                      >
                        {booking.status === 'pending'
                          ? 'Pending Approval'
                          : booking.paymentStatus === 'partially_paid'
                          ? 'Partially Paid · Pay at Hotel'
                          : 'Confirmed · Unpaid at Hotel'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateTab(booking.status === 'pending' ? 'bookings' : 'payments')
                      }
                      className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2240] hover:border-[#0A2240] cursor-pointer"
                    >
                      {booking.status === 'pending' ? 'Review' : 'Collect'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Tonight's Room Occupancy Table */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                Room Availability Tonight
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Live lock status for {todayDate}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('rooms')}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] cursor-pointer"
            >
              <span>Manage Rooms</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <span>No rooms found in Firestore. Add rooms in Room Management.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {rooms.map((room) => {
                const lockBookingId = todayBookedRoomIds[room.id];
                const disabled = room.isActive === false;
                return (
                  <div
                    key={room.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0A2240] truncate">{room.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {room.category} · {formatBDT(room.pricePerNight)}/night
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {disabled ? (
                        <span className="text-xs font-semibold text-slate-500">Disabled</span>
                      ) : lockBookingId ? (
                        <div>
                          <p className="text-xs font-semibold text-amber-700">
                            {lockBookingId === 'ADMIN-BLOCK' ? 'Blocked' : 'Booked'}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {lockBookingId}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700">Available</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
