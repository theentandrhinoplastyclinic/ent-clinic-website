import React, {useState} from 'react';
import {signInWithPopup, signInWithRedirect, signOut} from 'firebase/auth';
import {ArrowLeft, Globe, Lock} from 'lucide-react';
import {OWNER_ADMIN_EMAIL, auth, googleProvider} from '../firebase';
import {isCurrentUserAdmin} from '../services/clinicCloudSync';

interface AdminLockScreenProps {
  clinicName: string;
  checkingAuth?: boolean;
  initialError?: string | null;
  onUnlock: (viaGoogle?: boolean) => void;
  onCancel: () => void;
}

function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function AdminLockScreen({
  clinicName,
  checkingAuth = false,
  initialError = null,
  onUnlock,
  onCancel,
}: AdminLockScreenProps) {
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const displayError = error || initialError;

  const handleGoogleSignIn = async (forceRedirect = false) => {
    setGoogleSigningIn(true);
    setError(null);
    try {
      if (forceRedirect && !isInIframe()) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const allowed = await isCurrentUserAdmin();
      if (allowed) {
        onUnlock(true);
      } else {
        const signedInEmail = user.email || 'this account';
        await signOut(auth);
        setError(
          `Signed in as ${signedInEmail}. Please use ${OWNER_ADMIN_EMAIL} to publish live updates.`
        );
      }
    } catch (err) {
      const code = (err as {code?: string})?.code;
      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        !isInIframe()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Unable to open Google sign-in.'
          );
        }
      } else if (code === 'auth/popup-closed-by-user') {
        setError(
          'Google sign-in window was closed before completing sign-in.'
        );
        if (!isInIframe()) setShowRedirectFallback(true);
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          `Domain ${window.location.hostname} is not allowlisted in Firebase Authentication → Settings → Authorized domains.`
        );
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
        );
        if (!isInIframe()) setShowRedirectFallback(true);
      }
    } finally {
      setGoogleSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen matte-forest text-[#F5F1E8] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl matte-forest-card border border-[#DFC388]/30 p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1D3A2A] border border-[#DFC388]/35 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-[#DFC388]" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
              Clinic Owner Access
            </h1>
            <p className="mt-1 text-xs text-[#C4D0C8]">{clinicName}</p>
          </div>
        </div>

        <p className="text-sm text-[#D5DDD7] leading-relaxed">
          Sign in with your clinic Google account (
          <span className="text-[#DFC388] break-all">{OWNER_ADMIN_EMAIL}</span>) from any phone or computer so uploaded photos and updates appear live for all public visitors.
        </p>

        {displayError && (
          <div
            role="alert"
            className="rounded-xl bg-amber-950/60 border border-amber-400/35 px-4 py-3 text-xs text-amber-200 leading-relaxed"
          >
            {displayError}
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            disabled={googleSigningIn || checkingAuth}
            onClick={() => void handleGoogleSignIn(false)}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors disabled:opacity-60"
          >
            <Globe className="w-4 h-4" />
            <span>
              {checkingAuth
                ? 'Checking session...'
                : googleSigningIn
                ? 'Signing in with Google...'
                : 'Sign in with Google'}
            </span>
          </button>

          {showRedirectFallback && !isInIframe() && (
            <button
              type="button"
              disabled={googleSigningIn || checkingAuth}
              onClick={() => void handleGoogleSignIn(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFC388]/40 text-xs font-semibold text-[#DFC388] hover:bg-[#1D3A2A] transition-colors disabled:opacity-60"
            >
              <span>Use Full-Page Google Redirect (Mobile)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCancel}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#F5F1E8] hover:bg-[#1D3A2A] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </button>
        </div>

        <p className="text-[11px] text-[#96A89E] leading-relaxed">
          Tip on phones: open this page in Chrome or Safari directly (not inside WhatsApp/Facebook in-app browser) so Google Sign-In works smoothly.
        </p>
      </div>
    </div>
  );
}
