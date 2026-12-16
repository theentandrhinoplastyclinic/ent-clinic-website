import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AnnouncementItem,
  ClinicSiteConfig,
  DEFAULT_CLINIC_CONFIG,
  EducationVideo,
  GALLERY_TABS,
  GalleryEntry,
  GallerySectionTab,
  ServiceItem,
} from '../data/clinicData';
import {
  OWNER_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';

const CLINIC_CONFIG_COLLECTION = 'clinic_config';
const CLINIC_CONFIG_DOC_ID = 'main';
const CLINIC_MEDIA_COLLECTION = 'clinic_media';
const PORTRAIT_DOC_ID = 'portrait';
const GALLERY_COLLECTION = 'gallery_items';

export interface CloudClinicState {
  hasCloudConfig: boolean;
  hasCloudPortrait: boolean;
  configFields?: Partial<ClinicSiteConfig>;
  hiddenDefaultGalleryIds: string[];
  portraitUrl?: string | null;
  portraitBgMatched?: boolean;
  cloudGalleryItems: GalleryEntry[];
}

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function clampRequiredStr(value: unknown, maxLen: number, fallback: string): string {
  const str = typeof value === 'string' ? value.trim() : '';
  const safe = str.length > 0 ? str : fallback;
  return safe.length > maxLen ? safe.slice(0, maxLen) : safe;
}

export function sanitizeValidDocId(rawId: string, prefix = 'item'): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `${prefix}-${Date.now()}`;
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function compressDataUrlToMaxLength(
  dataUrl: string,
  maxChars: number,
  preserveAlpha = false
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.length <= maxChars) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let scale = 1;
      const maxDim = 1100;
      if (Math.max(img.width, img.height) > maxDim) {
        scale = maxDim / Math.max(img.width, img.height);
      }

      const tryEncode = (
        targetScale: number,
        mime: 'image/webp' | 'image/jpeg',
        quality: number
      ): string => {
        const w = Math.max(120, Math.round(img.width * targetScale));
        const h = Math.max(120, Math.round(img.height * targetScale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return dataUrl;
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#142A1E';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL(mime, quality);
      };

      const preferredMime: 'image/webp' | 'image/jpeg' = preserveAlpha
        ? 'image/webp'
        : 'image/webp';
      const qualities = [0.84, 0.72, 0.6, 0.48, 0.36];

      let currentScale = scale;
      for (let round = 0; round < 5; round++) {
        for (const q of qualities) {
          const candidate = tryEncode(currentScale, preferredMime, q);
          if (candidate.startsWith(`data:${preferredMime}`) && candidate.length <= maxChars) {
            resolve(candidate);
            return;
          }
          if (!preserveAlpha) {
            const jpg = tryEncode(currentScale, 'image/jpeg', q);
            if (jpg.length <= maxChars) {
              resolve(jpg);
              return;
            }
          }
        }
        currentScale *= 0.82;
      }

      // Final tight fallback
      const fallbackMime = preserveAlpha ? 'image/webp' : 'image/jpeg';
      const tight = tryEncode(0.45, fallbackMime, 0.32);
      resolve(tight.length <= maxChars ? tight : tryEncode(0.32, 'image/jpeg', 0.3));
    };
    img.onerror = () => resolve(dataUrl.slice(0, maxChars));
    img.src = dataUrl;
  });
}

