import { Home, BedDouble, Info, PhoneCall, CalendarCheck } from 'lucide-react';
import { useResort, type PageRoute } from '../context/ResortConfigContext';

interface MobileTabItem {
  label: string;
  page: PageRoute;
  icon: typeof Home;
}

const MOBILE_TABS: MobileTabItem[] = [
  { label: 'Home', page: 'home', icon: Home },
  { label: 'Rooms', page: 'rooms', icon: BedDouble },
  { label: 'About', page: 'about', icon: Info },
  { label: 'Contact', page: 'contact', icon: PhoneCall },
  { label: 'Booking', page: 'booking', icon: CalendarCheck },
];

export function MobileBottomNav() {
  const { activePage, navigateTo } = useResort();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/90 bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(10,34,64,0.06)] md:hidden pb-safe"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isBooking = tab.page === 'booking';
          const isActive =
            activePage === tab.page || (isBooking && activePage === 'my-bookings');

          return (
            <button
              key={tab.page}
              type="button"
              onClick={() => navigateTo(tab.page)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240] ${
                isActive
                  ? 'text-[#0A2240]'
                  : isBooking
                  ? 'text-[#B47D07]'
                  : 'text-slate-500 hover:text-[#0A2240]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-7 rounded-b-full bg-[#E5A916]"
                />
              )}
              <span
                className={`flex h-7 w-10 items-center justify-center rounded-lg transition-colors duration-150 ${
                  isBooking && isActive
                    ? 'bg-[#F5B922] text-[#0A2240]'
                    : isActive
                    ? 'bg-[#0A2240]/8 text-[#0A2240]'
                    : isBooking
                    ? 'bg-[#FEF5D7] text-[#9A6A04]'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.3 : 1.9} />
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight whitespace-nowrap ${
                  isActive ? 'font-semibold text-[#0A2240]' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
