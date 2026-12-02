import { ArrowRight, Waves, Sun, ShieldCheck, Coffee } from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import { RESORT_MEDIA } from '../config/resortConfig';
import { ResortImage } from '../components/ResortImage';

const EXPERIENCES = [
  {
    title: 'Infinity Pool & Sun Deck',
    description:
      'Spend unhurried afternoons beside our palm-lined swimming pool with shaded navy umbrellas and sunset ocean air.',
    icon: Waves,
  },
  {
    title: 'Sunlit Coastal Suites',
    description:
      'Every room pairs crisp cotton linens, warm wood finishes, and private balconies designed to welcome sea breezes.',
    icon: Sun,
  },
  {
    title: 'Peaceful Family Hospitality',
    description:
      'Dedicated family rooms, attentive housekeeping, and round-the-clock reception ensure comfortable stays for every generation.',
    icon: ShieldCheck,
  },
  {
    title: 'Calm Mornings By The Shore',
    description:
      'Start each morning with fresh tea on your terrace before strolling along the expansive golden sands of Cox’s Bazar.',
    icon: Coffee,
  },
];

export function AboutPage() {
  const { settings, navigateTo } = useResort();

  return (
    <div className="pb-16">
      {/* Header Banner */}
      <section className="bg-[#0A2240] py-14 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            About {settings.brandName}
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Serene Coastal Hospitality Along Cox&apos;s Bazar
          </h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
            Created as a quiet, refined retreat by the Bay of Bengal, {settings.brandName} brings
            together warm Bangladeshi hospitality, modern coastal architecture, and clear,
            guest-first service.
          </p>
        </div>
      </section>

      {/* Balanced 2-Column Editorial Story */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] lg:aspect-auto lg:h-full overflow-hidden rounded-2xl bg-[#0A2240]/5">
              <ResortImage
                src={settings.heroBannerImage}
                alt="RJ Ramada Resort poolside and beachfront sunset in Cox's Bazar"
                fallbackTitle={settings.brandName}
                className="h-full w-full object-cover object-[16%_62%]"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-6 lg:pl-4 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Our Philosophy
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2240]">
              {settings.aboutTitle || 'Designed For Unhurried Days By The Sea'}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600 whitespace-pre-line">
              {settings.aboutDescription ||
                "Whether you are visiting Cox's Bazar for a quiet couple's escape, a rejuvenating solo weekend, or a long-awaited family vacation, a memorable stay begins with calm rooms and dependable care."}
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              We focus on what travelers genuinely value: spotless five-star bedding, airy private
              balconies, refreshing poolside spaces, and transparent room tariffs across all five
              accommodation categories—from our welcoming Standard Room to our panoramic Sea View
              Suite.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('rooms')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0A2240] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#11325B] whitespace-nowrap cursor-pointer"
              >
                <span>Browse Rooms &amp; Suites</span>
                <ArrowRight className="h-4 w-4 text-[#F5B922] shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="inline-flex min-h-[46px] items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2240] transition-colors hover:bg-[#F3F7FB] whitespace-nowrap cursor-pointer"
              >
                Speak With Our Desk
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Resort Experiences Grid */}
      <section className="bg-[#F3F7FB] py-14 sm:py-20 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Resort Experience
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-semibold text-[#0A2240]">
              What Awaits Every Guest
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {EXPERIENCES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white p-6 border border-slate-200/80 space-y-3"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A2240] text-[#F5B922]">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#0A2240]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Suite Preview Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="aspect-[16/10] overflow-hidden">
              <ResortImage
                src={RESORT_MEDIA.roomSeaViewSuite}
                alt="Panoramic Sea View Suite at RJ Ramada Resort"
                fallbackTitle="Sea View Suite"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-[#0A2240]">
                Panoramic Sea View Suites
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Watch golden hour roll across the Bay of Bengal directly from your private teak
                balcony deck.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            <div className="aspect-[16/10] overflow-hidden">
              <ResortImage
                src={RESORT_MEDIA.roomFamily}
                alt="Spacious Family Room at RJ Ramada Resort"
                fallbackTitle="Family Room"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <h3 className="font-display text-xl font-semibold text-[#0A2240]">
                Spacious Family Sanctuaries
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Generous multi-bed layouts with garden balconies and shared living corners made for
                family trips.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
