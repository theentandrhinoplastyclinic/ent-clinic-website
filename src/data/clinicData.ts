export interface ServiceItem {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
  artworkId:
    | 'ear'
    | 'sinus'
    | 'rhinoplasty'
    | 'throat'
    | 'paediatric'
    | 'neck'
    | 'otoplasty'
    | 'general-ent'
    | 'endoscope';
}

export type GalleryTabId = string;

export interface GallerySectionTab {
  id: string;
  label: string;
  builtIn?: boolean;
}

export interface GalleryEntry {
  id: string;
  tab: GalleryTabId;
  tabLabel: string;
  title: string;
  caption: string;
  kind: 'editorial-plate' | 'uploaded-photo' | 'before-after' | 'tiktok-video';
  imageUrl?: string;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  tiktokVideoId?: string;
  artworkId?: 'rhinoplasty' | 'ent' | 'clinical';
}

export interface EducationVideo {
  id: string;
  topicArea: string;
  title: string;
  summary: string;
  tiktokVideoId?: string;
  tiktokUrl?: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  active: boolean;
}

export interface ClinicSiteConfig {
  servicesOrderVersion?: number;
  generalEntIconMigrated?: boolean;
  generalEntIconMigratedV2?: boolean;
  endoscopeIconMigrated?: boolean;
  rhinoplastyGalleryMinimalMigrated?: boolean;
  galleryAllMinimalMigrated?: boolean;
  opdGallerySectionMigrated?: boolean;
  rhinoplastyCopyMigrated?: boolean;
  heroTitleRestoredMigrated?: boolean;
  editorialHeroV1Migrated?: boolean;
  pioneeringHighlightMigrated?: boolean;
  aboutSince2022Migrated?: boolean;
  aboutAssistantProfMigrated?: boolean;
  masterClinicDefaultsV1Migrated?: boolean;
  doctorPhotoBgMatched?: boolean;
  adminPasscodeHash?: string;
  heroTitle: string;
  surgeonName: string;
  surgeonTitle: string;
  pioneeringStatements: string[];
  subspecialtiesLine: string;
  doctorPhotoUrl: string | null;
  aboutIntro: string;
  qualifications: string[];
  experience: string[];
  services: ServiceItem[];
  gallerySections: GallerySectionTab[];
  gallery: GalleryEntry[];
  educationVideos: EducationVideo[];
  announcements: AnnouncementItem[];
  contact: {
    clinicName: string;
    address: string;
    opdHours: string;
    phoneDisplay: string;
    phoneHref: string;
    secondaryPhoneDisplay: string;
    secondaryPhoneHref: string;
    whatsappNumber: string;
    email: string;
    googleMapsUrl: string;
    tiktokHandle: string;
    tiktokUrl: string;
  };
}

export const GALLERY_TABS: GallerySectionTab[] = [
  {id: 'rhinoplasty', label: 'Rhinoplasty', builtIn: true},
  {id: 'surgical-cases', label: 'Surgical cases', builtIn: true},
  {id: 'opd-photos', label: 'OPD Photos', builtIn: false},
  {id: 'videos', label: 'Videos', builtIn: true},
];

