import React, {useRef, useState} from 'react';
import {
  ArrowRight,
  Award,
  MapPin,
  Menu,
  Microscope,
  Upload,
  User,
  X,
} from 'lucide-react';
import {ClinicSiteConfig} from '../data/clinicData';
import {matchPhotoBackgroundToPage} from '../utils/matchPhotoBackground';
import {ClinicCrest} from './ClinicArtwork';
import {ProtectedPhotoOverlay} from './MediaProtection';

interface HeaderHeroProps {
  config: ClinicSiteConfig;
  onDoctorPhotoChange: (url: string | null) => void;
  canEditPhoto?: boolean;
  syncingPhoto?: boolean;
}

const NAV_LINKS = [
  {label: 'About', href: '#about'},
  {label: 'Services', href: '#services'},
  {label: 'Gallery', href: '#gallery'},
  {label: 'Contact', href: '#contact'},
];

const OVERVIEW_CARDS = [
  {
    title: 'About Dr. Bikash',
    subtitle: 'Experience and qualifications',
    href: '#about',
    icon: User,
  },
  {
    title: 'Specialist Services',
    subtitle: 'ENT and surgical expertise',
    href: '#services',
    icon: Microscope,
  },
  {
    title: 'Pioneering Work',
    subtitle: 'Surgical milestones in Pokhara',
    href: '#pioneering',
    icon: Award,
  },
  {
    title: 'Visit the Clinic',
    subtitle: 'Padmashree Hospital, Pokhara',
    href: '#contact',
    icon: MapPin,
  },
];

