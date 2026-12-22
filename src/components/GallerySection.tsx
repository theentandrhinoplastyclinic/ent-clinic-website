import React, {useEffect, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  FolderOpen,
  Maximize2,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  ClinicSiteConfig,
  GALLERY_TABS,
  GalleryEntry,
  GalleryTabId,
} from '../data/clinicData';
import {GalleryEditorialPlate} from './ClinicArtwork';
import {ProtectedPhotoOverlay} from './MediaProtection';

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

  const visibleGallerySections = gallerySections.filter(
    (tab) =>
      tab.id === activeTab ||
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
    gallerySections.some((s) => s.id === activeTab)
      ? activeTab
      : 'all';

  const activeSectionLabel =
    effectiveActiveTab === 'before-after'
      ? 'Before & After'
      : visibleGallerySections.find((s) => s.id === effectiveActiveTab)?.label ??
        gallerySections.find((s) => s.id === effectiveActiveTab)?.label ??
        'Gallery';

  const folderEntries: GalleryEntry[] = (() => {
    const folders: GalleryEntry[] = [];
    const seenTabs = new Set<string>();

    for (const section of gallerySections) {
      const existingPlate = config.gallery.find(
        (item) => item.tab === section.id && item.kind === 'editorial-plate'
      );
      const hasRealItems = config.gallery.some(
        (item) => item.tab === section.id && item.kind !== 'editorial-plate'
      );
      if (existingPlate || hasRealItems) {
        seenTabs.add(section.id);
        folders.push(
          existingPlate
            ? {
                ...existingPlate,
                tabLabel: section.label,
                title: section.label,
              }
            : {
                id: `folder-${section.id}`,
                tab: section.id,
                tabLabel: section.label,
                title: section.label,
                caption: '',
                kind: 'editorial-plate',
                artworkId: section.id === 'videos' ? 'clinical' : 'rhinoplasty',
              }
        );
      }
    }

    for (const item of config.gallery) {
      if (!seenTabs.has(item.tab)) {
        seenTabs.add(item.tab);
        folders.push({
          id: `folder-${item.tab}`,
          tab: item.tab,
          tabLabel: item.tabLabel,
          title: item.tabLabel,
          caption: '',
          kind: 'editorial-plate',
          artworkId: item.tab === 'videos' ? 'clinical' : 'rhinoplasty',
        });
      }
    }

    return folders;
  })();

  const visibleItems =
    effectiveActiveTab === 'all'
      ? folderEntries
      : effectiveActiveTab === 'before-after'
      ? config.gallery.filter((item) => item.kind === 'before-after')
      : config.gallery.filter(
          (item) => item.tab === effectiveActiveTab && item.kind !== 'editorial-plate'
        );

  const lightboxEligibleIndices = visibleItems
    .map((item, idx) => (item.kind !== 'editorial-plate' ? idx : -1))
    .filter((idx) => idx !== -1);

  const stepLightbox = (direction: 1 | -1) => {
    setLightboxIndex((prev) => {
      if (prev === null || lightboxEligibleIndices.length === 0) return prev;
      const pos = lightboxEligibleIndices.indexOf(prev);
      if (pos === -1) return lightboxEligibleIndices[0];
      const nextPos =
        (pos + direction + lightboxEligibleIndices.length) %
        lightboxEligibleIndices.length;
      return lightboxEligibleIndices[nextPos];
    });
  };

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
        stepLightbox(1);
      }
      if (e.key === 'ArrowLeft') {
        stepLightbox(-1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, lightboxEligibleIndices]);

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

        {effectiveActiveTab !== 'all' && (
          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setLightboxIndex(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.06em] uppercase text-[#DFC388] hover:text-[#F5F1E8] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              All Albums
            </button>
            <span className="text-xs text-[#C4D0C8]">
              {visibleItems.length}{' '}
              {effectiveActiveTab === 'videos'
                ? visibleItems.length === 1
                  ? 'video'
                  : 'videos'
                : visibleItems.length === 1
                ? 'item'
                : 'items'}
            </span>
          </div>
        )}

        {visibleItems.length === 0 ? (
          <div className="mt-6 rounded-2xl matte-blue-card border border-[#DFC388]/20 p-8 text-center">
            <p className="font-serif text-xl font-semibold text-[#F5F1E8]">
              No {activeSectionLabel} cases added yet
            </p>
            <p className="mt-2 text-sm text-[#C4D0C8]">
              Consented clinical photographs and educational media for this section will be added soon.
            </p>
            {effectiveActiveTab !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('all');
                  setLightboxIndex(null);
                }}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DFC388]/35 text-xs font-semibold text-[#DFC388] hover:bg-[#1D3A2A] transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to All Albums
              </button>
            )}
          </div>
        ) : (
          <div
            className={
              effectiveActiveTab === 'all'
                ? 'mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5'
                : 'mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
          >
            {visibleItems.map((item, idx) => {
              const isAlbumFolder = item.kind === 'editorial-plate';
              const folderItems = isAlbumFolder
                ? config.gallery.filter(
                    (g) => g.tab === item.tab && g.kind !== 'editorial-plate'
                  )
                : [];
              const isVideoFolder = item.tab === 'videos';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isAlbumFolder) {
                      setActiveTab(item.tab);
                      setLightboxIndex(null);
                    } else {
                      setLightboxIndex(idx);
                    }
                  }}
                  aria-label={isAlbumFolder ? `Open ${item.title} folder` : item.title}
                  className="group text-left rounded-2xl overflow-hidden matte-blue-card border border-[#DFC388]/20 hover:border-[#DFC388]/45 transition-colors"
                >
                  <div
                    className={`relative w-full overflow-hidden bg-[#0E1B2A] ${
                      isAlbumFolder ? 'aspect-[16/10]' : 'aspect-[4/3] protected-media-stage'
                    }`}
                  >
                    {item.kind === 'before-after' &&
                    item.beforeImageUrl &&
                    item.afterImageUrl ? (
                      <div className="w-full h-full grid grid-cols-2 gap-[1px] bg-[#DFC388]/30">
                        <div className="relative w-full h-full overflow-hidden bg-[#0F2117] protected-media-stage">
                          <img
                            src={item.beforeImageUrl}
                            alt={`${item.title} — Before`}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] protected-media"
                          />
                          <ProtectedPhotoOverlay watermarked />
                          <span className="absolute top-2.5 left-2.5 z-[3] px-2 py-0.5 rounded bg-[#0B1710]/85 text-[#F5F1E8] text-[10px] font-semibold tracking-[0.08em] uppercase">
                            Before
                          </span>
                        </div>
                        <div className="relative w-full h-full overflow-hidden bg-[#0F2117] protected-media-stage">
                          <img
                            src={item.afterImageUrl}
                            alt={`${item.title} — After`}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] protected-media"
                          />
                          <ProtectedPhotoOverlay watermarked />
                          <span className="absolute top-2.5 right-2.5 z-[3] px-2 py-0.5 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/30 text-[#DFC388] text-[10px] font-semibold tracking-[0.08em] uppercase">
                            After
                          </span>
                        </div>
                      </div>
                    ) : item.kind === 'uploaded-photo' && item.imageUrl ? (
                      <>
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] protected-media"
                        />
                        <ProtectedPhotoOverlay watermarked />
                      </>
                    ) : item.kind === 'tiktok-video' ? (
                      <div className="relative w-full h-full matte-forest-deep flex flex-col items-center justify-center p-6 text-center">
                        <span className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#0B1710]/85 border border-[#DFC388]/40 text-[#DFC388] transition-transform duration-300 group-hover:scale-105">
                          <Play className="w-6 h-6 fill-current" aria-hidden="true" />
                        </span>
                        <span className="mt-3 text-xs font-semibold tracking-[0.08em] uppercase text-[#DFC388]">
                          Watch Video
                        </span>
                        <span className="mt-1 text-xs text-[#C4D0C8] line-clamp-1">
                          {item.title}
                        </span>
                      </div>
                    ) : (
                      <GalleryEditorialPlate
                        artworkId={item.artworkId}
                        title={item.title}
                        categoryLabel={item.tabLabel}
                        previewItems={folderItems}
                        isVideoAlbum={isVideoFolder}
                      />
                    )}
                    <span
                      className={`absolute inline-flex items-center justify-center rounded-lg bg-[#0F2117]/85 border border-[#DFC388]/30 transition-opacity ${
                        isAlbumFolder
                          ? 'bottom-2.5 right-2.5 w-7 h-7 opacity-85 group-hover:opacity-100 text-[#DFC388]'
                          : 'bottom-3 right-3 w-9 h-9 text-[#F5F1E8] opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isAlbumFolder ? (
                        <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : item.kind === 'tiktok-video' ? (
                        <Play className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Maximize2 className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>

                  <div className={isAlbumFolder ? 'p-3.5 sm:p-4' : 'p-5'}>
                    {(item.title.trim().toLowerCase() !== item.tabLabel.trim().toLowerCase() ||
                      item.kind === 'before-after') && (
                      <p className="text-xs font-medium text-[#DFC388]">
                        {item.tabLabel}
                        {item.kind === 'before-after' ? ' · Before & After' : ''}
                      </p>
                    )}
                    <h3
                      className={`mt-0.5 font-serif font-semibold text-[#F5F1E8] ${
                        isAlbumFolder ? 'text-base sm:text-lg' : 'text-xl mt-1'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {item.caption ? (
                      <p className="mt-1 text-xs sm:text-sm text-[#C4D0C8] line-clamp-2">
                        {item.caption}
                      </p>
                    ) : isAlbumFolder ? (
                      <p className="mt-1 text-xs text-[#C4D0C8]">
                        {folderItems.length > 0
                          ? `${folderItems.length} ${
                              isVideoFolder
                                ? folderItems.length === 1
                                  ? 'video'
                                  : 'videos'
                                : folderItems.length === 1
                                ? 'photo'
                                : 'photos'
                            } · Explore`
                          : 'Explore folder'}
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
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
                  <div className="relative aspect-[4/3] w-full bg-[#09150E] protected-media-stage">
                    <img
                      src={activeItem.beforeImageUrl}
                      alt={`${activeItem.title} — Before`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain protected-media"
                    />
                    <ProtectedPhotoOverlay watermarked />
                    <span className="absolute top-3 left-3 z-[3] px-2.5 py-1 rounded bg-[#0F2117]/90 border border-[#F5F1E8]/20 text-[#F5F1E8] text-[11px] font-semibold tracking-[0.08em] uppercase">
                      Before
                    </span>
                  </div>
                  <div className="relative aspect-[4/3] w-full bg-[#09150E] protected-media-stage">
                    <img
                      src={activeItem.afterImageUrl}
                      alt={`${activeItem.title} — After`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain protected-media"
                    />
                    <ProtectedPhotoOverlay watermarked />
                    <span className="absolute top-3 left-3 z-[3] px-2.5 py-1 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/40 text-[#DFC388] text-[11px] font-semibold tracking-[0.08em] uppercase">
                      After
                    </span>
                  </div>
                </div>
              ) : baViewMode === 'slider' ? (
                <div className="relative aspect-[16/10] w-full bg-[#09150E] select-none overflow-hidden protected-media-stage">
                  <img
                    src={activeItem.afterImageUrl}
                    alt={`${activeItem.title} — After`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none protected-media"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{clipPath: `inset(0 ${100 - sliderPercent}% 0 0)`}}
                  >
                    <img
                      src={activeItem.beforeImageUrl}
                      alt={`${activeItem.title} — Before`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain protected-media"
                    />
                  </div>
                  <ProtectedPhotoOverlay watermarked />
                  <div
                    className="absolute inset-y-0 z-[3] w-0.5 bg-[#DFC388] pointer-events-none"
                    style={{left: `${sliderPercent}%`}}
                  >
                    <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-md bg-[#0F2117] border border-[#DFC388] flex items-center justify-center text-[#DFC388]">
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <span className="absolute top-3 left-3 z-[3] px-2.5 py-1 rounded bg-[#0F2117]/90 border border-[#F5F1E8]/20 text-[#F5F1E8] text-[11px] font-semibold tracking-[0.08em] uppercase pointer-events-none">
                    Before
                  </span>
                  <span className="absolute top-3 right-3 z-[3] px-2.5 py-1 rounded bg-[#1D3A2A]/95 border border-[#DFC388]/40 text-[#DFC388] text-[11px] font-semibold tracking-[0.08em] uppercase pointer-events-none">
                    After
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPercent}
                    onChange={(e) => setSliderPercent(Number(e.target.value))}
                    aria-label="Compare Before and After photographs"
                    className="absolute inset-0 z-[4] w-full h-full opacity-0 cursor-ew-resize"
                  />
                </div>
              ) : (
                <div className="relative aspect-[16/10] w-full bg-[#09150E] protected-media-stage">
                  <img
                    src={
                      baViewMode === 'before'
                        ? activeItem.beforeImageUrl
                        : activeItem.afterImageUrl
                    }
                    alt={`${activeItem.title} — ${baViewMode === 'before' ? 'Before' : 'After'}`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain protected-media"
                  />
                  <ProtectedPhotoOverlay watermarked />
                  <span
                    className={`absolute top-3 left-3 z-[3] px-2.5 py-1 rounded text-[11px] font-semibold tracking-[0.08em] uppercase ${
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
              <div className="relative aspect-[16/10] w-full bg-[#09150E] protected-media-stage">
                <img
                  src={activeItem.imageUrl}
                  alt={activeItem.title}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain protected-media"
                />
                <ProtectedPhotoOverlay watermarked />
              </div>
            ) : (
              <div className="aspect-[16/10] w-full bg-[#0F2117]">
                <GalleryEditorialPlate
                  artworkId={activeItem.artworkId}
                  title={activeItem.title}
                  categoryLabel={activeItem.tabLabel}
                  previewItems={config.gallery.filter(
                    (g) => g.tab === activeItem.tab && g.kind !== 'editorial-plate'
                  )}
                  isVideoAlbum={activeItem.tab === 'videos'}
                />
              </div>
            )}

            <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 matte-blue-deep border-t border-[#F5F1E8]/10">
              {activeItem.caption ? (
                <p className="text-sm text-[#D5DDD7]">{activeItem.caption}</p>
              ) : (
                <div />
              )}
              {lightboxEligibleIndices.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
                    aria-label="Previous item"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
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
