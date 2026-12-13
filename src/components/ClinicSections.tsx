import React from 'react';
import {Check} from 'lucide-react';
import {ClinicSiteConfig} from '../data/clinicData';
import {normalizeServiceSpacing} from '../utils/textSpacing';
import {ServiceLineIcon} from './ClinicArtwork';

export function ClinicSections({config}: {config: ClinicSiteConfig}) {
  return (
    <>
      {/* 1. About Dr Bikash Gurung */}
      <section id="about" className="py-14 sm:py-20 matte-blue border-b border-[#F5F1E8]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1E8] leading-tight">
                1. About Dr Bikash Gurung
              </h2>
              <div className="mt-4 h-[1px] w-16 bg-[#DFC388]/70" />
              <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[#D5DDD7]">
                {config.aboutIntro}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-8 pt-2 lg:pt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="border-t border-[#DFC388]/25 pt-5">
                  <h3 className="font-serif text-xl font-semibold text-[#F5F1E8]">
                    Qualifications
                  </h3>
                  <ul className="mt-3.5 space-y-2.5 text-sm text-[#D5DDD7]">
                    {config.qualifications.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#DFC388] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-[#DFC388]/25 pt-5">
                  <h3 className="font-serif text-xl font-semibold text-[#F5F1E8]">
                    Clinical Experience &amp; International Training
                  </h3>
                  <ul className="mt-3.5 space-y-2.5 text-sm text-[#D5DDD7]">
                    {config.experience.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#DFC388] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {config.pioneeringStatements.length > 0 && (
                <div
                  id="pioneering"
                  className="border-t border-[#DFC388]/25 pt-5 scroll-mt-20"
                >
                  <h3 className="font-serif text-xl font-semibold text-[#F5F1E8]">
                    Pioneering Work in Pokhara
                  </h3>
                  <ul className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-[#D5DDD7]">
                    {config.pioneeringStatements.map((statement) => (
                      <li
                        key={statement}
                        className="rounded-xl matte-blue-card border border-[#DFC388]/20 px-4 py-3 flex items-start gap-2.5"
                      >
                        <Check
                          className="w-4 h-4 text-[#DFC388] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{statement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Specialist Services */}
      <section id="services" className="py-14 sm:py-20 matte-forest-deep border-b border-[#F5F1E8]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F1E8]">
              2. Specialist Services
            </h2>
            <p className="mt-2.5 text-[15px] sm:text-base text-[#C4D0C8]">
              Specialist consultation, endoscopic diagnosis, and surgical treatment across
              Rhinoplasty, General &amp; Endoscopic ENT, Paediatric ENT, and Head &amp; Neck care.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 md:grid-cols-6 gap-5 sm:gap-6">
            {(() => {
              const isSmallBracketService = (service: ClinicSiteConfig['services'][number]) => {
                const idLower = service.id.toLowerCase();
                const titleLower = service.title.toLowerCase();
                return (
                  service.artworkId === 'otoplasty' ||
                  service.artworkId === 'paediatric' ||
                  service.artworkId === 'throat' ||
                  idLower.includes('otoplasty') ||
                  idLower.includes('paediatric') ||
                  idLower.includes('pediatric') ||
                  idLower.includes('throat') ||
                  titleLower.includes('otoplasty') ||
                  titleLower.includes('paediatric') ||
                  titleLower.includes('pediatric') ||
                  titleLower.includes('throat')
                );
              };

              const annotated = config.services.map((service) => {
                const isBulleted = service.summary.includes('#');
                const bulletPoints = isBulleted
                  ? service.summary
                      .split('#')
                      .map((point) => normalizeServiceSpacing(point))
                      .filter(Boolean)
                  : [];
                const cleanSummary = isBulleted
                  ? ''
                  : normalizeServiceSpacing(service.summary);
                const isSmallBracket = isSmallBracketService(service);
                const isCompact =
                  isSmallBracket ||
                  (isBulleted
                    ? bulletPoints.length <= 2 ||
                      (bulletPoints.length <= 3 && service.summary.length < 150)
                    : cleanSummary.length < 150);
                return {
                  service,
                  cleanTitle: normalizeServiceSpacing(service.title),
                  cleanSummary,
                  isBulleted,
                  bulletPoints,
                  isCompact,
                  isSmallBracket,
                };
              });

              const standardItems = annotated.filter((item) => !item.isSmallBracket);
              const smallItems = annotated.filter((item) => item.isSmallBracket);

              const layoutItems = [
                ...standardItems.map((item, idx) => {
                  const isOddTrailing =
                    standardItems.length % 2 === 1 && idx === standardItems.length - 1;
                  return {
                    ...item,
                    spanClass: isOddTrailing ? 'md:col-span-6' : 'md:col-span-3',
                    isFullRow: isOddTrailing,
                  };
                }),
                ...smallItems.map((item, idx) => {
                  const remainder = smallItems.length % 3;
                  let spanClass = 'md:col-span-2';
                  let isFullRow = false;
                  if (remainder === 1 && idx === smallItems.length - 1) {
                    spanClass = 'md:col-span-6';
                    isFullRow = true;
                  } else if (remainder === 2 && idx >= smallItems.length - 2) {
                    spanClass = 'md:col-span-3';
                  }
                  return {
                    ...item,
                    spanClass,
                    isFullRow,
                  };
                }),
              ];

              return layoutItems.map(
                ({
                  service,
                  cleanTitle,
                  cleanSummary,
                  isBulleted,
                  bulletPoints,
                  isCompact,
                  isSmallBracket,
                  spanClass,
                  isFullRow,
                }) => (
                  <article
                    key={service.id}
                    className={`rounded-2xl matte-forest-card border border-[#DFC388]/20 hover:border-[#DFC388]/45 transition-colors flex flex-col justify-between ${
                      isSmallBracket
                        ? 'p-4 sm:p-5'
                        : isCompact
                        ? 'p-5'
                        : 'p-6 sm:p-7'
                    } ${spanClass}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          className={`font-serif font-semibold text-[#F5F1E8] ${
                            isSmallBracket ? 'text-xl leading-snug' : 'text-2xl'
                          }`}
                        >
                          {cleanTitle}
                        </h3>
                        <ServiceLineIcon
                          id={service.artworkId}
                          className={
                            isSmallBracket
                              ? 'w-11 h-11 sm:w-12 sm:h-12 shrink-0 origin-right scale-125 pointer-events-none'
                              : 'w-14 h-14 sm:w-16 sm:h-16 shrink-0 origin-right scale-[1.25] sm:scale-[1.35] pointer-events-none'
                          }
                        />
                      </div>

                      {isBulleted ? (
                        <ul
                          className={`${
                            isSmallBracket || isCompact ? 'mt-2' : 'mt-3'
                          } ${
                            isSmallBracket ? 'text-[13px]' : 'text-sm'
                          } leading-relaxed text-[#C4D0C8] list-disc pl-5 marker:text-[#DFC388] ${
                            isFullRow
                              ? 'grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5'
                              : 'space-y-1'
                          }`}
                        >
                          {bulletPoints.map((point, pointIdx) => (
                            <li key={`${service.id}-pt-${pointIdx}`}>{point}</li>
                          ))}
                        </ul>
                      ) : (
                        <p
                          className={`${
                            isSmallBracket || isCompact ? 'mt-2' : 'mt-3'
                          } ${
                            isSmallBracket ? 'text-[13px]' : 'text-sm'
                          } leading-relaxed text-[#C4D0C8] ${
                            isFullRow ? 'max-w-3xl' : ''
                          }`}
                        >
                          {cleanSummary}
                        </p>
                      )}
                    </div>
                  </article>
                )
              );
            })()}
          </div>
        </div>
      </section>
    </>
  );
}