export const DEFAULT_CLINIC_CONFIG: ClinicSiteConfig = {
  servicesOrderVersion: 2,
  doctorPhotoBgMatched: true,
  masterClinicDefaultsV1Migrated: true,
  heroTitle: 'Advanced ENT Care. Surgical Excellence.',
  surgeonName: 'Assistant Professor Dr Bikash Gurung',
  surgeonTitle: 'SPECIALIST ENT & HEAD AND NECK SURGEON',
  pioneeringStatements: [
    'First to start Rhinoplasty in Pokhara',
    'First to start Endoscopic ear and nose major surgeries in Pokhara',
    'First to start major head and neck surgeries in Pokhara',
  ],
  subspecialtiesLine: 'Rhinoplasty · Endoscopic Ear & Nose Surgery · Head & Neck Surgery',
  doctorPhotoUrl: '/assets/doctor-portrait.webp',
  aboutIntro:
    'Assistant Professor Dr Bikash Gurung has led The ENT & Rhinoplasty Clinic at Padmashree Hospital in Pokhara since 2022, providing specialist ENT consultation, primary and revision rhinoplasty, endoscopic ear and sinus surgery, and comprehensive head and neck care for adult and paediatric patients.',
  qualifications: [
    'MBBS',
    'MS Otorhinolaryngology – Head and Neck Surgery',
    'MRCS (ENT), Royal College of Surgeons of England',
  ],
  experience: [
    'Assistant Professor at Pokhara Academy of Health Sciences',
    'Consultant ENT and Head & Neck Surgeon at Padmashree Hospital & Allied Sciences',
    'ENT observership, EKHUFT, UK (2024)',
    'Maxillofacial and Head & Neck Surgery observership, EKHUFT, UK(2025)',
  ],
  services: [
    {
      id: 'rhinoplasty',
      title: 'Rhinoplasty',
      summary:
        '#Primary Rhinoplasty-nose reshaping #Revision Rhinoplasty–to improve previous result\n#Septorhinoplasty–Nasal and septal correction\n#Tip Plasty–Tip refinement\n#Hump reduction\n#Corrective rhinoplasty-Crooked or Post-traumatic nose\n#Augmentation rhinoplasty for saddle/depressed nose\n#Ethnic Rhinoplasty',
      highlights: ['Primary & revision rhinoplasty', 'Septorhinoplasty', 'Functional nasal surgery'],
      artworkId: 'rhinoplasty',
    },
    {
      id: 'head-neck',
      title: 'Head & Neck',
      summary:
        '#Surgery for thyroid diseases & cancer #Surgery for salivary gland (parotid, submandibular)conditions & cancer\n#Head and neck cancer surgery with neck dissection\n#Tonsillectomy and adenoidectomy #Surgical management of obstructive sleep apnea(snoring)\n#Neck lumps(lymph nodes,cysts, lymphangioma,etc) surgery',
      highlights: [
        'Thyroid disorders & surgery',
        'Parotid & salivary glands',
        'Head & neck tumors and cancers',
      ],
      artworkId: 'neck',
    },
    {
      id: 'otoplasty-pinnaplasty',
      title: 'Otoplasty / Pinnaplasty',
      summary:
        'Reconstructive and aesthetic ear surgery including prominent ear correction, ear lobe repair, and congenital ear deformity care.',
      highlights: [
        'Correction of prominent ears',
        'Ear lobe repair',
        'Congenital ear deformity assessment +/- repair',
      ],
      artworkId: 'otoplasty',
    },
    {
      id: 'ear-hearing',
      title: 'Ear & Hearing',
      summary:
        '#Myringoplasty-Surgical repair of ear drum perforation\n#Tympanoplasty-Reconstruction of the eardrum and middle ear \n#Ossiculoplasty-Reconstruction of ear ossicles /ear bones\n#Mastoidectomy-Surgery for diseases involving the mastoid bone #Stapedotomy-Surgery for otosclerosis #Grommet insertion-Ventilation tube insertion for middle ear\n#Cholesteatoma surgery',
      highlights: [
        'Ear examination & endoscopy',
        'Hearing assessment',
        'Eardrum, middle ear & mastoid surgery',
      ],
      artworkId: 'ear',
    },
    {
      id: 'paediatric-ent',
      title: 'Paediatric ENT',
      summary:
        'Dedicated care for childhood tonsil and adenoid problems, ear disorders, and breathing issues.',
      highlights: ['Tonsil & adenoid care', 'Paediatric ear disorders', 'Airway & breathing care'],
      artworkId: 'paediatric',
    },
    {
      id: 'nose-sinus',
      title: 'Nose & Sinus',
      summary:
        '#Rhinoplasty-to change shape or size of nose\n#Septoplasty-to correct deviated nasal septum\n#FESS-Endoscopic surgery for sinus diseases/polyps #DCR-Surgery to treat nasolacrimal duct obstruction #Septal perforation repair #Endoscopic surgery for major nose bleeding\n#nosal bone fracture reduction',
      highlights: ['Allergic rhinitis & sinusitis', 'Nasal obstruction', 'Endoscopic sinus surgery'],
      artworkId: 'sinus',
    },
    {
      id: 'throat-voice',
      title: 'Throat & Voice',
      summary:
        'Endoscopic evaluation and specialist management of throat, tonsil, swallowing, and voice conditions.',
      highlights: ['Laryngeal & throat assessment', 'Voice & airway evaluation', 'Tonsil conditions'],
      artworkId: 'throat',
    },
    {
      id: 'ent-medical-management-1797011638683',
      title: 'ENT Medical management',
      summary:
        '#EarInfections #HearingLoss #Tinnitus #EarDischarge #ENT admission #hearing assessment #EarWax #NasalAllergy #Sinusitis #NoseBleed #Tonsillitis #Adenoids #VoiceDisorders #Vertigo #PaediatricENT #Snoring #SleepApnoea #NeckLumps #ThyroidDisorders #SalivaryGlandDisorders #Nasopharyngolaryngoscopy(NPL)',
      highlights: [],
      artworkId: 'general-ent',
    },
    {
      id: 'endoscopic-scarless-ent-surgery-1797012028984',
      title: 'Endoscopic scarless ENT surgery',
      summary:
        '#Major Ear Surgeries and Laryngeal Procedures #Skull Base Surgery #CSF Leak Repair #Choanal Atresia Repair #Adenoidectomy #Nasopharyngeal Mass Excision #Sinus Surgery (FESS) #Nasal Polyp Removal #Septoplasty #Turbinate Reduction #DCR #Major Surgery of nasal masses(cancer, papilloma, angiofibroma)',
      highlights: [],
      artworkId: 'endoscope',
    },
  ],
  gallerySections: GALLERY_TABS,
  gallery: [
    {
      id: 'gal-rhinoplasty-1',
      tab: 'rhinoplasty',
      tabLabel: 'Rhinoplasty',
      title: 'Rhinoplasty',
      caption: '',
      kind: 'editorial-plate',
      artworkId: 'rhinoplasty',
    },
    {
      id: 'gal-surgical-1',
      tab: 'surgical-cases',
      tabLabel: 'Surgical cases',
      title: 'Surgical cases',
      caption: '',
      kind: 'editorial-plate',
      artworkId: 'ent',
    },
    {
      id: 'gal-videos-1',
      tab: 'videos',
      tabLabel: 'Videos',
      title: 'Videos',
      caption: '',
      kind: 'editorial-plate',
      artworkId: 'clinical',
    },
  ],
  educationVideos: [
    {
      id: 'edu-1',
      topicArea: 'Rhinoplasty',
      title: 'Understanding Functional & Aesthetic Septorhinoplasty',
      summary:
        'How nasal airway function and balanced structural contour are evaluated together before surgery.',
    },
    {
      id: 'edu-2',
      topicArea: 'Nose & Sinus',
      title: 'Allergic Rhinitis, Sinusitis & Endoscopic Assessment',
      summary:
        'When persistent nasal blockage or sinus pressure benefits from endoscopic examination.',
    },
    {
      id: 'edu-3',
      topicArea: 'Ear & Paediatric ENT',
      title: 'Ear Care, Tonsils & Childhood Breathing Awareness',
      summary:
        'Practical guidance for patients and parents on ear protection, hearing checks, and airway symptoms.',
    },
  ],
  announcements: [],
  contact: {
    clinicName: 'Dr Bikash Gurung ENT & Rhinoplasty Clinic',
    address: 'Padmashree Hospital, New Road, Pokhara, Nepal',
    opdHours: 'Contact hospital reception for current OPD consultation schedule',
    phoneDisplay: '061-590162',
    phoneHref: 'tel:+97761590162',
    secondaryPhoneDisplay: '061-590163',
    secondaryPhoneHref: 'tel:+97761590163',
    whatsappNumber: '+9779828072200',
    email: 'the.ent.and.rhinoplasty.clinic@gmail.com',
    googleMapsUrl: 'https://maps.app.goo.gl/G7G4zWp294bHd8Pe7',
    tiktokHandle: '@ent_surgeon_in_pokhara',
    tiktokUrl: 'https://www.tiktok.com/@ent_surgeon_in_pokhara',
  },
};

