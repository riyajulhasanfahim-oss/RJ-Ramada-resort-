import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Wallet,
  BedDouble,
  CalendarRange,
  Globe,
  Users,
  RefreshCw,
  LogOut,
  LogIn,
  ShieldAlert,
  ArrowLeft,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import { BrandLogo } from '../components/BrandLogo';
import {
  INITIAL_ROOMS,
  type GalleryItem,
  type RoomConfig,
} from '../config/resortConfig';
import {
  fetchAllBookingsForAdmin,
  getTodayDateString,
  type BookingRecord,
} from '../services/bookingService';
import {
  fetchAllCustomersAdmin,
  fetchAllGalleryAdmin,
  fetchAllRoomsAdmin,
  fetchAllSeasonalPricingAdmin,
  fetchUpcomingRoomLocksAdmin,
  type CustomerProfileRecord,
  type RoomLockRecord,
  type SeasonalPricingRule,
} from '../services/adminService';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminBookingsPanel } from '../components/admin/AdminBookingsPanel';
import { AdminPaymentsPanel } from '../components/admin/AdminPaymentsPanel';
import { AdminRoomsPanel } from '../components/admin/AdminRoomsPanel';
import { AdminSeasonalPricingPanel } from '../components/admin/AdminSeasonalPricingPanel';
import { AdminWebsitePanel } from '../components/admin/AdminWebsitePanel';
import { AdminCustomersPanel } from '../components/admin/AdminCustomersPanel';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'payments'
  | 'rooms'
  | 'pricing'
  | 'website'
  | 'customers';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', icon: ClipboardList },
  { id: 'payments', label: 'Pay at Hotel', icon: Wallet },
  { id: 'rooms', label: 'Rooms & Dates', icon: BedDouble },
  { id: 'pricing', label: 'Seasonal Pricing', icon: CalendarRange },
  { id: 'website', label: 'Website Settings', icon: Globe },
  { id: 'customers', label: 'Customers', icon: Users },
];

