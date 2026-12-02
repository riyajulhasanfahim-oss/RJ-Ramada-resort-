import { useState } from 'react';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { GUEST_REVIEWS } from '../config/resortConfig';

export function GuestReviewsSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + GUEST_REVIEWS.length) % GUEST_REVIEWS.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % GUEST_REVIEWS.length);
  };

  const featuredReview = GUEST_REVIEWS[activeIndex];

  return (
    <section
      aria-labelledby="guest-reviews-heading"
      className="bg-[#F3F7FB] py-16 sm:py-20 border-t border-slate-200/70"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Guest Stories
            </p>
            <h2
              id="guest-reviews-heading"
              className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A2240]"
            >
              What Our Guests Share
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous guest review"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A2240] transition-colors hover:border-[#0A2240] hover:bg-[#0A2240] hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next guest review"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0A2240] transition-colors hover:border-[#0A2240] hover:bg-[#0A2240] hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Interactive Featured Spotlight */}
        <div className="mt-8 md:hidden">
          <article className="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-xs">
            <Quote className="h-7 w-7 text-[#E5A916]" strokeWidth={1.8} />
            <p className="mt-4 text-[15px] leading-relaxed text-[#0A2240]">
              &ldquo;{featuredReview.comment}&rdquo;
            </p>
            <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A2240] text-xs font-semibold text-[#F5B922] shrink-0">
                {featuredReview.initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0A2240] truncate">
                  {featuredReview.guestName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {featuredReview.fromCity} · {featuredReview.roomStayed} ·{' '}
                  {featuredReview.stayContext}
                </p>
              </div>
            </div>
          </article>

          <div className="mt-4 flex items-center justify-center gap-2">
            {GUEST_REVIEWS.map((review, idx) => (
              <button
                key={review.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Read review by ${review.guestName}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-7 bg-[#0A2240]' : 'w-2.5 bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Tablet & Desktop Multi-Column Review Grid */}
        <div className="mt-9 hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {GUEST_REVIEWS.map((review, idx) => {
            const isHighlighted = idx === activeIndex;
            return (
              <article
                key={review.id}
                onClick={() => setActiveIndex(idx)}
                className={`flex flex-col rounded-2xl bg-white p-6 border transition-all duration-150 cursor-pointer ${
                  isHighlighted
                    ? 'border-[#0A2240] shadow-[0_12px_28px_rgba(10,34,64,0.08)]'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <Quote
                  className={`h-6 w-6 ${
                    isHighlighted ? 'text-[#E5A916]' : 'text-slate-300'
                  }`}
                  strokeWidth={1.8}
                />
                <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                  &ldquo;{review.comment}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0A2240] text-xs font-semibold text-[#F5B922] shrink-0">
                    {review.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A2240] truncate">
                      {review.guestName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {review.fromCity} · {review.roomStayed}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
