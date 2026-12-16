import React, {useState} from 'react';
import {ArrowLeft, Eye, EyeOff, Lock} from 'lucide-react';
import {verifyAdminPasscode} from '../utils/adminAuth';

interface AdminLockScreenProps {
  clinicName: string;
  configPasscodeHash?: string;
  onUnlock: () => void;
  onCancel: () => void;
}

export function AdminLockScreen({
  clinicName,
  configPasscodeHash,
  onUnlock,
  onCancel,
}: AdminLockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Enter the owner passcode.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const valid = await verifyAdminPasscode(passcode, configPasscodeHash);
      if (valid) {
        onUnlock();
      } else {
        setError('Incorrect owner passcode.');
      }
    } finally {
      setChecking(false);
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
          Enter your clinic owner passcode to unlock the Admin Dashboard and photo management controls.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="owner-passcode"
              className="block text-xs font-medium text-[#D5DDD7] mb-1.5"
            >
              Owner Passcode
            </label>
            <div className="relative">
              <input
                id="owner-passcode"
                type={showPasscode ? 'text' : 'password'}
                autoFocus
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter passcode"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-lg matte-forest-input border border-[#F5F1E8]/20 text-sm text-[#F5F1E8] placeholder:text-[#96A89E]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#C4D0C8] hover:text-[#F5F1E8]"
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-amber-300" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="submit"
              disabled={checking}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] transition-colors disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{checking ? 'Verifying...' : 'Unlock Admin'}</span>
            </button>

            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#F5F1E8] hover:bg-[#1D3A2A] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Website</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
