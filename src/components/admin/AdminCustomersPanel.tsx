import { useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  Users,
  CalendarCheck,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppLink, formatBDT } from '../../config/resortConfig';
import type { BookingRecord } from '../../services/bookingService';
import type { CustomerProfileRecord } from '../../services/adminService';

interface AdminCustomersPanelProps {
  customers: CustomerProfileRecord[];
  bookings: BookingRecord[];
}

interface MergedCustomer {
  key: string;
  fullName: string;
  phone: string;
  email: string;
  bookings: BookingRecord[];
  confirmedSpend: number;
  unpaidBalance: number;
  lastCheckIn: string;
}

function toPhoneHref(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('88')) return `tel:+${digits}`;
  if (digits.startsWith('0')) return `tel:+88${digits}`;
  return `tel:+${digits}`;
}

function toWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('0')) return `88${digits}`;
  return digits;
}

export function AdminCustomersPanel({
  customers,
  bookings,
}: AdminCustomersPanelProps) {
  const [search, setSearch] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const mergedCustomers = useMemo<MergedCustomer[]>(() => {
    const map = new Map<string, MergedCustomer>();

    for (const c of customers) {
      map.set(c.uid, {
        key: c.uid,
        fullName: c.fullName || 'Registered Guest',
        phone: c.phone || '',
        email: c.email || '',
        bookings: [],
        confirmedSpend: 0,
        unpaidBalance: 0,
        lastCheckIn: '',
      });
    }

    for (const b of bookings) {
      const key = b.userId || b.customerPhone || b.bookingId;
      const existing = map.get(key) ?? {
        key,
        fullName: b.customerName,
        phone: b.customerPhone,
        email: b.customerEmail,
        bookings: [],
        confirmedSpend: 0,
        unpaidBalance: 0,
        lastCheckIn: '',
      };
      if (!existing.fullName && b.customerName) existing.fullName = b.customerName;
      if (!existing.phone && b.customerPhone) existing.phone = b.customerPhone;
      if (!existing.email && b.customerEmail) existing.email = b.customerEmail;

      existing.bookings.push(b);
      if (b.status === 'confirmed') {
        existing.confirmedSpend += b.totalAmount || 0;
      }
      if (b.status !== 'cancelled') {
        existing.unpaidBalance += b.remainingBalance || 0;
      }
      if (!existing.lastCheckIn || b.checkIn > existing.lastCheckIn) {
        existing.lastCheckIn = b.checkIn;
      }
      map.set(key, existing);
    }

    return Array.from(map.values()).sort(
      (a, b) => b.bookings.length - a.bookings.length || b.confirmedSpend - a.confirmedSpend
    );
  }, [customers, bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mergedCustomers;
    return mergedCustomers.filter((c) => {
      const hay = `${c.phone} ${c.fullName} ${c.email} ${c.bookings.map((b) => b.bookingId).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [mergedCustomers, search]);

  return (
    <div className="space-y-5">
      {/* Search Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0A2240]">
            Registered Guests &amp; Booking History ({mergedCustomers.length})
          </h2>
          <p className="text-xs text-slate-500">
            Search by phone number or name, call/WhatsApp guests directly, and view stay history.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone number, name, Booking ID…"
            className="h-11 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] pl-10 pr-3 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-semibold text-[#0A2240]">No customers found</p>
          <p className="text-xs text-slate-500">
            Guests appear automatically as soon as they place a booking at RJ Ramada Resort.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((customer) => {
            const isOpen = expandedKey === customer.key;
            const phoneHref = toPhoneHref(customer.phone);
            const waDigits = toWhatsAppDigits(customer.phone);

            return (
              <div
                key={customer.key}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isOpen ? null : customer.key)}
                    className="min-w-0 flex-1 text-left space-y-1 cursor-pointer"
                  >
                    <p className="text-base font-semibold text-[#0A2240] truncate">
                      {customer.fullName}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {customer.phone && (
                        <span className="inline-flex items-center gap-1 tabular-nums font-medium text-[#0A2240]">
                          <Phone className="h-3.5 w-3.5 text-[#1B4578]" />
                          {customer.phone}
                        </span>
                      )}
                      {customer.email && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="h-3.5 w-3.5" />
                          {customer.email}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-slate-500 tabular-nums">
                        {customer.bookings.length}{' '}
                        {customer.bookings.length === 1 ? 'booking' : 'bookings'}
                        {customer.lastCheckIn ? ` · Last: ${customer.lastCheckIn}` : ''}
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-[#0A2240] tabular-nums">
                        Confirmed: {formatBDT(customer.confirmedSpend)}
                        {customer.unpaidBalance > 0 && (
                          <span className="ml-2 text-amber-800">
                            · Due: {formatBDT(customer.unpaidBalance)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {phoneHref && (
                        <a
                          href={phoneHref}
                          aria-label={`Call ${customer.fullName}`}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                      {waDigits && (
                        <a
                          href={buildWhatsAppLink(
                            `Hello ${customer.fullName}, this is RJ Ramada Resort Cox's Bazar regarding your reservation.`,
                            waDigits
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp ${customer.fullName}`}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedKey(isOpen ? null : customer.key)}
                        aria-label="Toggle booking history"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-100 bg-[#FAFBFD] p-4 space-y-2.5">
                    <p className="text-xs font-bold text-[#0A2240]">Booking History</p>
                    {customer.bookings.length === 0 ? (
                      <p className="text-xs text-slate-500">No bookings placed yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {customer.bookings.map((b) => (
                          <div
                            key={b.bookingId}
                            className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <CalendarCheck className="h-3.5 w-3.5 text-[#0A2240]" />
                                <span className="font-bold text-[#0A2240] tabular-nums">
                                  {b.bookingId}
                                </span>
                                <span className="font-semibold text-slate-700">{b.roomName}</span>
                              </div>
                              <p className="text-slate-500 tabular-nums">
                                {b.checkIn} → {b.checkOut} ({b.nights}N · {b.guests}G)
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
                              <span className="font-bold text-[#0A2240] tabular-nums">
                                {formatBDT(b.totalAmount)}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 font-semibold capitalize ${
                                  b.status === 'confirmed'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : b.status === 'cancelled'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-amber-50 text-amber-800'
                                }`}
                              >
                                {b.status}
                              </span>
                              <span className="text-slate-600 capitalize tabular-nums">
                                {b.paymentStatus.replace('_', ' ')}
                                {b.status !== 'cancelled' && b.remainingBalance > 0
                                  ? ` (Due ${formatBDT(b.remainingBalance)})`
                                  : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
