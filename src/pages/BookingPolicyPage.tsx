import { ArrowRight } from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';

export function BookingPolicyPage() {
  const { settings, navigateTo } = useResort();

  const sections = [
    {
      number: '01',
      title: 'Check-in & Check-out Hours',
      points: [
        `Standard check-in begins at ${settings.checkInTime} and check-out is until ${settings.checkOutTime}.`,
        'Early check-in or late check-out may be arranged upon prior request and is subject to room availability.',
      ],
    },
    {
      number: '02',
      title: 'Reservation & Transparent Tariff',
      points: [
        'All displayed room rates are per night in Bangladeshi Taka (BDT) for the room category selected.',
        'Submitting a booking request reserves your preference while our reservation desk confirms availability and payment instructions directly by phone or WhatsApp.',
      ],
    },
    {
      number: '03',
      title: 'Cancellation & Date Modifications',
      points: [
        'Date rescheduling requests made at least 48 hours prior to check-in are accommodated smoothly subject to seasonal availability.',
        'For cancellations or changes, please reach our front desk directly via phone or WhatsApp with your booking reference.',
      ],
    },
    {
      number: '04',
      title: 'Guest Identification Requirements',
      points: [
        'In accordance with local hospitality regulations in Bangladesh, all adult guests must present a valid National ID (NID) card or Passport at check-in.',
        'Foreign nationals are requested to carry a valid passport and visa copy upon arrival.',
      ],
    },
    {
      number: '05',
      title: 'Children, Families & Extra Guests',
      points: [
        'Each room category lists its comfortable guest capacity. For larger families, our Family Room or adjoining room options provide the best fit.',
        'Extra mattress arrangements may be requested in advance with our reception team.',
      ],
    },
    {
      number: '06',
      title: 'Resort Comfort & Pool Guidelines',
      points: [
        'To maintain a peaceful environment for all families and guests, quiet hours are observed late at night in corridors and balconies.',
        'Children using the swimming pool must be accompanied by an adult guardian at all times.',
      ],
    },
  ];

  return (
    <div className="pb-16">
      <section className="bg-[#0A2240] py-14 sm:py-20 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            Guest Guidelines
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Booking Policy
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
            Clear, guest-friendly policies to ensure a smooth stay at {settings.brandName} in{' '}
            {settings.location}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200/85 bg-white">
          {sections.map((section) => (
            <div key={section.number} className="p-6 sm:p-8">
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-bold tracking-widest text-[#B47D07] tabular-nums">
                  {section.number}
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0A2240]">
                  {section.title}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5 pl-7 text-sm sm:text-[15px] leading-relaxed text-slate-600 list-disc marker:text-[#E5A916]">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F3F7FB] p-6 border border-slate-200/70">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0A2240]">
              Have a question before booking?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Our Cox&apos;s Bazar guest desk is ready to help clarify any stay requirements.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigateTo('contact')}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
            >
              Contact Desk
            </button>
            <button
              type="button"
              onClick={() => navigateTo('booking')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5B922] px-5 py-2.5 text-sm font-semibold text-[#0A2240] hover:bg-[#E5A916] cursor-pointer"
            >
              <span>Proceed to Booking</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