const STORAGE_KEY = 'ent_rhinoplasty_pokhara_config_v2';

const LEGACY_DEFAULT_EXPERIENCE = [
  'Consultant ENT and Head & Neck Surgeon with clinical experience in Nepal',
  'ENT observership experience in the UK',
  'Maxillofacial and Head & Neck Surgery observership experience in the UK',
];

const LEGACY_DEFAULT_SERVICE_SUMMARIES = new Set([
  'Primary and revision rhinoplasty, functional septorhinoplasty, crooked or post-traumatic nasal correction, and structural airway reconstruction.',
  'Primary and revision rhinoplasty, septorhinoplasty, and functional reconstructive nasal surgery.',
  'Surgical care for thyroid disorders, parotid and salivary gland conditions, and head and neck tumours.',
  'Reconstructive and aesthetic ear surgery including prominent ear correction, ear lobe repair, and congenital ear deformity care.',
  'Ear endoscopy, hearing evaluation, eardrum repair, and middle-ear & mastoid surgery.',
  'Dedicated care for childhood tonsil and adenoid problems, ear disorders, and breathing issues.',
  'Targeted care for allergic rhinitis, sinusitis, nasal obstruction, and endoscopic sinus surgery.',
  'Endoscopic evaluation and specialist management of throat, tonsil, swallowing, and voice conditions.',
]);

