import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  User,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {Lock, Settings} from 'lucide-react';
import {AdminDashboard} from './components/AdminDashboard';
import {AdminLockScreen} from './components/AdminLockScreen';
import {ClinicSections} from './components/ClinicSections';
import {ContactAndMapSection} from './components/ContactAndMapSection';
import {GallerySection} from './components/GallerySection';
import {HeaderHero} from './components/HeaderHero';
import {
  MediaProtectionNotice,
  useMediaProtection,
} from './components/MediaProtection';
import {
  ClinicSiteConfig,
  DEFAULT_CLINIC_CONFIG,
  GalleryEntry,
  loadClinicConfig,
  resetClinicConfig,
  saveClinicConfig,
} from './data/clinicData';
import {OWNER_ADMIN_EMAIL, auth, googleProvider} from './firebase';
import {
  CloudClinicState,
  deleteGalleryItemFromCloud,
  isCurrentUserAdmin,
  mergeCloudStateWithConfig,
  resetClinicCloudToDefaults,
  saveClinicConfigToCloud,
  saveDoctorPortraitToCloud,
  saveGalleryItemToCloud,
  subscribePublicClinicData,
} from './services/clinicCloudSync';
import {lockOwnerSession, unlockOwnerSession} from './utils/adminAuth';
import {matchPhotoBackgroundToPage} from './utils/matchPhotoBackground';

function getNormalizedAdminTab(): 'profile' | 'contact' | null {
  const hash = window.location.hash.trim().toLowerCase().replace(/\/+$/, '');
  if (hash === '#admin') return 'profile';
  if (hash === '#admin-contact') return 'contact';
  if (new URLSearchParams(window.location.search).has('admin')) return 'profile';
  return null;
}

function isAdminRouteRequested(): boolean {
  return getNormalizedAdminTab() !== null;
}

