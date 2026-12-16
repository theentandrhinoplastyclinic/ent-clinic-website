import React, {useEffect, useState} from 'react';
import {Lock, Settings} from 'lucide-react';
import {AdminDashboard} from './components/AdminDashboard';
import {AdminLockScreen} from './components/AdminLockScreen';
import {ClinicSections} from './components/ClinicSections';
import {ContactAndMapSection} from './components/ContactAndMapSection';
import {GallerySection} from './components/GallerySection';
import {HeaderHero} from './components/HeaderHero';
import {
  ClinicSiteConfig,
  loadClinicConfig,
  resetClinicConfig,
  saveClinicConfig,
} from './data/clinicData';
import {
  isOwnerSessionUnlocked,
  lockOwnerSession,
  unlockOwnerSession,
} from './utils/adminAuth';
import {matchPhotoBackgroundToPage} from './utils/matchPhotoBackground';

function isAdminRouteRequested(): boolean {
  const hash = window.location.hash;
  if (hash === '#admin' || hash === '#admin-contact') return true;
  return new URLSearchParams(window.location.search).has('admin');
}

export default function App() {
  const [config, setConfig] = useState<ClinicSiteConfig>(() => loadClinicConfig());
  const [ownerUnlocked, setOwnerUnlocked] = useState<boolean>(() =>
    isOwnerSessionUnlocked()
  );
  const [adminOpen, setAdminOpen] = useState<boolean>(() => isAdminRouteRequested());
  const [adminInitialTab, setAdminInitialTab] = useState<
    'profile' | 'services' | 'photographs' | 'videos' | 'announcements' | 'contact'
  >(() => (window.location.hash === '#admin-contact' ? 'contact' : 'profile'));
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setGmpQuotaExceeded(true);
    };
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setAdminInitialTab('profile');
        setAdminOpen(true);
      } else if (window.location.hash === '#admin-contact') {
        setAdminInitialTab('contact');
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

  const updateConfig = (next: ClinicSiteConfig) => {
    setConfig(next);
    saveClinicConfig(next);
  };

  const handleResetConfig = () => {
    const fresh = resetClinicConfig();
    setConfig(fresh);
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
    setAdminOpen(false);
    clearAdminUrl();
  };

  const handleLockSession = () => {
    lockOwnerSession();
    setOwnerUnlocked(false);
    setAdminOpen(false);
    clearAdminUrl();
  };

  if (adminOpen) {
    if (!ownerUnlocked) {
      return (
        <AdminLockScreen
          clinicName={config.contact.clinicName}
          configPasscodeHash={config.adminPasscodeHash}
          onUnlock={() => {
            unlockOwnerSession();
            setOwnerUnlocked(true);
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
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col matte-forest text-[#F5F1E8]">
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

      <HeaderHero
        config={config}
        canEditPhoto={ownerUnlocked}
        onDoctorPhotoChange={(url) =>
          updateConfig({
            ...config,
            doctorPhotoUrl: url,
            doctorPhotoBgMatched: Boolean(url),
          })
        }
      />

      <main className="flex-1">
        <ClinicSections config={config} />
        <GallerySection config={config} />
        <ContactAndMapSection
          config={config}
          onConfigureWhatsapp={
            ownerUnlocked
              ? () => {
                  setAdminInitialTab('contact');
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

        {ownerUnlocked && (
          <div className="absolute bottom-3.5 right-4 sm:right-6 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAdminInitialTab('profile');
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