export function loadClinicConfig(): ClinicSiteConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CLINIC_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ClinicSiteConfig>;
    return {
      ...DEFAULT_CLINIC_CONFIG,
      ...parsed,
      doctorPhotoUrl: parsed.doctorPhotoUrl || DEFAULT_CLINIC_CONFIG.doctorPhotoUrl,
      doctorPhotoBgMatched: parsed.doctorPhotoUrl
        ? parsed.doctorPhotoBgMatched ?? true
        : true,
      heroTitle:
        !parsed.editorialHeroV1Migrated &&
        (!parsed.heroTitle ||
          parsed.heroTitle === 'Complete ENT Care in Pokhara' ||
          parsed.heroTitle === 'Complete ENT & Rhinoplasty Care in Pokhara')
          ? DEFAULT_CLINIC_CONFIG.heroTitle
          : parsed.heroTitle ?? DEFAULT_CLINIC_CONFIG.heroTitle,
      surgeonTitle:
        !parsed.editorialHeroV1Migrated &&
        (!parsed.surgeonTitle ||
          parsed.surgeonTitle === 'ENT & Head and Neck Surgeon')
          ? DEFAULT_CLINIC_CONFIG.surgeonTitle
          : parsed.surgeonTitle ?? DEFAULT_CLINIC_CONFIG.surgeonTitle,
      subspecialtiesLine:
        !parsed.editorialHeroV1Migrated &&
        (!parsed.subspecialtiesLine ||
          parsed.subspecialtiesLine ===
            'Rhinoplasty · Head & Neck Surgery · Endoscopic Surgery')
          ? DEFAULT_CLINIC_CONFIG.subspecialtiesLine
          : parsed.subspecialtiesLine ?? DEFAULT_CLINIC_CONFIG.subspecialtiesLine,
      aboutIntro:
        !parsed.aboutAssistantProfMigrated &&
        (!parsed.aboutIntro ||
          parsed.aboutIntro ===
            'Dr Bikash Gurung leads The ENT & Rhinoplasty Clinic at Padmashree Hospital in Pokhara, providing specialist ENT consultation, endoscopic diagnosis, and medical and surgical care for adult and paediatric patients.' ||
          parsed.aboutIntro ===
            'Dr Bikash Gurung leads The ENT & Rhinoplasty Clinic at Padmashree Hospital in Pokhara, providing specialist ENT consultation, primary and revision rhinoplasty, endoscopic ear and sinus surgery, and comprehensive head and neck care for adult and paediatric patients.' ||
          parsed.aboutIntro ===
            'Dr Bikash Gurung has led The ENT & Rhinoplasty Clinic at Padmashree Hospital in Pokhara since 2022, providing specialist ENT consultation, primary and revision rhinoplasty, endoscopic ear and sinus surgery, and comprehensive head and neck care for adult and paediatric patients.')
          ? DEFAULT_CLINIC_CONFIG.aboutIntro
          : parsed.aboutIntro ?? DEFAULT_CLINIC_CONFIG.aboutIntro,
      surgeonName:
        !parsed.surgeonName || parsed.surgeonName === 'Dr Bikash Gurung'
          ? DEFAULT_CLINIC_CONFIG.surgeonName
          : parsed.surgeonName,
      experience: (() => {
        if (!Array.isArray(parsed.experience) || parsed.experience.length === 0) {
          return DEFAULT_CLINIC_CONFIG.experience;
        }
        if (
          !parsed.masterClinicDefaultsV1Migrated &&
          parsed.experience.length === LEGACY_DEFAULT_EXPERIENCE.length &&
          parsed.experience.every((item, idx) => item === LEGACY_DEFAULT_EXPERIENCE[idx])
        ) {
          return DEFAULT_CLINIC_CONFIG.experience;
        }
        return parsed.experience;
      })(),
      pioneeringStatements: (() => {
        const defaultOld = [
          'First to start rhinoplasty in Pokhara',
          'First to start endoscopic ear and nose major surgeries in Pokhara',
          'First to start major head and neck surgeries in Pokhara',
        ];
        if (!Array.isArray(parsed.pioneeringStatements) || parsed.pioneeringStatements.length === 0) {
          return DEFAULT_CLINIC_CONFIG.pioneeringStatements;
        }
        if (
          !parsed.pioneeringHighlightMigrated &&
          parsed.pioneeringStatements.length === defaultOld.length &&
          parsed.pioneeringStatements.every((s, idx) => s === defaultOld[idx])
        ) {
          return DEFAULT_CLINIC_CONFIG.pioneeringStatements;
        }
        return parsed.pioneeringStatements;
      })(),
      contact: {
        ...DEFAULT_CLINIC_CONFIG.contact,
        ...(parsed.contact ?? {}),
        clinicName:
          !parsed.masterClinicDefaultsV1Migrated &&
          (!parsed.contact?.clinicName ||
            parsed.contact.clinicName === 'The ENT & Rhinoplasty Clinic')
            ? DEFAULT_CLINIC_CONFIG.contact.clinicName
            : parsed.contact?.clinicName || DEFAULT_CLINIC_CONFIG.contact.clinicName,
        whatsappNumber:
          !parsed.masterClinicDefaultsV1Migrated && !parsed.contact?.whatsappNumber
            ? DEFAULT_CLINIC_CONFIG.contact.whatsappNumber
            : parsed.contact?.whatsappNumber ?? DEFAULT_CLINIC_CONFIG.contact.whatsappNumber,
      },
      services: (() => {
        if (!Array.isArray(parsed.services) || parsed.services.length === 0) {
          return DEFAULT_CLINIC_CONFIG.services;
        }
        if (
          !parsed.masterClinicDefaultsV1Migrated &&
          parsed.services.length <= 7 &&
          parsed.services.every((s) => LEGACY_DEFAULT_SERVICE_SUMMARIES.has(s.summary))
        ) {
          return DEFAULT_CLINIC_CONFIG.services;
        }
        const ordered =
          parsed.servicesOrderVersion === 2
            ? parsed.services
            : (() => {
                const byId = new Map<string, ServiceItem>();
                for (const item of parsed.services) {
                  if (item && item.id) {
                    byId.set(item.id, item);
                  }
                }
                const merged = DEFAULT_CLINIC_CONFIG.services.map(
                  (defItem) => byId.get(defItem.id) ?? defItem
                );
                const extras = parsed.services.filter(
                  (s) => !DEFAULT_CLINIC_CONFIG.services.some((d) => d.id === s.id)
                );
                return [...merged, ...extras];
              })();
        let migrated = ordered;
        if (!parsed.generalEntIconMigratedV2) {
          migrated = migrated.map((s, idx) =>
            idx === 7 ? {...s, artworkId: 'general-ent'} : s
          );
        }
        if (!parsed.endoscopeIconMigrated) {
          migrated = migrated.map((s, idx) =>
            idx === 8 ? {...s, artworkId: 'endoscope'} : s
          );
        }
        if (!parsed.rhinoplastyCopyMigrated) {
          migrated = migrated.map((s) =>
            s.id === 'rhinoplasty' &&
            s.summary ===
              'Primary and revision rhinoplasty, septorhinoplasty, and functional reconstructive nasal surgery.'
              ? {...s, summary: DEFAULT_CLINIC_CONFIG.services[0].summary}
              : s
          );
        }
        return migrated;
      })(),
      servicesOrderVersion: 2,
      generalEntIconMigrated: true,
      generalEntIconMigratedV2: true,
      endoscopeIconMigrated: true,
      rhinoplastyGalleryMinimalMigrated: true,
      galleryAllMinimalMigrated: true,
      opdGallerySectionMigrated: true,
      rhinoplastyCopyMigrated: true,
      heroTitleRestoredMigrated: true,
      editorialHeroV1Migrated: true,
      pioneeringHighlightMigrated: true,
      aboutSince2022Migrated: true,
      aboutAssistantProfMigrated: true,
      masterClinicDefaultsV1Migrated: true,
      gallerySections: (() => {
        if (!Array.isArray(parsed.gallerySections) || parsed.gallerySections.length === 0) {
          return DEFAULT_CLINIC_CONFIG.gallerySections;
        }
        if (parsed.opdGallerySectionMigrated) {
          return parsed.gallerySections;
        }
        const hasOpd = parsed.gallerySections.some(
          (s) =>
            s.id === 'opd-photos' ||
            s.label.trim().toLowerCase().includes('opd')
        );
        if (hasOpd) {
          return parsed.gallerySections;
        }
        const opdSection: GallerySectionTab = {
          id: 'opd-photos',
          label: 'OPD Photos',
          builtIn: false,
        };
        const videosIdx = parsed.gallerySections.findIndex((s) => s.id === 'videos');
        return videosIdx >= 0
          ? [
              ...parsed.gallerySections.slice(0, videosIdx),
              opdSection,
              ...parsed.gallerySections.slice(videosIdx),
            ]
          : [...parsed.gallerySections, opdSection];
      })(),
      gallery: (() => {
        if (!Array.isArray(parsed.gallery) || parsed.gallery.length === 0) {
          return DEFAULT_CLINIC_CONFIG.gallery;
        }
        if (parsed.galleryAllMinimalMigrated) {
          return parsed.gallery;
        }
        return parsed.gallery.map((item) => {
          if (
            item.id === 'gal-rhinoplasty-1' &&
            item.title === 'Functional & Aesthetic Septorhinoplasty'
          ) {
            return {...item, title: 'Rhinoplasty', caption: ''};
          }
          if (
            item.id === 'gal-surgical-1' &&
            item.title === 'Endoscopic Sinus & Ear Microsurgery'
          ) {
            return {...item, title: 'Surgical cases', caption: ''};
          }
          if (
            item.id === 'gal-videos-1' &&
            item.title === 'Surgical & Clinical Walkthroughs'
          ) {
            return {...item, title: 'Videos', caption: ''};
          }
          return item;
        });
      })(),
      educationVideos:
        Array.isArray(parsed.educationVideos) && parsed.educationVideos.length > 0
          ? parsed.educationVideos
          : DEFAULT_CLINIC_CONFIG.educationVideos,
      announcements: Array.isArray(parsed.announcements)
        ? parsed.announcements
        : DEFAULT_CLINIC_CONFIG.announcements,
    };
  } catch {
    return DEFAULT_CLINIC_CONFIG;
  }
}