function sanitizeClinicConfigPayload(
  config: ClinicSiteConfig,
  hiddenDefaultGalleryIds: string[],
  uid: string
) {
  const safeServices: ServiceItem[] = (config.services || [])
    .slice(0, 30)
    .map((s) => ({
      id: clampRequiredStr(s.id, 100, `service-${Date.now()}`),
      title: clampRequiredStr(s.title, 160, 'ENT Service'),
      summary: clampStr(s.summary, 1500),
      highlights: Array.isArray(s.highlights)
        ? s.highlights.slice(0, 10).map((h) => clampStr(h, 200))
        : [],
      artworkId: s.artworkId || 'general-ent',
    }));

  const safeSections: GallerySectionTab[] = (
    config.gallerySections && config.gallerySections.length > 0
      ? config.gallerySections
      : GALLERY_TABS
  )
    .slice(0, 20)
    .map((sec) => ({
      id: clampRequiredStr(sec.id, 100, 'section'),
      label: clampRequiredStr(sec.label, 100, 'Gallery'),
      builtIn: Boolean(sec.builtIn),
    }));

  const safeVideos: EducationVideo[] = (config.educationVideos || [])
    .slice(0, 30)
    .map((v) => ({
      id: clampRequiredStr(v.id, 100, `edu-${Date.now()}`),
      topicArea: clampStr(v.topicArea, 120),
      title: clampRequiredStr(v.title, 200, 'Patient Education'),
      summary: clampStr(v.summary, 600),
      ...(v.tiktokVideoId ? {tiktokVideoId: clampStr(v.tiktokVideoId, 64)} : {}),
      ...(v.tiktokUrl ? {tiktokUrl: clampStr(v.tiktokUrl, 500)} : {}),
    }));

  const safeAnnouncements: AnnouncementItem[] = (config.announcements || [])
    .slice(0, 20)
    .map((a) => ({
      id: clampRequiredStr(a.id, 100, `ann-${Date.now()}`),
      title: clampRequiredStr(a.title, 200, 'Notice'),
      message: clampStr(a.message, 600),
      active: Boolean(a.active),
    }));

  const contact = config.contact || DEFAULT_CLINIC_CONFIG.contact;

  return {
    heroTitle: clampRequiredStr(
      config.heroTitle,
      200,
      DEFAULT_CLINIC_CONFIG.heroTitle
    ),
    surgeonName: clampRequiredStr(
      config.surgeonName,
      160,
      DEFAULT_CLINIC_CONFIG.surgeonName
    ),
    surgeonTitle: clampRequiredStr(
      config.surgeonTitle,
      160,
      DEFAULT_CLINIC_CONFIG.surgeonTitle
    ),
    pioneeringStatements: (config.pioneeringStatements || [])
      .slice(0, 10)
      .map((s) => clampStr(s, 250))
      .filter(Boolean),
    subspecialtiesLine: clampStr(config.subspecialtiesLine, 250),
    aboutIntro: clampRequiredStr(
      config.aboutIntro,
      2000,
      DEFAULT_CLINIC_CONFIG.aboutIntro
    ),
    qualifications: (config.qualifications || [])
      .slice(0, 20)
      .map((s) => clampStr(s, 250))
      .filter(Boolean),
    experience: (config.experience || [])
      .slice(0, 20)
      .map((s) => clampStr(s, 300))
      .filter(Boolean),
    services: safeServices,
    gallerySections: safeSections,
    educationVideos: safeVideos,
    announcements: safeAnnouncements,
    hiddenDefaultGalleryIds: hiddenDefaultGalleryIds
      .slice(0, 10)
      .map((id) => clampStr(id, 128))
      .filter(Boolean),
    contact: {
      clinicName: clampStr(contact.clinicName, 200, DEFAULT_CLINIC_CONFIG.contact.clinicName),
      address: clampStr(contact.address, 300, DEFAULT_CLINIC_CONFIG.contact.address),
      opdHours: clampStr(contact.opdHours, 300, DEFAULT_CLINIC_CONFIG.contact.opdHours),
      phoneDisplay: clampStr(contact.phoneDisplay, 64),
      phoneHref: clampStr(contact.phoneHref, 64),
      secondaryPhoneDisplay: clampStr(contact.secondaryPhoneDisplay, 64),
      secondaryPhoneHref: clampStr(contact.secondaryPhoneHref, 64),
      whatsappNumber: clampStr(contact.whatsappNumber, 64),
      email: clampStr(contact.email, 254),
      googleMapsUrl: clampStr(contact.googleMapsUrl, 500),
      tiktokHandle: clampStr(contact.tiktokHandle, 100),
      tiktokUrl: clampStr(contact.tiktokUrl, 500),
    },
    updatedBy: uid,
  };
}