export function HeaderHero({
  config,
  onDoctorPhotoChange,
  canEditPhoto = false,
  syncingPhoto = false,
}: HeaderHeroProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [matchingPhoto, setMatchingPhoto] = useState(false);

  const activeAnnouncements = config.announcements.filter((a) => a.active);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMatchingPhoto(true);
    try {
      const matchedUrl = await matchPhotoBackgroundToPage(file);
      onDoctorPhotoChange(matchedUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onDoctorPhotoChange(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setMatchingPhoto(false);
    }
  };

  return (
    <>
      <section id="home" className="matte-forest text-[#F5F1E8]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-5 sm:pt-7 pb-6 sm:pb-8">
          {/* Top Compact Header Bar */}
          <header className="flex items-center justify-between gap-8 pb-5 border-b border-[#DFC388]/25">
            <a
              href="#home"
              className="flex flex-col leading-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DFC388]"
            >
              <span className="font-serif text-2xl sm:text-[28px] font-bold tracking-tight text-[#F5F1E8]">
                Dr. Bikash Gurung
              </span>
              <span className="mt-0.5 font-serif text-[17px] sm:text-[21px] font-semibold tracking-[0.02em] text-[#D5DDD7]">
                ENT &amp; Rhinoplasty Clinic
              </span>
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#E0E9E4]"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="py-1 whitespace-nowrap shrink-0 hover:text-[#DFC388] transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#DFC388]/30 text-[#E0E9E4] hover:text-white hover:border-[#DFC388]/60 transition-colors shrink-0"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </header>

          {menuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden py-4 border-b border-[#DFC388]/25 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-[#E0E9E4]"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="py-1.5 hover:text-[#DFC388] transition-colors whitespace-nowrap shrink-0"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          )}

          {activeAnnouncements.length > 0 && (
            <div className="py-2.5 border-b border-[#DFC388]/25 text-xs sm:text-sm text-[#E0E9E4] flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-center">
              {activeAnnouncements.map((item) => (
                <span key={item.id}>
                  <strong className="font-semibold text-[#DFC388]">
                    {item.title}:
                  </strong>{' '}
                  {item.message}
                </span>
              ))}
            </div>
          )}

          {/* Editorial 2-Column Hero Split */}
          <div className="py-10 sm:py-14 lg:py-16 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-center">
            <div className="flex flex-col justify-center">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight leading-[1.06] text-[#F5F1E8]">
                {config.heroTitle}
              </h1>

              {config.pioneeringStatements.length > 0 && (
                <div className="mt-5 rounded-xl matte-forest-mid border border-[#DFC388]/30 px-4 sm:px-5 py-3.5 sm:py-4 max-w-xl">
                  <ul className="space-y-2 text-sm sm:text-[15px] font-semibold text-[#F5F1E8]">
                    {config.pioneeringStatements.map((statement) => (
                      <li key={statement} className="flex items-start gap-2.5">
                        <Award
                          className="w-4 h-4 text-[#DFC388] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{statement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-5 text-[15px] sm:text-[17px] leading-relaxed text-[#CFD8D2] max-w-xl">
                {config.subspecialtiesLine}
              </p>

              <div className="mt-7">
                <a
                  href="#contact"
                  className="inline-flex w-full sm:w-auto sm:min-w-[260px] items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-sm sm:text-[15px] font-bold hover:bg-[#EBD29D] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="w-full max-w-md md:max-w-none mx-auto bg-transparent">
              {canEditPhoto && (
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  aria-label="Upload approved portrait photograph"
                />
              )}

              {config.doctorPhotoUrl ? (
                <div className="group relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-transparent border-none protected-media-stage">
                  <img
                    src={config.doctorPhotoUrl}
                    alt={`${config.surgeonName} — ${config.contact.clinicName}`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-cover object-top bg-transparent border-none protected-media"
                  />
                  <ProtectedPhotoOverlay />
                  {canEditPhoto && (
                    <button
                      type="button"
                      disabled={matchingPhoto || syncingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142A1E]/90 border border-[#DFC388]/40 text-xs font-medium text-[#F5F1E8] hover:text-white hover:border-[#DFC388] opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-100"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {matchingPhoto
                          ? 'Matching background...'
                          : syncingPhoto
                          ? 'Publishing...'
                          : 'Replace Photo'}
                      </span>
                    </button>
                  )}
                </div>
              ) : canEditPhoto ? (
                <button
                  type="button"
                  disabled={matchingPhoto || syncingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-[3/4] rounded-xl bg-transparent border border-dashed border-[#DFC388]/30 hover:border-[#DFC388]/60 hover:bg-[#193425]/45 transition-colors flex flex-col items-center justify-center text-center p-8 cursor-pointer"
                >
                  <ClinicCrest className="w-14 h-14" />
                  <p className="mt-5 font-serif text-xl font-semibold text-[#F5F1E8]">
                    {config.surgeonName}
                  </p>
                  <p className="mt-1.5 text-sm text-[#CFD8D2]">
                    {matchingPhoto
                      ? 'Matching photo background to page...'
                      : syncingPhoto
                      ? 'Publishing photo to live site...'
                      : 'Upload your portrait photograph'}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#DFC388]/50 text-xs font-semibold text-[#DFC388]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {matchingPhoto
                        ? 'Processing...'
                        : syncingPhoto
                        ? 'Publishing...'
                        : 'Choose Photo'}
                    </span>
                  </span>
                </button>
              ) : (
                <div className="w-full aspect-[3/4] rounded-xl matte-forest-mid border border-[#DFC388]/25 flex flex-col items-center justify-center text-center p-8">
                  <ClinicCrest className="w-14 h-14" />
                  <p className="mt-5 font-serif text-xl font-semibold text-[#F5F1E8]">
                    {config.surgeonName}
                  </p>
                  <p className="mt-1.5 text-xs tracking-[0.08em] uppercase text-[#CFD8D2]">
                    {config.surgeonTitle}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Hero Divider & Practice Strip */}
          <div className="pt-5 border-t border-[#DFC388]/25 text-center">
            <p className="text-[11px] sm:text-xs font-medium tracking-[0.16em] uppercase text-[#CFD8D2]">
              SPECIALIST CARE · ADVANCED SURGERY · COMPREHENSIVE ENT SERVICES
            </p>
          </div>
        </div>
      </section>

      {/* Below-the-Hero Light 2x2 Overview Strip */}
      <section
        aria-label="Practice overview"
        className="bg-[#FAF8F4] text-[#183D35] border-b border-[#183D35]/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {OVERVIEW_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <a
                  key={card.title}
                  href={card.href}
                  className="group rounded-xl bg-[#F3F2EE] hover:bg-[#EAE8E1] border border-[#183D35]/10 px-5 py-5 transition-colors flex flex-col items-start gap-2.5"
                >
                  <Icon
                    className="w-5 h-5 text-[#183D35] group-hover:text-[#0F2117] transition-colors"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-sans text-base sm:text-[17px] font-bold text-[#183D35]">
                      {card.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#56665E]">
                      {card.subtitle}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
