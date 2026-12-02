import { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { type GalleryItem } from '../config/resortConfig';
import { useResort } from '../context/ResortConfigContext';
import { ResortImage } from './ResortImage';

type GalleryFilter = 'All' | GalleryItem['category'];

const GALLERY_FILTERS: GalleryFilter[] = ['All', 'Resort & Pool', 'Beachfront', 'Rooms & Suites'];

export function PhotoGallerySection() {
  const { galleryItems } = useResort();
  const [filter, setFilter] = useState<GalleryFilter>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const visibleItems =
    filter === 'All'
      ? galleryItems
      : galleryItems.filter((item) => item.category === filter);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + visibleItems.length) % visibleItems.length
        );
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, visibleItems.length]);

  const activePhoto = lightboxIndex !== null ? visibleItems[lightboxIndex] : null;

  return (
    <section
      id="resort-gallery"
      aria-labelledby="gallery-heading"
      className="py-16 sm:py-20 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#B47D07]">
              Resort Photography
            </p>
            <h2
              id="gallery-heading"
              className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0A2240]"
            >
              Moments Around The Resort
            </h2>
          </div>

          {/* Interactive Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter resort gallery"
            className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F3F7FB] p-1"
          >
            {GALLERY_FILTERS.map((cat) => {
              const isActive = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setFilter(cat);
                    setLightboxIndex(null);
                  }}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#0A2240] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0A2240]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Photo Grid */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item, idx) => {
            const isHeroSpan = filter === 'All' && idx === 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`group relative overflow-hidden rounded-2xl bg-[#0A2240]/5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A2240] ${
                  isHeroSpan ? 'sm:col-span-2 aspect-[16/10] sm:aspect-[16/9]' : 'aspect-[4/3]'
                }`}
              >
                <ResortImage
                  src={item.image}
                  alt={item.imageAlt}
                  fallbackTitle={item.title}
                  className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                    item.imagePosition ?? 'object-center'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06162B]/80 via-[#06162B]/15 to-transparent"
                />
                <div className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-[#06162B]/55 text-white opacity-90 backdrop-blur-xs transition-transform duration-150 group-hover:scale-105">
                  <Expand className="h-4 w-4" />
                </div>
                <div className="absolute inset-x-4 bottom-4 text-white">
                  <p className="text-[11px] font-medium text-[#F5B922]">{item.category}</p>
                  <p className="mt-0.5 font-display text-lg font-semibold leading-snug">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-200/90 line-clamp-1">
                    {item.caption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox Viewer */}
      {activePhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06162B]/92 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex w-full max-w-5xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {visibleItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + visibleItems.length) % visibleItems.length
                  )
                }
                aria-label="Previous photo"
                className="absolute left-2 sm:-left-12 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#06162B]/70 text-white transition-colors hover:bg-[#06162B] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <figure className="w-full overflow-hidden rounded-2xl bg-[#0A2240]">
              <div className="max-h-[72vh] overflow-hidden">
                <ResortImage
                  src={activePhoto.image}
                  alt={activePhoto.imageAlt}
                  fallbackTitle={activePhoto.title}
                  className={`max-h-[72vh] w-full object-cover ${
                    activePhoto.imagePosition ?? 'object-center'
                  }`}
                />
              </div>
              <figcaption className="flex flex-col gap-1 px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg font-semibold">{activePhoto.title}</p>
                  <p className="text-xs sm:text-sm text-slate-300">{activePhoto.caption}</p>
                </div>
                <span className="text-xs font-medium text-[#F5B922] tabular-nums whitespace-nowrap">
                  {lightboxIndex + 1} / {visibleItems.length}
                </span>
              </figcaption>
            </figure>

            {visibleItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % visibleItems.length)
                }
                aria-label="Next photo"
                className="absolute right-2 sm:-right-12 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#06162B]/70 text-white transition-colors hover:bg-[#06162B] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
