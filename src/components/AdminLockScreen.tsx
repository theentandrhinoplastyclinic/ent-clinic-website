import React, {useState} from 'react';
import {signInWithPopup, signInWithRedirect, signOut} from 'firebase/auth';
import {ArrowLeft, Globe, Lock} from 'lucide-react';
import {OWNER_ADMIN_EMAIL, auth, googleProvider} from '../firebase';
import {isCurrentUserAdmin} from '../services/clinicCloudSync';

interface AdminLockScreenProps {
  clinicName: string;
  checkingAuth?: boolean;
  initialError?: string | null;
  onUnlock: () => void;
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
  const [signingIn, setSigningIn] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const displayError = error || initialError;
  const busy = signingIn || checkingAuth;

  const mapAuthError = (err: unknown): string => {
    const code = (err as {code?: string})?.code;
    switch (code) {
      case 'auth/unauthorized-domain':
        return `Domain ${window.location.hostname} is not allowlisted for Google Sign-In on this project.`;
      case 'auth/popup-blocked':
        return 'Pop-up was blocked by your browser. Allow pop-ups for this site or use the redirect option below.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in window was closed before completing sign-in.';
      case 'auth/network-request-failed':
        return 'Network error during Google sign-in. Please check your connection and try again.';
      default:
        return err instanceof Error ? err.message : 'Unable to sign in with Google. Please try again.';
    }
  };

  const handleGoogleSignIn = async (forceRedirect = false) => {
    setSigningIn(true);
    setError(null);
    try {
      if (forceRedirect && !isInIframe()) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      const result = await signInWithPopup(auth, googleProvider);
      const allowed = await isCurrentUserAdmin();
      if (allowed) {
        onUnlock();
      } else {
        const signedInEmail = result.user.email || 'this account';
        await signOut(auth);
        setError(
          `Signed in as ${signedInEmail}. Only ${OWNER_ADMIN_EMAIL} can access #admin.`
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
          setError(mapAuthError(redirectErr));
        }
      } else {
        setError(mapAuthError(err));
        if (!isInIframe()) setShowRedirectFallback(true);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen matte-forest text-[#F5F1E8] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl matte-forest-card border border-[#DFC388]/30 p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#1D3A2A] border border-[#DFC388]/35 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-[#DFC388]" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-[#F5F1E8]">
              Clinic Owner Sign-In
            </h1>
            <p className="mt-1 text-xs text-[#C4D0C8]">{clinicName}</p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#D5DDD7] leading-relaxed">
          Verify with Google using your authorized clinic account every time you open{' '}
          <span className="text-[#DFC388]">#admin</span>.
        </p>

        <div className="rounded-xl matte-forest-input border border-[#F5F1E8]/15 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-[#C4D0C8] mb-0.5">
            Authorized Owner Email
          </p>
          <p className="text-xs text-[#DFC388] break-all select-all">
            {OWNER_ADMIN_EMAIL}
          </p>
        </div>

        {displayError && (
          <div
            role="alert"
            className="rounded-xl bg-amber-950/60 border border-amber-400/35 px-4 py-3 text-xs text-amber-200 leading-relaxed"
          >
            {displayError}
          </div>
        )}

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn(false)}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors disabled:opacity-60"
          >
            <Globe className="w-4 h-4" />
            <span>
              {checkingAuth
                ? 'Checking session...'
                : signingIn
                ? 'Signing in with Google...'
                : 'Continue with Google'}
            </span>
          </button>

          {showRedirectFallback && !isInIframe() && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFC388]/35 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] transition-colors disabled:opacity-60"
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
          Only the verified owner Google account can unlock <span className="text-[#C4D0C8]">#admin</span> and publish live changes.
        </p>
      </div>
    </div>
  );
}