export async function saveClinicConfigToCloud(
  config: ClinicSiteConfig,
  hiddenDefaultGalleryIds: string[]
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Google owner sign-in is required to sync changes publicly.');
  }
  const path = `${CLINIC_CONFIG_COLLECTION}/${CLINIC_CONFIG_DOC_ID}`;
  const docRef = doc(db, CLINIC_CONFIG_COLLECTION, CLINIC_CONFIG_DOC_ID);
  const payload = sanitizeClinicConfigPayload(config, hiddenDefaultGalleryIds, uid);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDoctorPortraitToCloud(
  imageUrl: string | null,
  bgMatched: boolean
): Promise<string | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Google owner sign-in is required to sync the portrait publicly.');
  }
  const path = `${CLINIC_MEDIA_COLLECTION}/${PORTRAIT_DOC_ID}`;
  const docRef = doc(db, CLINIC_MEDIA_COLLECTION, PORTRAIT_DOC_ID);

  let safeImageUrl = '';
  if (imageUrl) {
    safeImageUrl = imageUrl.startsWith('data:image/')
      ? await compressDataUrlToMaxLength(imageUrl, 800_000, true)
      : clampStr(imageUrl, 850_000);
  }

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        imageUrl: safeImageUrl,
        bgMatched: Boolean(bgMatched),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        imageUrl: safeImageUrl,
        bgMatched: Boolean(bgMatched),
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return safeImageUrl || null;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGalleryItemToCloud(
  entry: GalleryEntry,
  sortOrder = Date.now()
): Promise<GalleryEntry> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Google owner sign-in is required to sync gallery photos publicly.');
  }
  const safeId = sanitizeValidDocId(entry.id, 'gal');
  const path = `${GALLERY_COLLECTION}/${safeId}`;
  const docRef = doc(db, GALLERY_COLLECTION, safeId);

  const safeImageUrl = entry.imageUrl
    ? await compressDataUrlToMaxLength(entry.imageUrl, 420_000, false)
    : '';
  const safeBeforeUrl = entry.beforeImageUrl
    ? await compressDataUrlToMaxLength(entry.beforeImageUrl, 320_000, false)
    : '';
  const safeAfterUrl = entry.afterImageUrl
    ? await compressDataUrlToMaxLength(entry.afterImageUrl, 320_000, false)
    : '';

  const basePayload = {
    id: safeId,
    tab: clampRequiredStr(entry.tab, 100, 'rhinoplasty'),
    tabLabel: clampRequiredStr(entry.tabLabel, 100, 'Rhinoplasty'),
    title: clampRequiredStr(entry.title, 200, 'Clinic Case'),
    caption: clampStr(entry.caption, 1000),
    kind: entry.kind,
    imageUrl: safeImageUrl,
    beforeImageUrl: safeBeforeUrl,
    afterImageUrl: safeAfterUrl,
    tiktokVideoId: clampStr(entry.tiktokVideoId, 64),
    artworkId: clampStr(entry.artworkId, 32),
    isPublic: true,
    sortOrder,
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        tab: basePayload.tab,
        tabLabel: basePayload.tabLabel,
        title: basePayload.title,
        caption: basePayload.caption,
        kind: basePayload.kind,
        imageUrl: basePayload.imageUrl,
        beforeImageUrl: basePayload.beforeImageUrl,
        afterImageUrl: basePayload.afterImageUrl,
        tiktokVideoId: basePayload.tiktokVideoId,
        artworkId: basePayload.artworkId,
        isPublic: true,
        sortOrder: basePayload.sortOrder,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...basePayload,
        authorId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: safeId,
      tab: basePayload.tab,
      tabLabel: basePayload.tabLabel,
      title: basePayload.title,
      caption: basePayload.caption,
      kind: basePayload.kind,
      ...(safeImageUrl ? {imageUrl: safeImageUrl} : {}),
      ...(safeBeforeUrl ? {beforeImageUrl: safeBeforeUrl} : {}),
      ...(safeAfterUrl ? {afterImageUrl: safeAfterUrl} : {}),
      ...(basePayload.tiktokVideoId ? {tiktokVideoId: basePayload.tiktokVideoId} : {}),
      ...(basePayload.artworkId
        ? {artworkId: basePayload.artworkId as GalleryEntry['artworkId']}
        : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGalleryItemFromCloud(itemId: string): Promise<void> {
  const safeId = sanitizeValidDocId(itemId, 'gal');
  const path = `${GALLERY_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, GALLERY_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetClinicCloudToDefaults(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  await saveClinicConfigToCloud(DEFAULT_CLINIC_CONFIG, []);
  await saveDoctorPortraitToCloud(
    DEFAULT_CLINIC_CONFIG.doctorPhotoUrl,
    Boolean(DEFAULT_CLINIC_CONFIG.doctorPhotoBgMatched)
  );
  try {
    const q = query(
      collection(db, GALLERY_COLLECTION),
      where('isPublic', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, GALLERY_COLLECTION);
  }
}

export function mergeCloudStateWithConfig(
  baseConfig: ClinicSiteConfig,
  cloud: CloudClinicState
): ClinicSiteConfig {
  const mergedGallery: GalleryEntry[] = (() => {
    const cloudIds = new Set(cloud.cloudGalleryItems.map((i) => i.id));
    const hiddenIds = new Set(cloud.hiddenDefaultGalleryIds);
    const remainingDefaults = DEFAULT_CLINIC_CONFIG.gallery.filter(
      (item) => !cloudIds.has(item.id) && !hiddenIds.has(item.id)
    );
    if (cloud.cloudGalleryItems.length > 0 || cloud.hasCloudConfig) {
      return [...cloud.cloudGalleryItems, ...remainingDefaults];
    }
    return baseConfig.gallery;
  })();

  return {
    ...baseConfig,
    ...(cloud.configFields || {}),
    contact: cloud.configFields?.contact
      ? {...DEFAULT_CLINIC_CONFIG.contact, ...cloud.configFields.contact}
      : baseConfig.contact,
    doctorPhotoUrl: cloud.hasCloudPortrait
      ? cloud.portraitUrl ?? null
      : baseConfig.doctorPhotoUrl,
    doctorPhotoBgMatched: cloud.hasCloudPortrait
      ? Boolean(cloud.portraitBgMatched)
      : baseConfig.doctorPhotoBgMatched,
    gallery: mergedGallery,
  };
}

export function subscribePublicClinicData(
  onChange: (state: CloudClinicState) => void
): () => void {
  const state: CloudClinicState = {
    hasCloudConfig: false,
    hasCloudPortrait: false,
    hiddenDefaultGalleryIds: [],
    cloudGalleryItems: [],
  };

  const emit = () => {
    onChange({
      ...state,
      hiddenDefaultGalleryIds: [...state.hiddenDefaultGalleryIds],
      cloudGalleryItems: [...state.cloudGalleryItems],
    });
  };

  const configPath = `${CLINIC_CONFIG_COLLECTION}/${CLINIC_CONFIG_DOC_ID}`;
  const unsubConfig = onSnapshot(
    doc(db, CLINIC_CONFIG_COLLECTION, CLINIC_CONFIG_DOC_ID),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Record<string, unknown>;
        state.hasCloudConfig = true;
        state.hiddenDefaultGalleryIds = Array.isArray(data.hiddenDefaultGalleryIds)
          ? (data.hiddenDefaultGalleryIds as string[])
          : [];
        state.configFields = {
          heroTitle: data.heroTitle as string,
          surgeonName: data.surgeonName as string,
          surgeonTitle: data.surgeonTitle as string,
          pioneeringStatements: Array.isArray(data.pioneeringStatements)
            ? (data.pioneeringStatements as string[])
            : DEFAULT_CLINIC_CONFIG.pioneeringStatements,
          subspecialtiesLine: data.subspecialtiesLine as string,
          aboutIntro: data.aboutIntro as string,
          qualifications: Array.isArray(data.qualifications)
            ? (data.qualifications as string[])
            : DEFAULT_CLINIC_CONFIG.qualifications,
          experience: Array.isArray(data.experience)
            ? (data.experience as string[])
            : DEFAULT_CLINIC_CONFIG.experience,
          services: Array.isArray(data.services)
            ? (data.services as ServiceItem[])
            : DEFAULT_CLINIC_CONFIG.services,
          gallerySections: Array.isArray(data.gallerySections)
            ? (data.gallerySections as GallerySectionTab[])
            : DEFAULT_CLINIC_CONFIG.gallerySections,
          educationVideos: Array.isArray(data.educationVideos)
            ? (data.educationVideos as EducationVideo[])
            : DEFAULT_CLINIC_CONFIG.educationVideos,
          announcements: Array.isArray(data.announcements)
            ? (data.announcements as AnnouncementItem[])
            : DEFAULT_CLINIC_CONFIG.announcements,
          contact:
            data.contact && typeof data.contact === 'object'
              ? (data.contact as ClinicSiteConfig['contact'])
              : DEFAULT_CLINIC_CONFIG.contact,
        };
      } else {
        state.hasCloudConfig = false;
        state.configFields = undefined;
        state.hiddenDefaultGalleryIds = [];
      }
      emit();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, configPath);
    }
  );

  const portraitPath = `${CLINIC_MEDIA_COLLECTION}/${PORTRAIT_DOC_ID}`;
  const unsubPortrait = onSnapshot(
    doc(db, CLINIC_MEDIA_COLLECTION, PORTRAIT_DOC_ID),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as {imageUrl?: string; bgMatched?: boolean};
        state.hasCloudPortrait = true;
        state.portraitUrl = data.imageUrl ? data.imageUrl : null;
        state.portraitBgMatched = Boolean(data.bgMatched);
      } else {
        state.hasCloudPortrait = false;
        state.portraitUrl = undefined;
        state.portraitBgMatched = undefined;
      }
      emit();
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, portraitPath);
    }
  );

  const galleryQuery = query(
    collection(db, GALLERY_COLLECTION),
    where('isPublic', '==', true),
    limit(50)
  );
  const unsubGallery = onSnapshot(
    galleryQuery,
    (snap) => {
      const docsWithSort = snap.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const entry: GalleryEntry = {
          id: (d.id as string) || docSnap.id,
          tab: (d.tab as string) || 'rhinoplasty',
          tabLabel: (d.tabLabel as string) || 'Rhinoplasty',
          title: (d.title as string) || 'Clinic Case',
          caption: (d.caption as string) || '',
          kind: (d.kind as GalleryEntry['kind']) || 'uploaded-photo',
          ...(d.imageUrl ? {imageUrl: d.imageUrl as string} : {}),
          ...(d.beforeImageUrl ? {beforeImageUrl: d.beforeImageUrl as string} : {}),
          ...(d.afterImageUrl ? {afterImageUrl: d.afterImageUrl as string} : {}),
          ...(d.tiktokVideoId ? {tiktokVideoId: d.tiktokVideoId as string} : {}),
          ...(d.artworkId ? {artworkId: d.artworkId as GalleryEntry['artworkId']} : {}),
        };
        const sortOrder = typeof d.sortOrder === 'number' ? d.sortOrder : 0;
        return {entry, sortOrder};
      });

      docsWithSort.sort((a, b) => b.sortOrder - a.sortOrder);
      state.cloudGalleryItems = docsWithSort.map((item) => item.entry);
      emit();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, GALLERY_COLLECTION);
    }
  );

  return () => {
    unsubConfig();
    unsubPortrait();
    unsubGallery();
  };
}
