import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ShieldAlert} from 'lucide-react';

const NOTICE_COOLDOWN_MS = 1800;
const CURTAIN_DURATION_MS = 2600;

export function useMediaProtection(enabled: boolean) {
  const [notice, setNotice] = useState<string | null>(null);
  const [curtainActive, setCurtainActive] = useState(false);

  const noticeTimerRef = useRef<number | null>(null);
  const curtainTimerRef = useRef<number | null>(null);
  const lastNoticeAtRef = useRef<number>(0);

  const triggerNotice = useCallback((message: string, withCurtain = false) => {
    const now = Date.now();
    if (now - lastNoticeAtRef.current > NOTICE_COOLDOWN_MS || withCurtain) {
      lastNoticeAtRef.current = now;
      setNotice(message);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      noticeTimerRef.current = window.setTimeout(() => {
        setNotice(null);
      }, 2800);
    }

    if (withCurtain) {
      setCurtainActive(true);
      if (curtainTimerRef.current !== null) {
        window.clearTimeout(curtainTimerRef.current);
      }
      curtainTimerRef.current = window.setTimeout(() => {
        setCurtainActive(false);
      }, CURTAIN_DURATION_MS);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setNotice(null);
      setCurtainActive(false);
      return;
    }

    const isProtectedTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'img, [data-protected-media="true"], .protected-media, .protected-media-stage'
        )
      );
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
        triggerNotice('Clinic photographs are protected and cannot be saved.');
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
        triggerNotice('Dragging or downloading photographs is disabled.');
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
        triggerNotice('Copying clinic photographs is disabled.');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // Screenshot key detection (PrintScreen / macOS Cmd+Shift+3,4,5 / browser capture shortcut)
      if (
        e.key === 'PrintScreen' ||
        (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(key)) ||
        (mod && e.shiftKey && key === 's')
      ) {
        e.preventDefault();
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('').catch(() => {
            // Clipboard permission may be unavailable; curtain and notice still protect visually.
          });
        }
        triggerNotice(
          'Screenshots of patient photographs are restricted to protect privacy.',
          true
        );
        return;
      }

      // Save page / Print / PDF export
      if (mod && (key === 's' || key === 'p')) {
        e.preventDefault();
        triggerNotice(
          key === 'p'
            ? 'Printing photographs is disabled to protect patient privacy.'
            : 'Saving this page and its photographs is disabled.',
          key === 'p'
        );
        return;
      }

      // DevTools & View Source shortcuts
      if (
        e.key === 'F12' ||
        (mod && key === 'u') ||
        (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
        triggerNotice('Clinic photographs are protected and cannot be downloaded.');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText('').catch(() => {
            // Ignore clipboard errors gracefully.
          });
        }
        triggerNotice(
          'Screenshots of patient photographs are restricted to protect privacy.',
          true
        );
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('copy', handleCopy, true);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('copy', handleCopy, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      if (curtainTimerRef.current !== null) {
        window.clearTimeout(curtainTimerRef.current);
      }
    };
  }, [enabled, triggerNotice]);

  return {
    notice,
    curtainActive,
    dismissNotice: () => setNotice(null),
  };
}

export function MediaProtectionNotice({
  notice,
  onDismiss,
}: {
  notice: string | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onDismiss}
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] sm:max-w-md cursor-pointer rounded-xl bg-[#0B1710]/95 border border-[#DFC388]/45 px-4 py-2.5 shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm text-[#F5F1E8]"
    >
      <ShieldAlert className="w-4 h-4 text-[#DFC388] shrink-0" aria-hidden="true" />
      <span>{notice}</span>
    </div>
  );
}

/**
 * Transparent protection overlay for public photographs.
 * Optional subtle diagonal watermark deters unauthorized reuse of patient images.
 */
export function ProtectedPhotoOverlay({
  watermarked = false,
}: {
  watermarked?: boolean;
}) {
  return (
    <div
      data-protected-media="true"
      aria-hidden="true"
      className={`absolute inset-0 z-[2] select-none ${
        watermarked ? 'protected-watermark' : ''
      }`}
    />
  );
}
