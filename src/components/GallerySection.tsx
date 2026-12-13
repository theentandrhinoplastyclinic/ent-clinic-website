import React, {useEffect, useState} from 'react';
import {ChevronLeft, ChevronRight, Columns2, Maximize2, Play, SlidersHorizontal, X} from 'lucide-react';
import {
  ClinicSiteConfig,
  GALLERY_TABS,
  GalleryEntry,
  GalleryTabId,
} from '../data/clinicData';
import {GalleryEditorialPlate} from './ClinicArtwork';

type GalleryFilter = 'all' | 'before-after' | GalleryTabId;
type BeforeAfterViewMode = 'side-by-side' | 'slider' | 'before' | 'after';

export function GallerySection({config}: {config: ClinicSiteConfig}) {
  const [activeTab, setActiveTab] = useState<GalleryFilter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [baViewMode, setBaViewMode] = useState<BeforeAfterViewMode>('side-by-side');
  const [sliderPercent, setSliderPercent] = useState(50);

  const gallerySections =
    config.gallerySections && config.gallerySections.length > 0
      ? config.gallerySections
      : GALLERY_TABS;

  const visibleGallerySections = gallerySections.filter((tab) =>
    config.gallery.some(
      (item) =>
        item.tab === tab.id &&
        (tab.id !== 'videos' || item.kind !== 'editorial-plate')
    )
  );
  const hasBeforeAfterItems = config.gallery.some(
    (item) => item.kind === 'before-after'
  );

  const effectiveActiveTab: GalleryFilter =
    activeTab === 'all' ||
    (activeTab === 'before-after' && hasBeforeAfterItems) ||
    visibleGallerySections.some((s) => s.id === activeTab)
      ? activeTab
      : 'all';

  const activeSectionLabel =
    effectiveActiveTab === 'before-after'
      ? 'Before & After'
      : visibleGallerySections.find((s) => s.id === effectiveActiveTab)?.label ??
        gallerySections.find((s) => s.id === effectiveActiveTab)?.label ??
        'Gallery';

  const visibleItems =
    effectiveActiveTab === 'all'
      ? config.gallery
      : effectiveActiveTab === 'before-after'
      ? config.gallery.filter((item) => item.kind === 'before-after')
      : config.gallery.filter((item) => item.tab === effectiveActiveTab);

  const activeItem: GalleryEntry | null =
    lightboxIndex !== null && visibleItems[lightboxIndex]
      ? visibleItems[lightboxIndex]
      : null;

  useEffect(() => {
    setSliderPercent(50);
    setBaViewMode('side-by-side');
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visibleItems.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visibleItems.length) % visibleItems.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, visibleItems.length]);

  return (
    <section id="gallery" className="py-14 sm:py-20 matte-forest-mid border-b border-[#F5F1E8]/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
              3. Gallery
            </h2>
            <p className="mt-2.5 text-sm text-[#C4D0C8]">
              Patient photographs shared with appropriate consent.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter surgical gallery"
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl matte-blue-deep border border-[#DFC388]/20"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveActiveTab === 'all'}
              onClick={() => {
                setActiveTab('all');
                setLightboxIndex(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                effectiveActiveTab === 'all'
                  ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                  : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
              }`}
            >
              All
            </button>
            {visibleGallerySections.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={effectiveActiveTab === tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setLightboxIndex(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  effectiveActiveTab === tab.id
                    ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                    : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
            {hasBeforeAfterItems && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveActiveTab === 'before-after'}
                onClick={() => {
                  setActiveTab('before-after');
                  setLightboxIndex(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  effectiveActiveTab === 'before-after'
                    ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                    : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                }`}
              >
                Before &amp; After
              </button>
            )}
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="mt-8 rounded-2xl matte-blue-card border border-[#DFC388]/20 p-8 text-center">
            <p className="font-serif text-xl font-semibold text-[#F5F1E8]">
              No {activeSectionLabel} cases added yet
            </p>
            <p className="mt-2 text-sm text-[#C4D0C8]">
              Consented photographs or videos for this section can be added in the Admin Dashboard under Gallery &amp; Photos.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group text-left rounded-2xl overflow-hidden matte-blue-card border border-[#DFC388]/20 hover:border-[#DFC388]/45 transition-colors"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E1B2A]">
                  {item.kind === 'before-after' &&
                  item.beforeImageUrl &&
                  item.afterImageUrl ? (
                    <div className="w-full h-full grid grid-cols-2 gap-[1px] bg-[#DFC388]/30">
                      <div className="relative w-full h-full overflow-hidden bg-[#0F2117]">
                        <img
                          src={item.beforeImageUrl}
                          alt={`${item.title} — Before`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0B1710]/85 text-[#F5F1E8] text-[10px] font-semibold tracking-[0.08em] uppercase">
                          Before
                        </span>
                      </div>
                      <div className="relative w-full h-full overflow-hidden bg-[#0F2117]">
                        <img
                          src={item.afterImageUrl}
                          alt={`${item.title} — After`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/30 text-[#DFC388] text-[10px] font-semibold tracking-[0.08em] uppercase">
                          After
                        </span>
                      </div>
                    </div>
                  ) : item.kind === 'uploaded-photo' && item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <GalleryEditorialPlate
                      artworkId={item.artworkId}
                      title={item.title}
                      categoryLabel={item.tabLabel}
                      minimal
                    />
                  )}
                  <span className="absolute bottom-3 right-3 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0F2117]/85 border border-[#DFC388]/30 text-[#F5F1E8] opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.kind === 'tiktok-video' ? (
                      <Play className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                </div>

                <div className="p-5">
                  {(item.title.trim().toLowerCase() !== item.tabLabel.trim().toLowerCase() ||
                    item.kind === 'before-after') && (
                    <p className="text-xs font-medium text-[#DFC388]">
                      {item.tabLabel}
                      {item.kind === 'before-after' ? ' · Before & After' : ''}
                    </p>
                  )}
                  <h3 className="mt-1 font-serif text-xl font-semibold text-[#F5F1E8]">
                    {item.title}
                  </h3>
                  {item.caption && (
                    <p className="mt-1.5 text-sm text-[#C4D0C8] line-clamp-2">{item.caption}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 bg-[#07110B]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl matte-blue-deep border border-[#DFC388]/35 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#F5F1E8]/12">
              <div>
                <p className="text-xs font-medium text-[#DFC388]">
                  {activeItem.tabLabel}
                  {activeItem.kind === 'before-after' ? ' · Before & After' : ''}
                </p>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#F5F1E8]">
                  {activeItem.title}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                {activeItem.kind === 'before-after' &&
                  activeItem.beforeImageUrl &&
                  activeItem.afterImageUrl && (
                    <div
                      role="group"
                      aria-label="Before and After view mode"
                      className="flex items-center gap-1 p-1 rounded-lg matte-forest border border-[#DFC388]/20"
                    >
                      <button
                        type="button"
                        onClick={() => setBaViewMode('side-by-side')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                          baViewMode === 'side-by-side'
                            ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                            : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                        }`}
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Side-by-Side</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBaViewMode('slider')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                          baViewMode === 'slider'
                            ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                            : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Slider</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBaViewMode('before')}
                        className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                          baViewMode === 'before'
                            ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                            : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                        }`}
                      >
                        Before
                      </button>
                      <button
                        type="button"
                        onClick={() => setBaViewMode('after')}
                        className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                          baViewMode === 'after'
                            ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                            : 'text-[#C4D0C8] hover:text-[#F5F1E8]'
                        }`}
                      >
                        After
                      </button>
                    </div>
                  )}

                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
                  aria-label="Close lightbox"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {activeItem.kind === 'tiktok-video' && activeItem.tiktokVideoId ? (
              <div className="aspect-[9/16] max-h-[65vh] mx-auto w-full max-w-sm bg-black">
                <iframe
                  title={activeItem.title}
                  src={`https://www.tiktok.com/embed/v2/${activeItem.tiktokVideoId}`}
                  className="w-full h-full border-0"
                  allow="encrypted-media; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : activeItem.kind === 'before-after' &&
              activeItem.beforeImageUrl &&
              activeItem.afterImageUrl ? (
              baViewMode === 'side-by-side' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1px] bg-[#DFC388]/25">
                  <div className="relative aspect-[4/3] w-full bg-[#09150E]">
                    <img
                      src={activeItem.beforeImageUrl}
                      alt={`${activeItem.title} — Before`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#0F2117]/90 border border-[#F5F1E8]/20 text-[#F5F1E8] text-[11px] font-semibold tracking-[0.08em] uppercase">
                      Before
                    </span>
                  </div>
                  <div className="relative aspect-[4/3] w-full bg-[#09150E]">
                    <img
                      src={activeItem.afterImageUrl}
                      alt={`${activeItem.title} — After`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/40 text-[#DFC388] text-[11px] font-semibold tracking-[0.08em] uppercase">
                      After
                    </span>
                  </div>
                </div>
              ) : baViewMode === 'slider' ? (
                <div className="relative aspect-[16/10] w-full bg-[#09150E] select-none overflow-hidden">
                  <img
                    src={activeItem.afterImageUrl}
                    alt={`${activeItem.title} — After`}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{clipPath: `inset(0 ${100 - sliderPercent}% 0 0)`}}
                  >
                    <img
                      src={activeItem.beforeImageUrl}
                      alt={`${activeItem.title} — Before`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div
                    className="absolute inset-y-0 w-0.5 bg-[#DFC388] pointer-events-none"
                    style={{left: `${sliderPercent}%`}}
                  >
                    <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-md bg-[#0F2117] border border-[#DFC388] flex items-center justify-center text-[#DFC388]">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#0F2117]/90 border border-[#F5F1E8]/20 text-[#F5F1E8] text-[11px] font-semibold tracking-[0.08em] uppercase pointer-events-none">
                    Before
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/40 text-[#DFC388] text-[11px] font-semibold tracking-[0.08em] uppercase pointer-events-none">
                    After
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPercent}
                    onChange={(e) => setSliderPercent(Number(e.target.value))}
                    aria-label="Compare Before and After photographs"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                  />
                </div>
              ) : (
                <div className="relative aspect-[16/10] w-full bg-[#09150E]">
                  <img
                    src={
                      baViewMode === 'before'
                        ? activeItem.beforeImageUrl
                        : activeItem.afterImageUrl
                    }
                    alt={`${activeItem.title} — ${baViewMode === 'before' ? 'Before' : 'After'}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-1 rounded text-[11px] font-semibold tracking-[0.08em] uppercase ${
                      baViewMode === 'before'
                        ? 'bg-[#0F2117]/90 border border-[#F5F1E8]/20 text-[#F5F1E8]'
                        : 'bg-[#1D3A2A]/95 border border-[#DFC388]/40 text-[#DFC388]'
                    }`}
                  >
                    {baViewMode === 'before' ? 'Before' : 'After'}
                  </span>
                </div>
              )
            ) : activeItem.kind === 'uploaded-photo' && activeItem.imageUrl ? (
              <div className="aspect-[16/10] w-full bg-[#09150E]">
                <img
                  src={activeItem.imageUrl}
                  alt={activeItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="aspect-[16/10] w-full bg-[#0F2117]">
                <GalleryEditorialPlate
                  artworkId={activeItem.artworkId}
                  title={activeItem.title}
                  categoryLabel={activeItem.tabLabel}
                  minimal
                />
              </div>
            )}

            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 matte-blue-deep border-t border-[#F5F1E8]/10">
              {activeItem.caption ? (
                <p className="text-sm text-[#D5DDD7]">{activeItem.caption}</p>
              ) : (
                <div />
              )}
              {visibleItems.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + visibleItems.length) % visibleItems.length
                      )
                    }
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
                    aria-label="Previous item"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % visibleItems.length
                      )
                    }
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
                    aria-label="Next item"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