export default function App() {
  const [config, setConfig] = useState<ClinicSiteConfig>(() => loadClinicConfig());
  const [hiddenDefaultGalleryIds, setHiddenDefaultGalleryIds] = useState<string[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authScreenError, setAuthScreenError] = useState<string | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [syncingPortrait, setSyncingPortrait] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  const [adminOpen, setAdminOpen] = useState<boolean>(() => isAdminRouteRequested());
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(false);
  const [adminInitialTab, setAdminInitialTab] = useState<
    'profile' | 'services' | 'photographs' | 'videos' | 'announcements' | 'contact'
  >(() => (window.location.hash === '#admin-contact' ? 'contact' : 'profile'));
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const {
    notice: protectionNotice,
    curtainActive: screenshotCurtainActive,
    dismissNotice: dismissProtectionNotice,
  } = useMediaProtection(!adminOpen);

  const debounceTimerRef = useRef<number | null>(null);
  const latestConfigRef = useRef<ClinicSiteConfig>(config);
  const latestHiddenIdsRef = useRef<string[]>(hiddenDefaultGalleryIds);

  useEffect(() => {
    latestConfigRef.current = config;
  }, [config]);

  useEffect(() => {
    latestHiddenIdsRef.current = hiddenDefaultGalleryIds;
  }, [hiddenDefaultGalleryIds]);

  useEffect(() => {
    void getRedirectResult(auth)
      .then(async (result) => {
        if (!result?.user) return;
        const allowed = await isCurrentUserAdmin();
        if (!allowed) {
          const signedEmail = result.user.email || 'this account';
          await signOut(auth);
          setAuthScreenError(
            `Signed in as ${signedEmail}. Please use ${OWNER_ADMIN_EMAIL} to publish live updates.`
          );
        } else {
          setIsCloudAdmin(true);
          setAdminUnlocked(true);
          unlockOwnerSession();
        }
      })
      .catch((err) => {
        setAuthScreenError(
          err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
        );
      });

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        const admin = await isCurrentUserAdmin();
        setIsCloudAdmin(admin);
        if (admin) {
          unlockOwnerSession();
          setAuthScreenError(null);
        } else {
          lockOwnerSession();
        }
      } else {
        setIsCloudAdmin(false);
        lockOwnerSession();
      }
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    const unsubCloud = subscribePublicClinicData((cloud: CloudClinicState) => {
      setHiddenDefaultGalleryIds(cloud.hiddenDefaultGalleryIds);
      setConfig((prev) => {
        const merged = mergeCloudStateWithConfig(prev, cloud);
        const nextConfig =
          debounceTimerRef.current !== null
            ? {
                ...prev,
                doctorPhotoUrl: merged.doctorPhotoUrl,
                doctorPhotoBgMatched: merged.doctorPhotoBgMatched,
                gallery: merged.gallery,
              }
            : merged;
        saveClinicConfig(nextConfig);
        return nextConfig;
      });
    });
    return unsubCloud;
  }, []);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setGmpQuotaExceeded(true);
    };
    const handleHashChange = () => {
      const requestedTab = getNormalizedAdminTab();
      if (requestedTab) {
        setAdminInitialTab(requestedTab);
        setAdminUnlocked(false);
        setAdminOpen(true);
      }
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!config.doctorPhotoUrl || config.doctorPhotoBgMatched) {
      return;
    }
    matchPhotoBackgroundToPage(config.doctorPhotoUrl)
      .then((matchedUrl) => {
        if (cancelled) return;
        setConfig((prev) => {
          const next = {
            ...prev,
            doctorPhotoUrl: matchedUrl,
            doctorPhotoBgMatched: true,
          };
          saveClinicConfig(next);
          return next;
        });
      })
      .catch(() => {
        // Keep existing photo if browser canvas processing is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [config.doctorPhotoUrl, config.doctorPhotoBgMatched]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const syncConfigNow = useCallback(
    async (cfg = latestConfigRef.current, hiddenIds = latestHiddenIdsRef.current) => {
      if (!isCloudAdmin) return;
      setCloudSyncStatus('saving');
      setCloudSyncError(null);
      try {
        await saveClinicConfigToCloud(cfg, hiddenIds);
        setCloudSyncStatus('saved');
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudSyncError(
          err instanceof Error ? err.message : 'Failed to sync clinic settings.'
        );
      }
    },
    [isCloudAdmin]
  );

  const updateConfig = (next: ClinicSiteConfig) => {
    setConfig(next);
    saveClinicConfig(next);
    if (isCloudAdmin) {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      setCloudSyncStatus('saving');
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void syncConfigNow(next, latestHiddenIdsRef.current);
      }, 1200);
    }
  };

  const handleUploadDoctorPortrait = async (
    url: string | null,
    bgMatched: boolean
  ) => {
    if (!isCloudAdmin) {
      const msg = 'Please sign in with Google in #admin to publish photos publicly.';
      setCloudSyncStatus('error');
      setCloudSyncError(msg);
      throw new Error(msg);
    }

    const optimistic: ClinicSiteConfig = {
      ...latestConfigRef.current,
      doctorPhotoUrl: url,
      doctorPhotoBgMatched: bgMatched,
    };
    setConfig(optimistic);
    saveClinicConfig(optimistic);

    setSyncingPortrait(true);
    setCloudSyncStatus('saving');
    setCloudSyncError(null);
    try {
      const persistedUrl = await saveDoctorPortraitToCloud(url, bgMatched);
      const synced: ClinicSiteConfig = {
        ...latestConfigRef.current,
        doctorPhotoUrl: persistedUrl,
        doctorPhotoBgMatched: bgMatched,
      };
      setConfig(synced);
      saveClinicConfig(synced);
      setCloudSyncStatus('saved');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(
        err instanceof Error ? err.message : 'Failed to upload portrait.'
      );
      throw err;
    } finally {
      setSyncingPortrait(false);
    }
  };

  const handleSaveGalleryItem = async (entry: GalleryEntry) => {
    if (!isCloudAdmin) {
      const msg = 'Please sign in with Google in #admin to publish photos publicly.';
      setCloudSyncStatus('error');
      setCloudSyncError(msg);
      throw new Error(msg);
    }

    const prevGallery = latestConfigRef.current.gallery;
    const existsLocally = prevGallery.some((g) => g.id === entry.id);
    const nextGallery = existsLocally
      ? prevGallery.map((g) => (g.id === entry.id ? entry : g))
      : [entry, ...prevGallery];
    const nextConfig: ClinicSiteConfig = {
      ...latestConfigRef.current,
      gallery: nextGallery,
    };
    setConfig(nextConfig);
    saveClinicConfig(nextConfig);

    setCloudSyncStatus('saving');
    setCloudSyncError(null);
    try {
      const savedEntry = await saveGalleryItemToCloud(entry);
      const syncedGallery = latestConfigRef.current.gallery.map((g) =>
        g.id === entry.id || g.id === savedEntry.id ? savedEntry : g
      );
      const syncedConfig = {...latestConfigRef.current, gallery: syncedGallery};
      setConfig(syncedConfig);
      saveClinicConfig(syncedConfig);
      setCloudSyncStatus('saved');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(
        err instanceof Error ? err.message : 'Failed to publish gallery item.'
      );
      throw err;
    }
  };

  const handleDeleteGalleryItem = async (itemId: string) => {
    if (!isCloudAdmin) return;
    const nextGallery = latestConfigRef.current.gallery.filter(
      (g) => g.id !== itemId
    );
    const nextConfig: ClinicSiteConfig = {
      ...latestConfigRef.current,
      gallery: nextGallery,
    };
    setConfig(nextConfig);
    saveClinicConfig(nextConfig);

    const isDefaultPlate = DEFAULT_CLINIC_CONFIG.gallery.some(
      (g) => g.id === itemId
    );
    const nextHiddenIds = isDefaultPlate
      ? Array.from(new Set([...latestHiddenIdsRef.current, itemId]))
      : latestHiddenIdsRef.current;
    if (isDefaultPlate) {
      setHiddenDefaultGalleryIds(nextHiddenIds);
    }

    setCloudSyncStatus('saving');
    setCloudSyncError(null);
    try {
      await deleteGalleryItemFromCloud(itemId);
      if (isDefaultPlate) {
        await saveClinicConfigToCloud(nextConfig, nextHiddenIds);
      }
      setCloudSyncStatus('saved');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncError(
        err instanceof Error ? err.message : 'Failed to delete gallery item.'
      );
    }
  };

  const handleRestoreBackup = async (restored: ClinicSiteConfig) => {
    setConfig(restored);
    saveClinicConfig(restored);
    setHiddenDefaultGalleryIds([]);

    if (isCloudAdmin) {
      setCloudSyncStatus('saving');
      setCloudSyncError(null);
      try {
        await saveClinicConfigToCloud(restored, []);
        await saveDoctorPortraitToCloud(
          restored.doctorPhotoUrl,
          Boolean(restored.doctorPhotoBgMatched)
        );
        for (const item of restored.gallery.slice(0, 50)) {
          if (item.kind !== 'editorial-plate') {
            await saveGalleryItemToCloud(item);
          }
        }
        setCloudSyncStatus('saved');
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudSyncError(
          err instanceof Error ? err.message : 'Failed to sync restored backup.'
        );
      }
    }
  };

  const handleResetConfig = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const fresh = resetClinicConfig();
    setConfig(fresh);
    setHiddenDefaultGalleryIds([]);
    if (isCloudAdmin) {
      setCloudSyncStatus('saving');
      void resetClinicCloudToDefaults()
        .then(() => setCloudSyncStatus('saved'))
        .catch((err) => {
          setCloudSyncStatus('error');
          setCloudSyncError(
            err instanceof Error ? err.message : 'Failed to reset cloud defaults.'
          );
        });
    }
  };

  const handleConnectGoogle = async () => {
    setCloudSyncError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const allowed = await isCurrentUserAdmin();
      if (!allowed) {
        const signedInEmail = result.user.email || 'this account';
        await signOut(auth);
        setCloudSyncError(
          `Signed in as ${signedInEmail}. Please use ${OWNER_ADMIN_EMAIL}.`
        );
        return;
      }
      setIsCloudAdmin(true);
      unlockOwnerSession();
    } catch (err) {
      setCloudSyncError(
        err instanceof Error ? err.message : 'Unable to connect Google account.'
      );
    }
  };

  const clearAdminUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    if (url.hash === '#admin' || url.hash === '#admin-contact') {
      url.hash = '#home';
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const handleCloseAdmin = () => {
    if (debounceTimerRef.current !== null && isCloudAdmin) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
      void syncConfigNow(latestConfigRef.current, latestHiddenIdsRef.current);
    }
    setAdminUnlocked(false);
    setAdminOpen(false);
    clearAdminUrl();
  };

  const handleLockSession = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    lockOwnerSession();
    setAdminUnlocked(false);
    setIsCloudAdmin(false);
    setAdminOpen(false);
    clearAdminUrl();
    void signOut(auth);
  };

  if (adminOpen) {
    if (!isCloudAdmin || !adminUnlocked) {
      return (
        <AdminLockScreen
          clinicName={config.contact.clinicName}
          checkingAuth={!authReady}
          initialError={authScreenError}
          onUnlock={() => {
            unlockOwnerSession();
            setIsCloudAdmin(true);
            setAdminUnlocked(true);
          }}
          onCancel={handleCloseAdmin}
        />
      );
    }

    return (
      <AdminDashboard
        config={config}
        initialTab={adminInitialTab}
        onUpdate={updateConfig}
        onReset={handleResetConfig}
        onClose={handleCloseAdmin}
        onLockSession={handleLockSession}
        isCloudAdmin={isCloudAdmin}
        cloudAccountEmail={authUser?.email ?? null}
        cloudSyncStatus={cloudSyncStatus}
        cloudSyncError={cloudSyncError}
        onConnectGoogle={handleConnectGoogle}
        onUploadDoctorPortrait={handleUploadDoctorPortrait}
        onSaveGalleryItem={handleSaveGalleryItem}
        onDeleteGalleryItem={handleDeleteGalleryItem}
        onSyncNow={() => syncConfigNow()}
        onRestoreBackup={handleRestoreBackup}
      />
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col matte-forest text-[#F5F1E8] ${
        screenshotCurtainActive ? 'screenshot-curtain-active' : ''
      }`}
    >
      <div className="print-protection-notice">
        Photographs on Dr Bikash Gurung ENT &amp; Rhinoplasty Clinic are protected and cannot be printed or exported.
      </div>
      <MediaProtectionNotice
        notice={protectionNotice}
        onDismiss={dismissProtectionNotice}
      />
      {gmpQuotaExceeded && (
        <div className="bg-amber-950/90 border-b border-amber-500/30 text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-200 hover:text-white"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {isCloudAdmin && cloudSyncError && (
        <div className="bg-amber-950/95 border-b border-amber-500/40 text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 flex items-center justify-center gap-3">
          <span>{cloudSyncError}</span>
          <button
            type="button"
            onClick={() => setCloudSyncError(null)}
            className="underline font-semibold text-amber-200 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <HeaderHero
        config={config}
        canEditPhoto={isCloudAdmin && adminUnlocked}
        syncingPhoto={syncingPortrait}
        onDoctorPhotoChange={(url) => {
          void handleUploadDoctorPortrait(url, Boolean(url)).catch(() => {
            // cloudSyncError banner handles display cleanly
          });
        }}
      />

      <main className="flex-1">
        <ClinicSections config={config} />
        <GallerySection config={config} />
        <ContactAndMapSection
          config={config}
          onConfigureWhatsapp={
            isCloudAdmin && adminUnlocked
              ? () => {
                  setAdminInitialTab('contact');
                  setAdminUnlocked(false);
                  setAdminOpen(true);
                }
              : undefined
          }
        />
      </main>

      <footer className="relative matte-blue-deep text-[#F5F1E8] border-t border-[#DFC388]/20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-serif text-xl font-semibold text-[#F5F1E8]">
              Dr Bikash Gurung ENT &amp; Rhinoplasty Clinic
            </p>
            <p className="mt-1 text-xs text-[#C4D0C8]">
              Padmashree Hospital · Pokhara, Nepal
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#D5DDD7]">
            <a href="#home" className="hover:text-[#DFC388] transition-colors">
              Home
            </a>
            <a href="#about" className="hover:text-[#DFC388] transition-colors">
              About
            </a>
            <a href="#services" className="hover:text-[#DFC388] transition-colors">
              Services
            </a>
            <a href="#gallery" className="hover:text-[#DFC388] transition-colors">
              Gallery
            </a>
            <a href="#contact" className="hover:text-[#DFC388] transition-colors">
              Contact
            </a>
          </div>
        </div>

        {isCloudAdmin && (
          <div className="absolute bottom-3.5 right-4 sm:right-6 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAdminInitialTab('profile');
                setAdminUnlocked(false);
                setAdminOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#DFC388]/25 text-[11px] text-[#DFC388]/90 hover:text-[#DFC388] hover:bg-[#1D3A2A] transition-colors"
            >
              <Settings className="w-3 h-3" />
              <span>Admin Dashboard</span>
            </button>
            <button
              type="button"
              onClick={handleLockSession}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#F5F1E8]/20 text-[11px] text-[#D5DDD7] hover:text-white hover:bg-[#1D3A2A] transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Lock Owner Mode</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
