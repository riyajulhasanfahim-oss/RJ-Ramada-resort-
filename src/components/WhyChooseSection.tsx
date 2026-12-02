import { ShieldCheck, Sparkles, Headphones, Waves } from 'lucide-react';

const PILLARS = [
  {
    number: '01',
    title: 'Secure Direct Booking',
    description:
      'Reserve your preferred room category directly with our resort desk—no middlemen or surprise markups.',
    icon: ShieldCheck,
  },
  {
    number: '02',
    title: 'Transparent Room Rates',
    description:
      'Clear per-night BDT pricing across every category from Standard Rooms to panoramic Sea View Suites.',
    icon: Sparkles,
  },
  {
    number: '03',
    title: '24/7 Guest Assistance',
    description:
      'Round-the-clock phone and WhatsApp reservation support before arrival and throughout your coastal stay.',
    icon: Headphones,
  },
  {
    number: '04',
    title: "Cox's Bazar By The Sea",
    description:
      'Wake to sunlit balconies, infinity poolside leisure, and effortless access to the serene shoreline.',
    icon: Waves,
  },
];

export function WhyChooseSection() {
  return (
    <section
      aria-labelledby="why-choose-heading"
      className="bg-[#0A2240] py-16 sm:py-20 text-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            The RJ Ramada Standard
          </p>
          <h2
            id="why-choose-heading"
            className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white"
          >
            Why Choose RJ Ramada Resort
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300">
            Thoughtful five-star coastal hospitality built around calm spaces, honest rates, and
            attentive local care in Cox&apos;s Bazar.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.number} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5B922]/15 text-[#F5B922]">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <span className="text-xs font-semibold tracking-widest text-slate-400 tabular-nums">
                    {pillar.number}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-300/90">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
