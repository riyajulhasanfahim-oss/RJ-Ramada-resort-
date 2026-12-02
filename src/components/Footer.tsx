import { Phone, Mail, MapPin, MessageCircle, Clock } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useResort } from '../context/ResortConfigContext';
import { buildWhatsAppLink } from '../config/resortConfig';

export function Footer() {
  const { settings, navigateTo } = useResort();

  const whatsappUrl = buildWhatsAppLink(
    `Hello ${settings.brandName}, I would like to inquire about room availability in Cox's Bazar.`,
    settings.whatsappNumber
  );

  return (
    <footer className="bg-[#06162B] text-slate-300 pb-24 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5B922]"
            >
              <BrandLogo variant="dark" />
            </button>
            <p className="max-w-sm text-sm leading-relaxed text-slate-300/90">
              {settings.tagline}. Serene coastal hospitality, sunlit rooms, and peaceful poolside
              moments along the shores of {settings.location}.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <Clock className="h-3.5 w-3.5 text-[#F5B922] shrink-0" />
              <span>
                Check-in {settings.checkInTime} · Check-out {settings.checkOutTime}
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="font-display text-base font-semibold text-white tracking-wide">
              Explore Resort
            </h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm md:grid-cols-1">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('rooms')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  Rooms &amp; Suites
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('my-bookings')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  My Bookings
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('home', { scrollToId: 'resort-gallery' })}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  Photo Gallery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('policy')}
                  className="text-slate-300 transition-colors hover:text-[#F5B922] cursor-pointer"
                >
                  Booking Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="md:col-span-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-white tracking-wide">
              Direct Reservations &amp; Desk
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href={settings.phoneHref}
                  className="inline-flex items-center gap-3 text-slate-200 transition-colors hover:text-[#F5B922]"
                >
                  <Phone className="h-4 w-4 text-[#F5B922] shrink-0" />
                  <span className="tabular-nums">{settings.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-3 text-slate-200 transition-colors hover:text-[#F5B922]"
                >
                  <Mail className="h-4 w-4 text-[#F5B922] shrink-0" />
                  <span>{settings.email}</span>
                </a>
              </li>
              <li className="flex items-start gap-3 text-slate-300">
                <MapPin className="mt-0.5 h-4 w-4 text-[#F5B922] shrink-0" />
                <span>{settings.location}</span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#25D366]/15 px-4 py-2 text-sm font-semibold text-[#7EF2A6] ring-1 ring-inset ring-[#25D366]/35 transition-colors hover:bg-[#25D366]/25 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => navigateTo('booking')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#F5B922] px-4 py-2 text-sm font-semibold text-[#0A2240] transition-colors hover:bg-[#E5A916] whitespace-nowrap cursor-pointer"
              >
                <span>Reserve a Room</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {settings.brandName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('policy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Booking Policy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Guest Support
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="hover:text-[#F5B922] transition-colors cursor-pointer"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
