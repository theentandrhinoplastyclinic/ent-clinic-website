import React, {useRef, useState} from 'react';
import {
  EmailAuthProvider,
  linkWithCredential,
  sendPasswordResetEmail,
  updatePassword,
} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Cloud,
  Crop,
  Download,
  Globe,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ClinicSiteConfig,
  GALLERY_TABS,
  GalleryEntry,
  GalleryTabId,
  ServiceItem,
  extractTikTokVideoId,
  normalizeWhatsappDigits,
  parseClinicMasterBackup,
  serializeClinicMasterBackup,
} from '../data/clinicData';
import {OWNER_ADMIN_EMAIL, auth} from '../firebase';
import {matchPhotoBackgroundToPage} from '../utils/matchPhotoBackground';
import {CropAspectOption, PhotoCropModal} from './PhotoCropModal';

const SERVICE_ICON_OPTIONS: {value: ServiceItem['artworkId']; label: string}[] = [
  {value: 'general-ent', label: 'Mixed General ENT (Otoscope & Stethoscope)'},
  {value: 'endoscope', label: 'Endoscope & Monitor (Endoscopic ENT)'},
  {value: 'rhinoplasty', label: 'Nasal Profile (Rhinoplasty)'},
  {value: 'neck', label: 'Head & Neck (Front & Thyroid)'},
  {value: 'otoplasty', label: 'Ear Contour (Otoplasty)'},
  {value: 'ear', label: 'Ear & Hearing'},
  {value: 'paediatric', label: 'Baby / Paediatric ENT'},
  {value: 'sinus', label: 'Nose & Sinus Diagram'},
  {value: 'throat', label: 'Larynx / Throat & Voice'},
];

type AdminTab =
  | 'profile'
  | 'services'
  | 'photographs'
  | 'videos'
  | 'announcements'
  | 'contact';

interface AdminDashboardProps {
  config: ClinicSiteConfig;
  initialTab?: AdminTab;
  onUpdate: (next: ClinicSiteConfig) => void;
  onReset: () => void;
  onClose: () => void;
  onLockSession?: () => void;
  isCloudAdmin?: boolean;
  cloudAccountEmail?: string | null;
  cloudSyncStatus?: 'idle' | 'saving' | 'saved' | 'error';
  cloudSyncError?: string | null;
  onConnectGoogle?: () => Promise<void>;
  onUploadDoctorPortrait?: (url: string | null, bgMatched: boolean) => Promise<void>;
  onSaveGalleryItem?: (item: GalleryEntry) => Promise<void>;
  onDeleteGalleryItem?: (itemId: string) => Promise<void>;
  onSyncNow?: () => Promise<void>;
  onRestoreBackup?: (restored: ClinicSiteConfig) => Promise<void>;
}