export function saveClinicConfig(config: ClinicSiteConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetClinicConfig(): ClinicSiteConfig {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_CLINIC_CONFIG;
}

export function extractTikTokVideoId(input: string): string | null {
  const trimmed = input.trim();
  const match = trimmed.match(/\/video\/(\d+)/);
  if (match && match[1]) return match[1];
  if (/^\d{10,25}$/.test(trimmed)) return trimmed;
  return null;
}

export function normalizeWhatsappDigits(input: string): string {
  let digits = input.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (/^9[78]\d{8}$/.test(digits)) {
    return `977${digits}`;
  }
  if (/^09[78]\d{8}$/.test(digits)) {
    return `977${digits.slice(1)}`;
  }
  return digits;
}

export function serializeClinicMasterBackup(config: ClinicSiteConfig): string {
  return JSON.stringify(
    {
      backupVersion: 1,
      clinic: config.contact.clinicName || DEFAULT_CLINIC_CONFIG.contact.clinicName,
      exportedAt: new Date().toISOString(),
      config,
    },
    null,
    2
  );
}

export function parseClinicMasterBackup(rawJson: string): ClinicSiteConfig {
  const parsed = JSON.parse(rawJson) as Record<string, unknown>;
  const candidate =
    parsed && typeof parsed === 'object' && parsed.config && typeof parsed.config === 'object'
      ? (parsed.config as Partial<ClinicSiteConfig>)
      : (parsed as Partial<ClinicSiteConfig>);

  if (!candidate || typeof candidate !== 'object' || !candidate.contact || !Array.isArray(candidate.services)) {
    throw new Error('Invalid clinic master backup file');
  }

  return {
    ...DEFAULT_CLINIC_CONFIG,
    ...candidate,
    doctorPhotoUrl: candidate.doctorPhotoUrl || DEFAULT_CLINIC_CONFIG.doctorPhotoUrl,
    masterClinicDefaultsV1Migrated: true,
    contact: {
      ...DEFAULT_CLINIC_CONFIG.contact,
      ...candidate.contact,
    },
    pioneeringStatements: Array.isArray(candidate.pioneeringStatements)
      ? candidate.pioneeringStatements
      : DEFAULT_CLINIC_CONFIG.pioneeringStatements,
    qualifications: Array.isArray(candidate.qualifications)
      ? candidate.qualifications
      : DEFAULT_CLINIC_CONFIG.qualifications,
    experience: Array.isArray(candidate.experience)
      ? candidate.experience
      : DEFAULT_CLINIC_CONFIG.experience,
    services: candidate.services.length > 0 ? candidate.services : DEFAULT_CLINIC_CONFIG.services,
    gallerySections:
      Array.isArray(candidate.gallerySections) && candidate.gallerySections.length > 0
        ? candidate.gallerySections
        : DEFAULT_CLINIC_CONFIG.gallerySections,
    gallery: Array.isArray(candidate.gallery) ? candidate.gallery : DEFAULT_CLINIC_CONFIG.gallery,
    educationVideos: Array.isArray(candidate.educationVideos)
      ? candidate.educationVideos
      : DEFAULT_CLINIC_CONFIG.educationVideos,
    announcements: Array.isArray(candidate.announcements)
      ? candidate.announcements
      : DEFAULT_CLINIC_CONFIG.announcements,
  };
}