export function AdminPage() {
  const {
    settings,
    currentUser,
    authReady,
    isAdminUser,
    signInWithGoogle,
    signOutUser,
    navigateTo,
    refreshStorefrontData,
  } = useResort();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [adminRooms, setAdminRooms] = useState<RoomConfig[]>([]);
  const [adminBookings, setAdminBookings] = useState<BookingRecord[]>([]);
  const [adminSeasonal, setAdminSeasonal] = useState<SeasonalPricingRule[]>([]);
  const [adminGallery, setAdminGallery] = useState<GalleryItem[]>([]);
  const [adminCustomers, setAdminCustomers] = useState<CustomerProfileRecord[]>([]);
  const [upcomingLocks, setUpcomingLocks] = useState<RoomLockRecord[]>([]);
  const [todayBookedRoomIds, setTodayBookedRoomIds] = useState<Record<string, string>>({});

  const todayDate = getTodayDateString();

  const loadAllAdminData = useCallback(async () => {
    if (!isAdminUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [roomsRes, bookingsRes, seasonalRes, galleryRes, customersRes, locksRes] =
        await Promise.all([
          fetchAllRoomsAdmin(INITIAL_ROOMS),
          fetchAllBookingsForAdmin(),
          fetchAllSeasonalPricingAdmin(),
          fetchAllGalleryAdmin(),
          fetchAllCustomersAdmin(),
          fetchUpcomingRoomLocksAdmin(todayDate),
        ]);

      const todayMap: Record<string, string> = {};
      locksRes
        .filter((lock) => lock.date === todayDate)
        .forEach((lock) => {
          todayMap[lock.roomId] = lock.bookingId;
        });

      setAdminRooms(roomsRes);
      setAdminBookings(bookingsRes);
      setAdminSeasonal(seasonalRes);
      setAdminGallery(galleryRes);
      setAdminCustomers(customersRes);
      setUpcomingLocks(locksRes);
      setTodayBookedRoomIds(todayMap);

      await refreshStorefrontData();
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load admin records. Confirm your account has administrator permissions.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdminUser, todayDate, refreshStorefrontData]);

  useEffect(() => {
    if (authReady && isAdminUser) {
      void loadAllAdminData();
    } else if (authReady) {
      setLoading(false);
    }
  }, [authReady, isAdminUser, loadAllAdminData]);

  const handleAdminSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(
          'Sign-in failed. Please allow popups and sign in with your admin Google account.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  // =========================================================================
  // 1. Auth Loading Gate
  // =========================================================================
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFBFD] px-4">
        <div className="flex items-center gap-3 text-sm font-medium text-[#0A2240]">
          <Loader2 className="h-5 w-5 animate-spin text-[#0A2240]" />
          <span>Verifying administrator session…</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. Unauthenticated Admin Login Gate
  // =========================================================================
  if (!currentUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#06162B] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-7 sm:p-9 shadow-2xl space-y-6">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="light" />
            <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6A04]">
              <ShieldCheck className="h-4 w-4" />
              <span>Protected Administrator Portal</span>
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-semibold text-[#0A2240]">
              Admin Sign In
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Sign in with your authorized Firebase administrator Google account to manage rooms,
              bookings, Pay at Hotel payments, and website settings.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleAdminSignIn()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0A2240] px-5 py-3 text-sm font-semibold text-white hover:bg-[#11325B] disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4 text-[#F5B922]" />
            )}
            <span>Sign in with Admin Google Account</span>
          </button>

          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to {settings.brandName} Website</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. Unauthorized Account Access Denied Gate (Firestore Rules Also Block!)
  // =========================================================================
  if (!isAdminUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFBFD] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-7 text-center space-y-5">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#0A2240]">Access Denied</h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Signed in as <strong className="text-[#0A2240]">{currentUser.email}</strong>. This
              account is not authorized to access the {settings.brandName} Admin Dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0A2240] px-4 py-2 text-xs font-semibold text-white hover:bg-[#11325B] cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-[#F5B922]" />
              <span>Switch Account</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. Authenticated Admin Dashboard Shell (Desktop Sidebar + Mobile Tabs)
  // =========================================================================
  const pendingCount = adminBookings.filter((b) => b.status === 'pending').length;
  const unpaidConfirmedCount = adminBookings.filter(
    (b) => b.status === 'confirmed' && b.remainingBalance > 0
  ).length;

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[#FAFBFD] text-[#0A2240]">
      {/* Desktop Deep Navy Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A2240] text-white border-r border-white/10">
        <div className="flex h-18 items-center px-5 border-b border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-left cursor-pointer"
          >
            <BrandLogo variant="dark" compact />
          </button>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'bookings' && pendingCount > 0
                ? pendingCount
                : item.id === 'payments' && unpaidConfirmedCount > 0
                ? unpaidConfirmedCount
                : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F5B922] text-[#0A2240] font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      active ? 'bg-[#0A2240] text-[#F5B922]' : 'bg-[#F5B922] text-[#0A2240]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2.5">
          <div className="px-1">
            <p className="text-[11px] text-slate-400">Signed in Admin</p>
            <p className="text-xs font-semibold text-white truncate">{currentUser.email}</p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#F5B922]" />
            <span>View Live Website</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#9A6A04] tracking-wide">
                {settings.brandName} · Admin Dashboard
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0A2240] truncate">
                {activeNavMeta.label}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadAllAdminData()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0A2240] hover:bg-[#F3F7FB] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="lg:hidden inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#0A2240] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#F5B922]" />
                <span>Site</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                aria-label="Sign out"
                className="lg:hidden inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 px-2.5 py-2 text-slate-600 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Tab Strip */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-slate-100 bg-[#FAFBFD] px-3 py-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0A2240] text-[#F5B922]'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Active Panel Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          {loadError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {loadError}
            </div>
          )}

          {loading && adminRooms.length === 0 && adminBookings.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-sm text-slate-500 gap-2.5">
              <Loader2 className="h-5 w-5 animate-spin text-[#0A2240]" />
              <span>Loading resort operations data…</span>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <AdminOverview
                  rooms={adminRooms}
                  bookings={adminBookings}
                  todayBookedRoomIds={todayBookedRoomIds}
                  todayDate={todayDate}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}
              {activeTab === 'bookings' && (
                <AdminBookingsPanel
                  bookings={adminBookings}
                  settings={settings}
                  onRefresh={loadAllAdminData}
                />
              )}
              {activeTab === 'payments' && (
                <AdminPaymentsPanel
                  bookings={adminBookings}
                  onRefresh={loadAllAdminData}
                />
              )}
              {activeTab === 'rooms' && (
                <AdminRoomsPanel
                  rooms={adminRooms}
                  upcomingLocks={upcomingLocks}
                  onRefresh={loadAllAdminData}
                />
              )}
              {activeTab === 'pricing' && (
                <AdminSeasonalPricingPanel
                  rules={adminSeasonal}
                  onRefresh={loadAllAdminData}
                />
              )}
              {activeTab === 'website' && (
                <AdminWebsitePanel
                  settings={settings}
                  galleryItems={adminGallery}
                  onRefresh={loadAllAdminData}
                  onNavigateRooms={() => setActiveTab('rooms')}
                />
              )}
              {activeTab === 'customers' && (
                <AdminCustomersPanel
                  customers={adminCustomers}
                  bookings={adminBookings}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
