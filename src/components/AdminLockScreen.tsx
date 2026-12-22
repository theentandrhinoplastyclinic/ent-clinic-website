import React, {useState} from 'react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {ArrowLeft, Eye, EyeOff, Globe, Lock, Mail} from 'lucide-react';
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
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSentMessage, setResetSentMessage] = useState<string | null>(null);
  const [googleSigningIn, setGoogleSigningIn] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const currentUser = auth.currentUser;
  const isOwnerSignedIn =
    Boolean(currentUser) &&
    currentUser?.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
  const hasPasswordLinked = Boolean(
    currentUser?.providerData?.some((provider) => provider.providerId === 'password')
  );

  const displayError = error || initialError;
  const busy = verifyingPassword || sendingReset || googleSigningIn || checkingAuth;

  const mapAuthError = (err: unknown): string => {
    const code = (err as {code?: string})?.code;
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'Incorrect password. Please try again or click "Forgot password?" to receive a reset link by email.';
      case 'auth/user-not-found':
        return 'No password is set for this email yet. Sign in with Google below to set one, or click "Forgot password?" to email a setup link.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again, or use "Forgot password?".';
      case 'auth/operation-not-allowed':
        return 'Email & Password sign-in is not enabled yet in Firebase Authentication. Enable it in Firebase Console → Authentication → Sign-in method.';
      case 'auth/unauthorized-domain':
        return `Domain ${window.location.hostname} is not allowlisted in Firebase Authentication → Settings → Authorized domains.`;
      case 'auth/invalid-continue-uri':
      case 'auth/unauthorized-continue-uri':
        return 'Unable to send reset link for this domain. Check Firebase Console → Authentication → Settings → Authorized domains.';
      default:
        return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
    }
  };

  const handlePasswordUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPassword = password;
    if (!cleanedPassword.trim()) {
      setError('Enter your admin password.');
      return;
    }

    setVerifyingPassword(true);
    setError(null);
    setResetSentMessage(null);
    try {
      if (isOwnerSignedIn && currentUser && hasPasswordLinked) {
        const credential = EmailAuthProvider.credential(OWNER_ADMIN_EMAIL, cleanedPassword);
        await reauthenticateWithCredential(currentUser, credential);
      } else {
        const result = await signInWithEmailAndPassword(
          auth,
          OWNER_ADMIN_EMAIL,
          cleanedPassword
        );
        const allowed = await isCurrentUserAdmin();
        if (!allowed) {
          const signedInEmail = result.user.email || 'this account';
          await signOut(auth);
          setError(
            `Signed in as ${signedInEmail}. Please use ${OWNER_ADMIN_EMAIL} to access #admin.`
          );
          return;
        }
      }

      setPassword('');
      onUnlock(true);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleForgotPassword = async () => {
    setSendingReset(true);
    setError(null);
    setResetSentMessage(null);
    try {
      await sendPasswordResetEmail(auth, OWNER_ADMIN_EMAIL);
      setResetSentMessage(
        `A password reset link has been sent to ${OWNER_ADMIN_EMAIL}. Please check your inbox and spam folder.`
      );
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSendingReset(false);
    }
  };

  const handleGoogleSignIn = async (forceRedirect = false) => {
    setGoogleSigningIn(true);
    setError(null);
    setResetSentMessage(null);
    try {
      if (forceRedirect && !isInIframe()) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const allowed = await isCurrentUserAdmin();
      if (allowed) {
        setPassword('');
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
          setError(mapAuthError(redirectErr));
        }
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in window was closed before completing sign-in.');
        if (!isInIframe()) setShowRedirectFallback(true);
      } else {
        setError(mapAuthError(err));
        if (!isInIframe()) setShowRedirectFallback(true);
      }
    } finally {
      setGoogleSigningIn(false);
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
              Clinic Owner Access
            </h1>
            <p className="mt-1 text-xs text-[#C4D0C8]">{clinicName}</p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#D5DDD7] leading-relaxed">
          Enter your password every time you open <span className="text-[#DFC388]">#admin</span>.
          {isOwnerSignedIn && !hasPasswordLinked && (
            <span className="block mt-1.5 text-[#DFC388]">
              No password is set on your account yet—use Google below to sign in and create one, or click Forgot password to email a setup link.
            </span>
          )}
        </p>

        {displayError && (
          <div
            role="alert"
            className="rounded-xl bg-amber-950/60 border border-amber-400/35 px-4 py-3 text-xs text-amber-200 leading-relaxed"
          >
            {displayError}
          </div>
        )}

        {resetSentMessage && (
          <div
            role="status"
            className="rounded-xl bg-[#142A1E] border border-[#DFC388]/40 px-4 py-3 text-xs text-[#DFC388] leading-relaxed"
          >
            {resetSentMessage}
          </div>
        )}

        <form onSubmit={(e) => void handlePasswordUnlock(e)} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#C4D0C8] mb-1">
              Owner Email
            </label>
            <div className="w-full px-3.5 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/15 text-xs text-[#DFC388] break-all select-all">
              {OWNER_ADMIN_EMAIL}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="admin-password-input"
                className="block text-[11px] font-medium text-[#C4D0C8]"
              >
                Password
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleForgotPassword()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DFC388] hover:underline disabled:opacity-50"
              >
                <Mail className="w-3 h-3" />
                <span>{sendingReset ? 'Sending link...' : 'Forgot password?'}</span>
              </button>
            </div>
            <div className="relative">
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your admin password"
                className="w-full px-3.5 py-2.5 pr-10 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E] focus:outline-none focus:border-[#DFC388]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#C4D0C8] hover:text-[#F5F1E8] p-1"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !password.trim()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-bold hover:bg-[#EBD29D] transition-colors disabled:opacity-50"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>
              {checkingAuth
                ? 'Checking session...'
                : verifyingPassword
                ? 'Verifying password...'
                : 'Unlock Admin Panel'}
            </span>
          </button>
        </form>

        <div className="flex items-center gap-3 text-[11px] text-[#96A89E]">
          <div className="h-px flex-1 bg-[#F5F1E8]/12" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#F5F1E8]/12" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogleSignIn(false)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DFC388]/35 bg-[#142A1E]/70 text-[#F5F1E8] text-xs font-semibold hover:bg-[#1D3A2A] transition-colors disabled:opacity-60"
          >
            <Globe className="w-4 h-4 text-[#DFC388]" />
            <span>
              {googleSigningIn ? 'Signing in with Google...' : 'Continue with Google'}
            </span>
          </button>

          {showRedirectFallback && !isInIframe() && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn(true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#DFC388]/30 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] transition-colors disabled:opacity-60"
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
          Forgot password sends a secure reset link directly to <span className="text-[#C4D0C8] break-all">{OWNER_ADMIN_EMAIL}</span>.
        </p>
      </div>
    </div>
  );
}
