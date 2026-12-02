import { CalendarCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useResort, type PageRoute } from '../context/ResortConfigContext';

interface NavLinkItem {
  label: string;
  page: PageRoute;
  scrollToId?: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: 'Home', page: 'home' },
  { label: 'Rooms', page: 'rooms' },
  { label: 'Gallery', page: 'home', scrollToId: 'resort-gallery' },
  { label: 'About', page: 'about' },
  { label: 'Contact', page: 'contact' },
];

export function Navbar() {
  const { activePage, navigateTo } = useResort();

  return (
    <header className="relative md:sticky md:top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 md:h-[72px] max-w-7xl items-center justify-between gap-4 md:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex min-h-[44px] items-center rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240] cursor-pointer whitespace-nowrap shrink-0"
          aria-label="RJ Ramada Resort Home"
        >
          <BrandLogo variant="light" />
        </button>

        {/* Zone 2: Clean 5-link single-line desktop navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-[14px] font-medium text-slate-600"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.scrollToId === undefined && activePage === item.page;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() =>
                  navigateTo(item.page, item.scrollToId ? { scrollToId: item.scrollToId } : undefined)
                }
                className={`relative py-2 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0A2240] ${
                  isActive
                    ? 'text-[#0A2240] font-semibold'
                    : 'text-slate-600 hover:text-[#0A2240]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#E5A916] transition-transform duration-150 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('booking')}
            className="inline-flex min-h-[40px] md:min-h-[44px] items-center gap-2 rounded-lg bg-[#F5B922] px-4 md:px-5 py-2 text-xs md:text-sm font-semibold text-[#0A2240] shadow-xs transition-all duration-150 hover:bg-[#E5A916] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240]"
          >
            <CalendarCheck className="h-4 w-4 shrink-0" strokeWidth={2} />
            <span>Book Now</span>
          </button>
        </div>
      </div>
    </header>
  );
}