type PhotoUploadFormat = 'before-after' | 'single';

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        if (img.width <= maxDim && img.height <= maxDim && file.size <= 600_000) {
          resolve(raw);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  config,
  initialTab = 'profile',
  onUpdate,
  onReset,
  onClose,
  onLockSession,
  isCloudAdmin = false,
  cloudAccountEmail = null,
  cloudSyncStatus = 'idle',
  cloudSyncError = null,
  onConnectGoogle,
  onUploadDoctorPortrait,
  onSaveGalleryItem,
  onDeleteGalleryItem,
  onSyncNow,
  onRestoreBackup,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [portraitFeedback, setPortraitFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryFeedback, setGalleryFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [passcodeSuccess, setPasscodeSuccess] = useState<string | null>(null);
  const [savingPasscode, setSavingPasscode] = useState(false);
  const [sendingResetEmail, setSendingResetEmail] = useState(false);

  const doctorPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const galleryPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const beforePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const afterPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  // Photograph upload form state
  const [photoFormat, setPhotoFormat] = useState<PhotoUploadFormat>('before-after');
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoTab, setPhotoTab] = useState<GalleryTabId>('rhinoplasty');
  const [singleImageUrl, setSingleImageUrl] = useState<string | null>(null);
  const [beforeImageUrl, setBeforeImageUrl] = useState<string | null>(null);
  const [afterImageUrl, setAfterImageUrl] = useState<string | null>(null);
  const [photoConsentChecked, setPhotoConsentChecked] = useState(false);
  const [cropModalState, setCropModalState] = useState<{
    target: 'single' | 'before' | 'after' | 'portrait';
    imageSrc: string;
    title: string;
    defaultAspect: CropAspectOption;
  } | null>(null);

  // New gallery section form state
  const [newSectionLabel, setNewSectionLabel] = useState('');
  const [isAddingPhotoSection, setIsAddingPhotoSection] = useState(false);
  const [inlinePhotoSectionLabel, setInlinePhotoSectionLabel] = useState('');
  const [isAddingVideoSection, setIsAddingVideoSection] = useState(false);
  const [inlineVideoSectionLabel, setInlineVideoSectionLabel] = useState('');

  // Video add form state
  const [videoTab, setVideoTab] = useState<GalleryTabId>('videos');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');

  // Add new service form state
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceSummary, setNewServiceSummary] = useState('');
  const [newServiceIcon, setNewServiceIcon] =
    useState<ServiceItem['artworkId']>('general-ent');

  const gallerySections =
    config.gallerySections && config.gallerySections.length > 0
      ? config.gallerySections
      : GALLERY_TABS;
  const photoSections = gallerySections.filter((s) => s.id !== 'videos');
  const effectivePhotoTab = photoSections.some((s) => s.id === photoTab)
    ? photoTab
    : photoSections[0]?.id ?? 'rhinoplasty';
  const effectiveVideoTab = gallerySections.some((s) => s.id === videoTab)
    ? videoTab
    : 'videos';

  const flashSaved = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(null), 2500);
  };

  const handleDoctorPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPortrait(true);
    setPortraitFeedback(null);

    let processedUrl: string;
    let bgMatched = false;
    try {
      processedUrl = await matchPhotoBackgroundToPage(file);
      bgMatched = true;
    } catch {
      try {
        processedUrl = await readImageAsDataUrl(file);
      } catch (readErr) {
        setUploadingPortrait(false);
        setPortraitFeedback({
          type: 'error',
          text:
            readErr instanceof Error
              ? readErr.message
              : 'Could not read the selected image file.',
        });
        return;
      }
    }

    try {
      if (onUploadDoctorPortrait) {
        await onUploadDoctorPortrait(processedUrl, bgMatched);
      } else {
        onUpdate({
          ...config,
          doctorPhotoUrl: processedUrl,
          doctorPhotoBgMatched: bgMatched,
        });
      }
      const okMsg = isCloudAdmin
        ? 'Doctor photograph published to live website.'
        : 'Doctor photograph updated.';
      setPortraitFeedback({type: 'success', text: okMsg});
      flashSaved(okMsg);
    } catch (uploadErr) {
      const errMsg =
        uploadErr instanceof Error
          ? uploadErr.message
          : 'Unable to publish doctor photograph.';
      setPortraitFeedback({type: 'error', text: errMsg});
    } finally {
      setUploadingPortrait(false);
    }
  };

  const handleSinglePhotoFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setSingleImageUrl(dataUrl);
      if (!photoTitle.trim()) {
        const derivedTitle = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        if (derivedTitle) setPhotoTitle(derivedTitle);
      }
      setGalleryFeedback(null);
      setCropModalState({
        target: 'single',
        imageSrc: dataUrl,
        title: 'Edit Photograph (Optional)',
        defaultAspect: 'free',
      });
    } catch {
      setGalleryFeedback({
        type: 'error',
        text: 'Could not read the selected image file.',
      });
    }
  };

  const handleAddSinglePhotoCase = async () => {
    if (!singleImageUrl || !photoConsentChecked) return;
    setUploadingGallery(true);
    setGalleryFeedback(null);
    try {
      const tabObj =
        photoSections.find((t) => t.id === effectivePhotoTab) ??
        photoSections[0] ??
        gallerySections[0];
      const cleanTitle = photoTitle.trim() || `${tabObj.label} Case`;
      const newEntry: GalleryEntry = {
        id: `photo-${Date.now()}`,
        tab: tabObj.id,
        tabLabel: tabObj.label,
        title: cleanTitle,
        caption: photoCaption.trim(),
        kind: 'uploaded-photo',
        imageUrl: singleImageUrl,
      };
      if (onSaveGalleryItem) {
        await onSaveGalleryItem(newEntry);
      } else {
        onUpdate({
          ...config,
          gallery: [newEntry, ...config.gallery],
        });
      }
      setPhotoTitle('');
      setPhotoCaption('');
      setSingleImageUrl(null);
      setPhotoConsentChecked(false);
      const okMsg = isCloudAdmin
        ? 'Consented photograph published live to gallery.'
        : 'Consented photograph added to gallery.';
      setGalleryFeedback({type: 'success', text: okMsg});
      flashSaved(okMsg);
    } catch (err) {
      setGalleryFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to upload gallery photograph.',
      });
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleBeforeAfterFileSelect = async (
    side: 'before' | 'after',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      if (side === 'before') {
        setBeforeImageUrl(dataUrl);
      } else {
        setAfterImageUrl(dataUrl);
      }
      setGalleryFeedback(null);
      setCropModalState({
        target: side,
        imageSrc: dataUrl,
        title:
          side === 'before'
            ? 'Edit Before Photograph (Optional)'
            : 'Edit After Photograph (Optional)',
        defaultAspect: 'free',
      });
    } catch {
      setGalleryFeedback({
        type: 'error',
        text: 'Could not read the selected image file.',
      });
    }
  };

  const handleAddBeforeAfterCase = async () => {
    if (!beforeImageUrl || !afterImageUrl || !photoConsentChecked) return;
    setUploadingGallery(true);
    setGalleryFeedback(null);
    const tabObj =
      photoSections.find((t) => t.id === effectivePhotoTab) ??
      photoSections[0] ??
      gallerySections[0];
    const cleanTitle = photoTitle.trim() || `${tabObj.label} Before & After`;
    const newEntry: GalleryEntry = {
      id: `ba-${Date.now()}`,
      tab: tabObj.id,
      tabLabel: tabObj.label,
      title: cleanTitle,
      caption: photoCaption.trim(),
      kind: 'before-after',
      beforeImageUrl,
      afterImageUrl,
    };
    try {
      if (onSaveGalleryItem) {
        await onSaveGalleryItem(newEntry);
      } else {
        onUpdate({
          ...config,
          gallery: [newEntry, ...config.gallery],
        });
      }
      setPhotoTitle('');
      setPhotoCaption('');
      setBeforeImageUrl(null);
      setAfterImageUrl(null);
      setPhotoConsentChecked(false);
      const okMsg = isCloudAdmin
        ? 'Before & After pair published live to gallery.'
        : 'Before & After pair added to gallery.';
      setGalleryFeedback({type: 'success', text: okMsg});
      flashSaved(okMsg);
    } catch (err) {
      setGalleryFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to publish Before & After pair.',
      });
    } finally {
      setUploadingGallery(false);
    }
  };

  const createGallerySection = (
    rawLabel: string,
    selectTarget: 'photo' | 'video' = 'photo'
  ): boolean => {
    const cleanLabel = rawLabel.trim();
    if (!cleanLabel) return false;
    const existing = gallerySections.find(
      (s) => s.label.trim().toLowerCase() === cleanLabel.toLowerCase()
    );
    if (existing) {
      if (selectTarget === 'video') {
        setVideoTab(existing.id);
      } else if (existing.id !== 'videos') {
        setPhotoTab(existing.id);
      }
      flashSaved(`Selected existing section "${existing.label}".`);
      return true;
    }
    const slugBase = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `${slugBase || 'section'}-${Date.now()}`;
    const videosIndex = gallerySections.findIndex((s) => s.id === 'videos');
    const nextSection = {id, label: cleanLabel, builtIn: false};
    const nextSections =
      videosIndex >= 0
        ? [
            ...gallerySections.slice(0, videosIndex),
            nextSection,
            ...gallerySections.slice(videosIndex),
          ]
        : [...gallerySections, nextSection];
    onUpdate({...config, gallerySections: nextSections});
    if (selectTarget === 'video') {
      setVideoTab(id);
    } else {
      setPhotoTab(id);
    }
    flashSaved(`Added gallery section "${cleanLabel}".`);
    return true;
  };

  const handleAddGallerySection = (e: React.FormEvent) => {
    e.preventDefault();
    if (createGallerySection(newSectionLabel, 'photo')) {
      setNewSectionLabel('');
    }
  };

  const handleMoveGalleryItemSection = (itemId: string, nextSectionId: string) => {
    const target = gallerySections.find((s) => s.id === nextSectionId);
    if (!target) return;
    const existingItem = config.gallery.find((item) => item.id === itemId);
    if (existingItem && onSaveGalleryItem) {
      void onSaveGalleryItem({
        ...existingItem,
        tab: target.id,
        tabLabel: target.label,
      });
    } else {
      onUpdate({
        ...config,
        gallery: config.gallery.map((item) =>
          item.id === itemId
            ? {...item, tab: target.id, tabLabel: target.label}
            : item
        ),
      });
    }
    flashSaved(`Moved item to "${target.label}".`);
  };

  const handleRenameGallerySection = (sectionId: string, nextLabel: string) => {
    const nextSections = gallerySections.map((section) =>
      section.id === sectionId ? {...section, label: nextLabel} : section
    );
    const trimmed = nextLabel.trim();
    const nextGallery = trimmed
      ? config.gallery.map((item) =>
          item.tab === sectionId ? {...item, tabLabel: trimmed} : item
        )
      : config.gallery;
    onUpdate({
      ...config,
      gallerySections: nextSections,
      gallery: nextGallery,
    });
  };

  const handleRemoveGallerySection = (sectionId: string) => {
    const nextSections = gallerySections.filter((s) => s.id !== sectionId);
    const fallback =
      nextSections.find((s) => s.id === 'surgical-cases') ??
      nextSections[0] ??
      GALLERY_TABS[0];
    const nextGallery = config.gallery.map((item) =>
      item.tab === sectionId
        ? {...item, tab: fallback.id, tabLabel: fallback.label}
        : item
    );
    if (photoTab === sectionId) {
      setPhotoTab(fallback.id);
    }
    if (videoTab === sectionId) {
      setVideoTab('videos');
    }
    if (onSaveGalleryItem) {
      config.gallery
        .filter((item) => item.tab === sectionId)
        .forEach((item) => {
          void onSaveGalleryItem({
            ...item,
            tab: fallback.id,
            tabLabel: fallback.label,
          });
        });
    }
    onUpdate({
      ...config,
      gallerySections: nextSections,
      gallery: nextGallery,
    });
    flashSaved('Custom gallery section removed.');
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractTikTokVideoId(videoUrl);
    if (!id) {
      setVideoError(
        'Enter a valid TikTok video URL (e.g. https://www.tiktok.com/@ent_surgeon_in_pokhara/video/1234567890).'
      );
      return;
    }
    if (!videoTitle.trim()) {
      setVideoError('Enter a video title.');
      return;
    }
    setVideoError(null);

    const tabObj =
      gallerySections.find((s) => s.id === effectiveVideoTab) ??
      gallerySections.find((s) => s.id === 'videos') ??
      GALLERY_TABS[2];

    const newEntry: GalleryEntry = {
      id: `vid-${Date.now()}`,
      tab: tabObj.id,
      tabLabel: tabObj.label,
      title: videoTitle.trim(),
      caption: '',
      kind: 'tiktok-video',
      tiktokVideoId: id,
      artworkId: 'clinical',
    };

    try {
      if (onSaveGalleryItem) {
        await onSaveGalleryItem(newEntry);
      } else {
        onUpdate({
          ...config,
          gallery: [newEntry, ...config.gallery],
        });
      }
      setVideoTitle('');
      setVideoUrl('');
      flashSaved('TikTok video added to Gallery.');
    } catch {
      setVideoError('Unable to save TikTok video.');
    }
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newServiceTitle.trim();
    const cleanSummary = newServiceSummary.trim();
    if (!cleanTitle || !cleanSummary) return;
    const slugBase = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    onUpdate({
      ...config,
      services: [
        ...config.services,
        {
          id: `${slugBase || 'service'}-${Date.now()}`,
          title: cleanTitle,
          summary: cleanSummary,
          highlights: [],
          artworkId: newServiceIcon,
        },
      ],
    });
    setNewServiceTitle('');
    setNewServiceSummary('');
    flashSaved(`Added "${cleanTitle}" to Specialist Services.`);
  };

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    onUpdate({
      ...config,
      announcements: [
        {
          id: `ann-${Date.now()}`,
          title: annTitle.trim(),
          message: annMessage.trim(),
          active: true,
        },
        ...config.announcements,
      ],
    });
    setAnnTitle('');
    setAnnMessage('');
    flashSaved('Announcement published.');
  };

  const TABS: {id: AdminTab; label: string}[] = [
    {id: 'profile', label: 'Profile'},
    {id: 'services', label: 'Services'},
    {id: 'photographs', label: 'Gallery & Photos'},
    {id: 'videos', label: 'Videos'},
    {id: 'announcements', label: 'Announcements'},
    {id: 'contact', label: 'Contact Details'},
  ];

  return (
    <div className="min-h-screen matte-forest text-[#F5F1E8]">
      <header className="sticky top-0 z-40 matte-forest-deep text-[#F5F1E8] border-b border-[#DFC388]/25">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1D3A2A] border border-[#DFC388]/25 text-[#F5F1E8] text-xs font-medium hover:bg-[#254935] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Website</span>
            </button>
            <div className="hidden sm:block">
              <p className="font-serif text-lg font-semibold leading-none">
                Clinic Admin Dashboard
              </p>
              <p className="text-[11px] text-[#DFC388] mt-0.5">
                {config.contact.clinicName} · Pokhara
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {savedToast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFC388]">
                <Check className="w-3.5 h-3.5" />
                {savedToast}
              </span>
            )}
            <input
              ref={backupFileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const reader = new FileReader();
                reader.onload = async () => {
                  try {
                    const text = typeof reader.result === 'string' ? reader.result : '';
                    const restored = parseClinicMasterBackup(text);
                    if (onRestoreBackup) {
                      await onRestoreBackup(restored);
                    } else {
                      onUpdate(restored);
                    }
                    flashSaved('Master backup restored.');
                  } catch {
                    flashSaved('Invalid backup file.');
                  }
                };
                reader.readAsText(file);
              }}
            />
            {isCloudAdmin && onSyncNow && (
              <button
                type="button"
                onClick={() => void onSyncNow()}
                disabled={cloudSyncStatus === 'saving'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {cloudSyncStatus === 'saving' ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>
                  {cloudSyncStatus === 'saving'
                    ? 'Syncing...'
                    : cloudSyncStatus === 'saved'
                    ? 'Live Synced'
                    : 'Sync Live'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const content = serializeClinicMasterBackup(config);
                const blob = new Blob([content], {type: 'application/json'});
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const dateStamp = new Date().toISOString().slice(0, 10);
                a.href = url;
                a.download = `clinic-master-backup-${dateStamp}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                flashSaved('Master backup downloaded.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup</span>
            </button>
            <button
              type="button"
              onClick={() => backupFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore Backup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onReset();
                flashSaved('Restored default clinic content.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#F5F1E8] hover:bg-[#1D3A2A] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            {onLockSession && (
              <button
                type="button"
                onClick={onLockSession}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock &amp; Exit</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {!isCloudAdmin ? (
          <div className="mb-6 rounded-xl matte-forest-card border border-[#DFC388]/35 px-4 py-3.5 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#D5DDD7]">
                Currently editing in <strong className="text-[#F5F1E8]">local device mode</strong>. Connect your clinic Google account to publish photos &amp; edits live across all devices.
              </p>
              {onConnectGoogle && (
                <button
                  type="button"
                  onClick={() => void onConnectGoogle()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] whitespace-nowrap shrink-0"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Connect Google for Live Sync</span>
                </button>
              )}
            </div>
            {cloudSyncError && (
              <p className="text-xs text-amber-300" role="alert">
                {cloudSyncError}
              </p>
            )}
          </div>
        ) : (
          <div className="mb-6 rounded-xl matte-forest-card border border-[#DFC388]/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#C4D0C8]">
              Live public sync active for{' '}
              <strong className="text-[#DFC388]">{cloudAccountEmail}</strong>. Any photo or edit uploaded here updates for all visitors.
            </span>
            {cloudSyncError && (
              <span className="text-amber-300" role="alert">
                {cloudSyncError}
              </span>
            )}
          </div>
        )}
        <div
          role="tablist"
          aria-label="Admin dashboard sections"
          className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#F5F1E8]/12"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[#DFC388] text-[#0F2117]'
                  : 'matte-forest-card text-[#C4D0C8] border border-[#DFC388]/20 hover:text-[#F5F1E8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5 rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6">
              <h2 className="font-serif text-2xl font-semibold">
                Surgeon &amp; Hero Profile
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    value={config.heroTitle}
                    onChange={(e) =>
                      onUpdate({...config, heroTitle: e.target.value})
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                    Surgeon Name
                  </label>
                  <input
                    type="text"
                    value={config.surgeonName}
                    onChange={(e) =>
                      onUpdate({...config, surgeonName: e.target.value})
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={config.surgeonTitle}
                    onChange={(e) =>
                      onUpdate({...config, surgeonTitle: e.target.value})
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Pioneering Statements (one per line)
                </label>
                <textarea
                  rows={3}
                  value={config.pioneeringStatements.join('\n')}
                  onChange={(e) =>
                    onUpdate({
                      ...config,
                      pioneeringStatements: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Subspecialties Line
                </label>
                <input
                  type="text"
                  value={config.subspecialtiesLine}
                  onChange={(e) =>
                    onUpdate({...config, subspecialtiesLine: e.target.value})
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  About Introduction
                </label>
                <textarea
                  rows={3}
                  value={config.aboutIntro}
                  onChange={(e) =>
                    onUpdate({...config, aboutIntro: e.target.value})
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Qualifications (one per line)
                </label>
                <textarea
                  rows={3}
                  value={config.qualifications.join('\n')}
                  onChange={(e) =>
                    onUpdate({
                      ...config,
                      qualifications: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Clinical &amp; UK Observership Experience (one per line)
                </label>
                <textarea
                  rows={3}
                  value={config.experience.join('\n')}
                  onChange={(e) =>
                    onUpdate({
                      ...config,
                      experience: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 flex flex-col justify-between">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">
                    Approved Doctor Photograph
                  </h2>
                  <p className="mt-1.5 text-xs text-[#C4D0C8]">
                    Background is automatically matched to the webpage color on upload.
                  </p>

                  <div className="mt-5 aspect-[4/5] max-w-xs mx-auto rounded-xl overflow-hidden matte-forest border border-[#DFC388]/20 flex items-center justify-center">
                    {config.doctorPhotoUrl ? (
                      <img
                        src={config.doctorPhotoUrl}
                        alt="Doctor portrait preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top bg-transparent"
                      />
                    ) : (
                      <span className="text-xs text-[#C4D0C8] px-4 text-center">
                        No custom portrait uploaded yet
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <input
                    ref={doctorPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleDoctorPhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPortrait}
                    onClick={() => doctorPhotoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingPortrait
                        ? 'Publishing Live...'
                        : 'Upload Approved Photo'}
                    </span>
                  </button>
                  {config.doctorPhotoUrl && (
                    <>
                      <button
                        type="button"
                        disabled={uploadingPortrait}
                        onClick={() =>
                          setCropModalState({
                            target: 'portrait',
                            imageSrc: config.doctorPhotoUrl!,
                            title: 'Crop & Edit Doctor Photograph',
                            defaultAspect: '3:4',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] disabled:opacity-50"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Crop / Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={uploadingPortrait}
                        onClick={() => {
                          if (onUploadDoctorPortrait) {
                            void onUploadDoctorPortrait(null, false).catch((err) =>
                              setPortraitFeedback({
                                type: 'error',
                                text:
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to remove photo.',
                              })
                            );
                          } else {
                            onUpdate({
                              ...config,
                              doctorPhotoUrl: null,
                              doctorPhotoBgMatched: false,
                            });
                          }
                        }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#F5F1E8] hover:bg-[#142A1E] disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </>
                  )}
                </div>
                {portraitFeedback && (
                  <p
                    role={portraitFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`mt-3 text-xs ${
                      portraitFeedback.type === 'error'
                        ? 'text-amber-300'
                        : 'text-[#DFC388]'
                    }`}
                  >
                    {portraitFeedback.text}
                  </p>
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const nextTrimmed = newPasscode.trim();
                  if (nextTrimmed.length < 6) {
                    setPasscodeError('Password must be at least 6 characters.');
                    return;
                  }
                  if (nextTrimmed !== confirmPasscode.trim()) {
                    setPasscodeError('Passwords do not match.');
                    return;
                  }
                  const user = auth.currentUser;
                  if (!user || !user.email) {
                    setPasscodeError('Please sign in first to set or update your password.');
                    return;
                  }
                  setPasscodeError(null);
                  setPasscodeSuccess(null);
                  setSavingPasscode(true);
                  try {
                    const alreadyHasPassword = user.providerData.some(
                      (p) => p.providerId === 'password'
                    );
                    if (alreadyHasPassword) {
                      await updatePassword(user, nextTrimmed);
                    } else {
                      const cred = EmailAuthProvider.credential(user.email, nextTrimmed);
                      await linkWithCredential(user, cred);
                    }
                    setNewPasscode('');
                    setConfirmPasscode('');
                    const okMsg = alreadyHasPassword
                      ? 'Admin password updated across all your devices.'
                      : 'Admin password created! You will now be asked for it every time you open #admin.';
                    setPasscodeSuccess(okMsg);
                    flashSaved(okMsg);
                  } catch (err) {
                    const code = (err as {code?: string})?.code;
                    if (code === 'auth/requires-recent-login') {
                      setPasscodeError(
                        'For security, please click "Send Reset Link to Email" below or sign in again before changing your password.'
                      );
                    } else if (code === 'auth/operation-not-allowed') {
                      setPasscodeError(
                        'Enable Email/Password sign-in in Firebase Console → Authentication → Sign-in method first.'
                      );
                    } else if (code === 'auth/weak-password') {
                      setPasscodeError('Please choose a stronger password (at least 6 characters).');
                    } else {
                      setPasscodeError(
                        err instanceof Error ? err.message : 'Unable to update password.'
                      );
                    }
                  } finally {
                    setSavingPasscode(false);
                  }
                }}
                className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#DFC388]" />
                  <h2 className="font-serif text-xl font-semibold">
                    Admin Password
                  </h2>
                </div>
                <p className="text-xs text-[#C4D0C8] leading-relaxed">
                  You will be asked for this password every time you open <span className="text-[#DFC388]">#admin</span> on any device. Reset links are sent to <span className="text-[#DFC388] break-all">{OWNER_ADMIN_EMAIL}</span>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPasscode}
                    onChange={(e) => {
                      setNewPasscode(e.target.value);
                      if (passcodeError) setPasscodeError(null);
                      if (passcodeSuccess) setPasscodeSuccess(null);
                    }}
                    placeholder="New password (min 6 chars)"
                    className="w-full px-3.5 py-2 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-xs text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPasscode}
                    onChange={(e) => {
                      setConfirmPasscode(e.target.value);
                      if (passcodeError) setPasscodeError(null);
                      if (passcodeSuccess) setPasscodeSuccess(null);
                    }}
                    placeholder="Confirm new password"
                    className="w-full px-3.5 py-2 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-xs text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </div>
                {passcodeError && (
                  <p className="text-xs text-amber-300" role="alert">
                    {passcodeError}
                  </p>
                )}
                {passcodeSuccess && (
                  <p className="text-xs text-[#DFC388]" role="status">
                    {passcodeSuccess}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={savingPasscode}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{savingPasscode ? 'Saving...' : 'Save Admin Password'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={sendingResetEmail}
                    onClick={async () => {
                      setPasscodeError(null);
                      setPasscodeSuccess(null);
                      setSendingResetEmail(true);
                      try {
                        await sendPasswordResetEmail(auth, OWNER_ADMIN_EMAIL);
                        setPasscodeSuccess(
                          `Reset link sent to ${OWNER_ADMIN_EMAIL}. Check your inbox and spam folder.`
                        );
                      } catch (err) {
                        const code = (err as {code?: string})?.code;
                        setPasscodeError(
                          code === 'auth/operation-not-allowed'
                            ? 'Enable Email/Password sign-in in Firebase Console → Authentication → Sign-in method first.'
                            : err instanceof Error
                            ? err.message
                            : 'Unable to send reset link.'
                        );
                      } finally {
                        setSendingResetEmail(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>
                      {sendingResetEmail
                        ? 'Sending...'
                        : 'Send Reset Link to Email'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SERVICES TAB */}
        {activeTab === 'services' && (
          <div className="mt-8 space-y-8">
            <form
              onSubmit={handleAddService}
              className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 max-w-3xl space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold">
                Add New Specialist Service
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-medium text-[#D5DDD7]">
                  Service Category Title
                  <input
                    type="text"
                    value={newServiceTitle}
                    onChange={(e) => setNewServiceTitle(e.target.value)}
                    placeholder="e.g. Skull Base & Sleep Surgery"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </label>

                <label className="block text-xs font-medium text-[#D5DDD7]">
                  Representative Diagram
                  <select
                    value={newServiceIcon}
                    onChange={(e) =>
                      setNewServiceIcon(e.target.value as ServiceItem['artworkId'])
                    }
                    className="mt-1 w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8]"
                  >
                    {SERVICE_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium text-[#D5DDD7]">
                Summary / Bullet Points (separate points with # for bullets)
                <textarea
                  rows={3}
                  value={newServiceSummary}
                  onChange={(e) => setNewServiceSummary(e.target.value)}
                  placeholder="e.g. Snoring & sleep apnoea evaluation # Septoplasty & palate procedures # Diagnostic sleep endoscopy"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </label>

              <button
                type="submit"
                disabled={!newServiceTitle.trim() || !newServiceSummary.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 hover:bg-[#EBD29D]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Specialist Service</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {config.services.map((service, idx) => (
                <div
                  key={service.id}
                  className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex-1 block text-xs font-medium text-[#D5DDD7]">
                      Service Category Title
                      <input
                        type="text"
                        value={service.title}
                        onChange={(e) => {
                          const nextServices = [...config.services];
                          nextServices[idx] = {...service, title: e.target.value};
                          onUpdate({...config, services: nextServices});
                        }}
                        className="mt-1 w-full px-3.5 py-2 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E] font-semibold"
                      />
                    </label>

                    {config.services.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate({
                            ...config,
                            services: config.services.filter((s) => s.id !== service.id),
                          });
                          flashSaved(`Removed "${service.title}".`);
                        }}
                        className="mt-5 p-2 rounded-lg text-amber-300 hover:bg-[#142A1E] shrink-0"
                        aria-label={`Remove ${service.title}`}
                        title="Remove service"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <label className="block text-xs font-medium text-[#D5DDD7]">
                    Representative Diagram
                    <select
                      value={service.artworkId}
                      onChange={(e) => {
                        const nextServices = [...config.services];
                        nextServices[idx] = {
                          ...service,
                          artworkId: e.target.value as ServiceItem['artworkId'],
                        };
                        onUpdate({...config, services: nextServices});
                      }}
                      className="mt-1 w-full px-3.5 py-2 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8]"
                    >
                      {SERVICE_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-medium text-[#D5DDD7]">
                    Summary / Bullet Points (separate points with # for bullets)
                    <textarea
                      rows={3}
                      value={service.summary}
                      onChange={(e) => {
                        const nextServices = [...config.services];
                        nextServices[idx] = {...service, summary: e.target.value};
                        onUpdate({...config, services: nextServices});
                      }}
                      className="mt-1 w-full px-3.5 py-2 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PHOTOGRAPHS & GALLERY SECTIONS TAB */}
        {activeTab === 'photographs' && (
          <div className="mt-8 space-y-8">
            <div className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 max-w-3xl space-y-5">
              <div>
                <h2 className="font-serif text-2xl font-semibold">
                  Manage Gallery Sections
                </h2>
                <p className="mt-1 text-xs text-[#C4D0C8]">
                  Add category tabs (such as OPD Photos, Otoplasty, Endoscopy, or Clinic Facility) to the Gallery and photo upload options.
                </p>
              </div>

              <form
                onSubmit={handleAddGallerySection}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  value={newSectionLabel}
                  onChange={(e) => setNewSectionLabel(e.target.value)}
                  placeholder="e.g. OPD Photos, Clinic Facility, Otoplasty, Endoscopic ENT"
                  className="flex-1 px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
                <button
                  type="submit"
                  disabled={!newSectionLabel.trim()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 hover:bg-[#EBD29D] whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Gallery Section</span>
                </button>
              </form>

              {(() => {
                const suggestedSections = [
                  'OPD Photos',
                  'Clinic & Equipment',
                  'Endoscopic ENT',
                  'Otoplasty',
                  'Head & Neck',
                  'Academic & Conferences',
                ].filter(
                  (preset) =>
                    !gallerySections.some(
                      (s) => s.label.trim().toLowerCase() === preset.toLowerCase()
                    )
                );
                if (suggestedSections.length === 0) return null;
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#C4D0C8]">Quick add:</span>
                    {suggestedSections.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => createGallerySection(preset, 'photo')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md matte-forest-deep border border-[#DFC388]/25 text-[11px] font-medium text-[#DFC388] hover:border-[#DFC388]/60 hover:bg-[#142A1E] transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{preset}</span>
                      </button>
                    ))}
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gallerySections.map((section) => (
                  <div
                    key={section.id}
                    className="flex items-center gap-2 rounded-xl matte-forest-deep border border-[#DFC388]/15 px-3 py-2"
                  >
                    <input
                      type="text"
                      value={section.label}
                      onChange={(e) =>
                        handleRenameGallerySection(section.id, e.target.value)
                      }
                      aria-label={`Gallery section name ${section.label}`}
                      className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[#F5F1E8] focus:outline-none border-b border-transparent focus:border-[#DFC388]/50 py-0.5"
                    />
                    {section.builtIn ? (
                      <span className="text-[10px] uppercase tracking-[0.08em] text-[#C4D0C8] px-1.5 shrink-0">
                        Core
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRemoveGallerySection(section.id)}
                        className="p-1.5 rounded-lg text-amber-300 hover:bg-[#142A1E] shrink-0"
                        aria-label={`Remove ${section.label} section`}
                        title="Remove custom gallery section"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 max-w-3xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-semibold">
                  Upload Consented Gallery Photographs
                </h2>

                <div
                  role="group"
                  aria-label="Photo upload format"
                  className="inline-flex p-1 rounded-xl matte-forest-deep border border-[#DFC388]/20 self-start"
                >
                  <button
                    type="button"
                    onClick={() => setPhotoFormat('before-after')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      photoFormat === 'before-after'
                        ? 'bg-[#DFC388] text-[#0F2117]'
                        : 'text-[#D5DDD7] hover:text-[#F5F1E8]'
                    }`}
                  >
                    Before &amp; After Pair
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoFormat('single')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      photoFormat === 'single'
                        ? 'bg-[#DFC388] text-[#0F2117]'
                        : 'text-[#D5DDD7] hover:text-[#F5F1E8]'
                    }`}
                  >
                    Single Photograph
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-medium text-[#D5DDD7]">
                      Gallery Section
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddingPhotoSection((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DFC388] hover:underline"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Option</span>
                    </button>
                  </div>
                  <select
                    value={effectivePhotoTab}
                    onChange={(e) => {
                      if (e.target.value === '__add_new__') {
                        setIsAddingPhotoSection(true);
                        return;
                      }
                      setPhotoTab(e.target.value as GalleryTabId);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  >
                    {photoSections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.label}
                      </option>
                    ))}
                    <option value="__add_new__">+ Add New Gallery Option...</option>
                  </select>
                  {isAddingPhotoSection && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={inlinePhotoSectionLabel}
                        onChange={(e) => setInlinePhotoSectionLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (createGallerySection(inlinePhotoSectionLabel, 'photo')) {
                              setInlinePhotoSectionLabel('');
                              setIsAddingPhotoSection(false);
                            }
                          } else if (e.key === 'Escape') {
                            setIsAddingPhotoSection(false);
                            setInlinePhotoSectionLabel('');
                          }
                        }}
                        placeholder="e.g. OPD Photos, Clinic Tour"
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg matte-forest-input border border-[#DFC388]/40 text-xs text-[#F5F1E8] placeholder:text-[#96A89E]"
                      />
                      <button
                        type="button"
                        disabled={!inlinePhotoSectionLabel.trim()}
                        onClick={() => {
                          if (createGallerySection(inlinePhotoSectionLabel, 'photo')) {
                            setInlinePhotoSectionLabel('');
                            setIsAddingPhotoSection(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 shrink-0"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingPhotoSection(false);
                          setInlinePhotoSectionLabel('');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#F5F1E8]/20 text-xs text-[#C4D0C8] hover:text-[#F5F1E8] shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                    Case / Photograph Title
                  </label>
                  <input
                    type="text"
                    value={photoTitle}
                    onChange={(e) => setPhotoTitle(e.target.value)}
                    placeholder="e.g. Septorhinoplasty Structural Care"
                    className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Clinical Caption (Optional)
                </label>
                <input
                  type="text"
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder="e.g. Lateral profile & functional nasal contour comparison"
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              {photoFormat === 'before-after' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl matte-forest-deep border border-[#DFC388]/20 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#F5F1E8]">
                        1. Before Photograph
                      </span>
                      {beforeImageUrl && (
                        <button
                          type="button"
                          onClick={() => setBeforeImageUrl(null)}
                          className="text-[11px] font-medium text-amber-300 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0F2117] border border-[#F5F1E8]/15 flex items-center justify-center">
                      {beforeImageUrl ? (
                        <img
                          src={beforeImageUrl}
                          alt="Before preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-[#C4D0C8] px-3 text-center">
                          No Before image selected
                        </span>
                      )}
                    </div>
                    <input
                      ref={beforePhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleBeforeAfterFileSelect('before', e)}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => beforePhotoInputRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#F5F1E8]/20 matte-forest-card text-[#F5F1E8] text-xs font-medium hover:border-[#DFC388]/45"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{beforeImageUrl ? 'Replace' : 'Select Before Photo'}</span>
                      </button>
                      {beforeImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setCropModalState({
                              target: 'before',
                              imageSrc: beforeImageUrl,
                              title: 'Edit Before Photograph (Optional)',
                              defaultAspect: 'free',
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFC388]/40 bg-[#DFC388]/10 text-[#DFC388] text-xs font-semibold hover:bg-[#DFC388]/20 shrink-0"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop / Watermark</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl matte-forest-deep border border-[#DFC388]/20 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#DFC388]">
                        2. After Photograph
                      </span>
                      {afterImageUrl && (
                        <button
                          type="button"
                          onClick={() => setAfterImageUrl(null)}
                          className="text-[11px] font-medium text-amber-300 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0F2117] border border-[#F5F1E8]/15 flex items-center justify-center">
                      {afterImageUrl ? (
                        <img
                          src={afterImageUrl}
                          alt="After preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-[#C4D0C8] px-3 text-center">
                          No After image selected
                        </span>
                      )}
                    </div>
                    <input
                      ref={afterPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleBeforeAfterFileSelect('after', e)}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => afterPhotoInputRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#F5F1E8]/20 matte-forest-card text-[#F5F1E8] text-xs font-medium hover:border-[#DFC388]/45"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{afterImageUrl ? 'Replace' : 'Select After Photo'}</span>
                      </button>
                      {afterImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setCropModalState({
                              target: 'after',
                              imageSrc: afterImageUrl,
                              title: 'Edit After Photograph (Optional)',
                              defaultAspect: 'free',
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DFC388]/40 bg-[#DFC388]/10 text-[#DFC388] text-xs font-semibold hover:bg-[#DFC388]/20 shrink-0"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop / Watermark</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl matte-forest-deep border border-[#DFC388]/20 p-4 space-y-3 max-w-md">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#DFC388]">
                      Photograph Preview &amp; Edit
                    </span>
                    {singleImageUrl && (
                      <button
                        type="button"
                        onClick={() => setSingleImageUrl(null)}
                        className="text-[11px] font-medium text-amber-300 hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#0F2117] border border-[#F5F1E8]/15 flex items-center justify-center">
                    {singleImageUrl ? (
                      <img
                        src={singleImageUrl}
                        alt="Selected photograph preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-[#C4D0C8] px-4 text-center">
                        Select a photograph below to preview and crop before posting
                      </span>
                    )}
                  </div>
                  <input
                    ref={galleryPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleSinglePhotoFileSelect(e)}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => galleryPhotoInputRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-[#F5F1E8]/20 matte-forest-card text-[#F5F1E8] text-xs font-medium hover:border-[#DFC388]/45"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {singleImageUrl ? 'Replace Photo' : 'Select Photo from Device'}
                      </span>
                    </button>
                    {singleImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setCropModalState({
                            target: 'single',
                            imageSrc: singleImageUrl,
                            title: 'Edit Photograph (Optional)',
                            defaultAspect: 'free',
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DFC388]/40 bg-[#DFC388]/10 text-[#DFC388] text-xs font-semibold hover:bg-[#DFC388]/20 shrink-0"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Crop / Watermark</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              <label className="flex items-start gap-2.5 text-xs text-[#D5DDD7]">
                <input
                  type="checkbox"
                  checked={photoConsentChecked}
                  onChange={(e) => setPhotoConsentChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I confirm appropriate permission / patient consent has been obtained for
                  displaying this photograph on the clinic website.
                </span>
              </label>

              {photoFormat === 'before-after' ? (
                <button
                  type="button"
                  disabled={
                    uploadingGallery ||
                    !photoConsentChecked ||
                    !beforeImageUrl ||
                    !afterImageUrl
                  }
                  onClick={() => void handleAddBeforeAfterCase()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 hover:bg-[#EBD29D]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {uploadingGallery
                      ? 'Publishing Live...'
                      : 'Add Before & After Case to Gallery'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={uploadingGallery || !photoConsentChecked || !singleImageUrl}
                  onClick={() => void handleAddSinglePhotoCase()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 hover:bg-[#EBD29D]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {uploadingGallery
                      ? 'Publishing Live...'
                      : 'Publish Photograph to Gallery'}
                  </span>
                </button>
              )}
              {galleryFeedback && (
                <p
                  role={galleryFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`text-xs ${
                    galleryFeedback.type === 'error'
                      ? 'text-amber-300'
                      : 'text-[#DFC388]'
                  }`}
                >
                  {galleryFeedback.text}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {config.gallery
                .filter((g) => g.tab !== 'videos' && g.kind !== 'tiktok-video')
                .map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl matte-forest-card border border-[#DFC388]/20 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {item.kind === 'before-after' &&
                      item.beforeImageUrl &&
                      item.afterImageUrl ? (
                        <div className="w-16 h-12 rounded-md overflow-hidden grid grid-cols-2 gap-[1px] bg-[#0F2117] shrink-0">
                          <img
                            src={item.beforeImageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <img
                            src={item.afterImageUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : item.kind === 'uploaded-photo' && item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="w-12 h-12 rounded-md object-cover shrink-0"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label={`Section for ${item.title}`}
                            value={item.tab}
                            onChange={(e) =>
                              handleMoveGalleryItemSection(item.id, e.target.value)
                            }
                            className="max-w-full px-2 py-0.5 rounded matte-forest-input border border-[#DFC388]/25 text-[11px] font-medium text-[#DFC388]"
                          >
                            {photoSections.map((section) => (
                              <option key={section.id} value={section.id}>
                                {section.label}
                              </option>
                            ))}
                          </select>
                          {item.kind === 'before-after' && (
                            <span className="text-[11px] font-medium text-[#C4D0C8] shrink-0">
                              · B&amp;A
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-serif text-lg font-semibold truncate">
                          {item.title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onDeleteGalleryItem) {
                          void onDeleteGalleryItem(item.id);
                        } else {
                          onUpdate({
                            ...config,
                            gallery: config.gallery.filter((g) => g.id !== item.id),
                          });
                        }
                      }}
                      className="p-2 rounded-lg text-amber-300 hover:bg-[#142A1E] shrink-0"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* VIDEOS TAB */}
        {activeTab === 'videos' && (
          <div className="mt-8 space-y-8">
            <form
              onSubmit={handleAddVideo}
              className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 max-w-2xl space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold">
                Add TikTok Video to Surgical Gallery
              </h2>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-medium text-[#D5DDD7]">
                    Gallery Section
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingVideoSection((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DFC388] hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Option</span>
                  </button>
                </div>
                <select
                  value={effectiveVideoTab}
                  onChange={(e) => {
                    if (e.target.value === '__add_new__') {
                      setIsAddingVideoSection(true);
                      return;
                    }
                    setVideoTab(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8]"
                >
                  {gallerySections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.label}
                    </option>
                  ))}
                  <option value="__add_new__">+ Add New Gallery Option...</option>
                </select>
                {isAddingVideoSection && (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={inlineVideoSectionLabel}
                      onChange={(e) => setInlineVideoSectionLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (createGallerySection(inlineVideoSectionLabel, 'video')) {
                            setInlineVideoSectionLabel('');
                            setIsAddingVideoSection(false);
                          }
                        } else if (e.key === 'Escape') {
                          setIsAddingVideoSection(false);
                          setInlineVideoSectionLabel('');
                        }
                      }}
                      placeholder="e.g. OPD Videos, Clinic Walkthroughs"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-lg matte-forest-input border border-[#DFC388]/40 text-xs text-[#F5F1E8] placeholder:text-[#96A89E]"
                    />
                    <button
                      type="button"
                      disabled={!inlineVideoSectionLabel.trim()}
                      onClick={() => {
                        if (createGallerySection(inlineVideoSectionLabel, 'video')) {
                          setInlineVideoSectionLabel('');
                          setIsAddingVideoSection(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold disabled:opacity-40 shrink-0"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingVideoSection(false);
                        setInlineVideoSectionLabel('');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#F5F1E8]/20 text-xs text-[#C4D0C8] hover:text-[#F5F1E8] shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Video Title
                </label>
                <input
                  type="text"
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="e.g. Post-Rhinoplasty Breathing Recovery"
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Official TikTok Video URL
                </label>
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.tiktok.com/@ent_surgeon_in_pokhara/video/..."
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              {videoError && (
                <p className="text-xs text-amber-300" role="alert">
                  {videoError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add TikTok Video</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {config.gallery
                .filter((g) => g.kind === 'tiktok-video' || g.tab === 'videos')
                .map((vid) => (
                  <div
                    key={vid.id}
                    className="rounded-xl matte-forest-card border border-[#DFC388]/20 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <select
                        aria-label={`Section for ${vid.title}`}
                        value={vid.tab}
                        onChange={(e) =>
                          handleMoveGalleryItemSection(vid.id, e.target.value)
                        }
                        className="px-2 py-0.5 rounded matte-forest-input border border-[#DFC388]/25 text-[11px] font-medium text-[#DFC388]"
                      >
                        {gallerySections.map((section) => (
                          <option key={section.id} value={section.id}>
                            {section.label}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 font-serif text-lg font-semibold truncate">
                        {vid.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onDeleteGalleryItem) {
                          void onDeleteGalleryItem(vid.id);
                        } else {
                          onUpdate({
                            ...config,
                            gallery: config.gallery.filter((g) => g.id !== vid.id),
                          });
                        }
                      }}
                      className="p-2 rounded-lg text-amber-300 hover:bg-[#142A1E]"
                      aria-label={`Remove ${vid.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS TAB */}
        {activeTab === 'announcements' && (
          <div className="mt-8 space-y-6 max-w-2xl">
            <form
              onSubmit={handleAddAnnouncement}
              className="rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold">
                Clinic Announcements &amp; OPD Notices
              </h2>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Announcement Title
                </label>
                <input
                  type="text"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g. Saturday OPD Schedule"
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Notice Message
                </label>
                <textarea
                  rows={2}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Brief notice displayed in the clinic announcement bar"
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish Announcement</span>
              </button>
            </form>

            <div className="space-y-3">
              {config.announcements.length === 0 ? (
                <p className="text-sm text-[#C4D0C8]">
                  No clinic announcements currently published.
                </p>
              ) : (
                config.announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="rounded-xl matte-forest-card border border-[#DFC388]/20 p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#F5F1E8]">
                        {ann.title}
                      </p>
                      <p className="text-xs text-[#C4D0C8] mt-0.5">{ann.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...config,
                            announcements: config.announcements.map((item) =>
                              item.id === ann.id
                                ? {...item, active: !item.active}
                                : item
                            ),
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                          ann.active
                            ? 'bg-[#DFC388] text-[#0F2117]'
                            : 'matte-forest-deep text-[#C4D0C8] border border-[#F5F1E8]/20'
                        }`}
                      >
                        {ann.active ? 'Active' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...config,
                            announcements: config.announcements.filter(
                              (item) => item.id !== ann.id
                            ),
                          })
                        }
                        className="p-2 rounded-lg text-amber-300 hover:bg-[#142A1E]"
                        aria-label={`Delete ${ann.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CONTACT DETAILS TAB */}
        {activeTab === 'contact' && (
          <div className="mt-8 rounded-2xl matte-forest-card border border-[#DFC388]/20 p-6 max-w-2xl space-y-4">
            <h2 className="font-serif text-2xl font-semibold">
              Clinic Contact &amp; OPD Settings
            </h2>

            <div>
              <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                Clinic Name
              </label>
              <input
                type="text"
                value={config.contact.clinicName}
                onChange={(e) =>
                  onUpdate({
                    ...config,
                    contact: {...config.contact, clinicName: e.target.value},
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                Address
              </label>
              <input
                type="text"
                value={config.contact.address}
                onChange={(e) =>
                  onUpdate({
                    ...config,
                    contact: {...config.contact, address: e.target.value},
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                OPD Consultation Hours / Note
              </label>
              <input
                type="text"
                value={config.contact.opdHours}
                onChange={(e) =>
                  onUpdate({
                    ...config,
                    contact: {...config.contact, opdHours: e.target.value},
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Primary Appointment Phone
                </label>
                <input
                  type="text"
                  value={config.contact.phoneDisplay}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdate({
                      ...config,
                      contact: {
                        ...config.contact,
                        phoneDisplay: val,
                        phoneHref: `tel:${val.replace(/[^\d+]/g, '')}`,
                      },
                    });
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                  Doctor / Clinic WhatsApp Number (receives OPD requests)
                </label>
                <input
                  type="text"
                  value={config.contact.whatsappNumber}
                  onChange={(e) =>
                    onUpdate({
                      ...config,
                      contact: {...config.contact, whatsappNumber: e.target.value},
                    })
                  }
                  placeholder="e.g. +977 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#DFC388]/35 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
                />
                <p className="mt-1 text-[11px] text-[#C4D0C8]">
                  {normalizeWhatsappDigits(config.contact.whatsappNumber)
                    ? `Active WhatsApp receiver: +${normalizeWhatsappDigits(
                        config.contact.whatsappNumber
                      )}`
                    : 'Enter your mobile WhatsApp number so OPD form submissions open straight into your WhatsApp chat.'}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D5DDD7] mb-1">
                Clinic Email Address
              </label>
              <input
                type="email"
                value={config.contact.email}
                onChange={(e) =>
                  onUpdate({
                    ...config,
                    contact: {...config.contact, email: e.target.value},
                  })
                }
                placeholder="the.ent.and.rhinoplasty.clinic@gmail.com"
                className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
              />
            </div>
          </div>
        )}
      </div>

      {cropModalState && (
        <PhotoCropModal
          imageSrc={cropModalState.imageSrc}
          title={cropModalState.title}
          defaultAspect={cropModalState.defaultAspect}
          defaultCropEnabled={false}
          defaultWatermarkEnabled={false}
          onCancel={() => setCropModalState(null)}
          onApply={(editedDataUrl) => {
            const target = cropModalState.target;
            setCropModalState(null);
            if (target === 'single') {
              setSingleImageUrl(editedDataUrl);
            } else if (target === 'before') {
              setBeforeImageUrl(editedDataUrl);
            } else if (target === 'after') {
              setAfterImageUrl(editedDataUrl);
            } else if (target === 'portrait') {
              if (onUploadDoctorPortrait) {
                setUploadingPortrait(true);
                setPortraitFeedback(null);
                void onUploadDoctorPortrait(
                  editedDataUrl,
                  Boolean(config.doctorPhotoBgMatched)
                )
                  .then(() => {
                    const okMsg = isCloudAdmin
                      ? 'Edited doctor photograph published to live website.'
                      : 'Edited doctor photograph updated.';
                    setPortraitFeedback({type: 'success', text: okMsg});
                    flashSaved(okMsg);
                  })
                  .catch((err) => {
                    setPortraitFeedback({
                      type: 'error',
                      text:
                        err instanceof Error
                          ? err.message
                          : 'Unable to publish edited photograph.',
                    });
                  })
                  .finally(() => setUploadingPortrait(false));
              } else {
                onUpdate({
                  ...config,
                  doctorPhotoUrl: editedDataUrl,
                });
              }
            }
          }}
        />
      )}
    </div>
  );
}
