import React, { useState } from 'react';
import { Eye, EyeOff, Heart, Lock } from 'lucide-react';

interface PasscodeGateProps {
  onUnlock: (passcode: string) => Promise<string | null>;
}

export const PasscodeGate: React.FC<PasscodeGateProps> = ({ onUnlock }) => {
  const [passcode, setPasscode] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passcode.trim();
    if (!trimmed) {
      setError('Please enter your family passcode.');
      return;
    }
    setError('');
    setChecking(true);
    try {
      const errMsg = await onUnlock(trimmed);
      if (errMsg) {
        setError(errMsg);
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-lg w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-800 text-white flex items-center justify-center shadow-xs">
            <Heart className="w-6 h-6 fill-rose-200 text-rose-100" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 font-display">
            Saumya&apos;s Wedding Manager
          </h1>
          <p className="text-sm text-stone-500">
            Enter your Family Passcode to access and sync the shared wedding budget & guest list.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Family Passcode
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={show ? 'text' : 'password'}
                autoFocus
                required
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter family passcode..."
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-700/25 focus:border-rose-700"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
                title={show ? 'Hide passcode' : 'Show passcode'}
              >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && <p className="text-xs text-rose-600 mt-1.5">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={checking}
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-rose-800 text-white hover:bg-rose-900 disabled:opacity-60 shadow-xs cursor-pointer"
          >
            {checking ? 'Verifying Passcode...' : 'Unlock Family Workspace'}
          </button>
        </form>

        <p className="text-[11px] text-center text-stone-400">
          Saved on this device so you only need to enter it once.
        </p>
      </div>
    </div>
  );
};
