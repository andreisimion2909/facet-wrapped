'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, ShieldCheck, X } from 'lucide-react';

export const FACEIT_KEY_STORAGE = 'faceit_wrapped_api_key';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (key: string) => void;
}

export function ApiKeyModal({ open, onClose, onSaved }: ApiKeyModalProps) {
  const [value, setValue] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open && typeof window !== 'undefined') {
      setValue(window.sessionStorage.getItem(FACEIT_KEY_STORAGE) ?? '');
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (typeof window !== 'undefined') {
      if (trimmed) {
        window.sessionStorage.setItem(FACEIT_KEY_STORAGE, trimmed);
      } else {
        window.sessionStorage.removeItem(FACEIT_KEY_STORAGE);
      }
    }
    setSavedNotice(true);
    onSaved?.(trimmed);
    setTimeout(() => {
      onClose();
    }, 350);
  };

  const handleClear = () => {
    setValue('');
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(FACEIT_KEY_STORAGE);
    }
    onSaved?.('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#13161F] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-[#FF5500]"
          aria-label="Close API key settings"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5500]/15 text-[#FF5500]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 id="api-key-modal-title" className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Connect Live FACEIT Data
            </h2>
            <p className="text-xs text-slate-400">
              Stored only in your browser session tab — or set <code className="text-slate-300">FACEIT_API_KEY</code> on the server.
            </p>
          </div>
        </div>

        <ol className="mb-5 space-y-2 rounded-xl border border-white/8 bg-[#0B0C0F] p-4 text-sm text-slate-300">
          <li>
            1. Open{' '}
            <a
              href="https://developers.faceit.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#FF5500] underline-offset-4 hover:underline"
            >
              developers.faceit.com <ExternalLink className="h-3.5 w-3.5" />
            </a>{' '}
            and sign in with your FACEIT account.
          </li>
          <li>2. Go to App Studio → Create App → API Keys → copy a Server-side API Key.</li>
          <li>
            3. Paste it below for local testing, or set <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-slate-200">FACEIT_API_KEY</code> in <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-slate-200">.env.local</code> / Vercel Environment Variables so visitors never need a key.
          </li>
        </ol>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="faceit-api-key-input" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              FACEIT Server API Key
            </label>
            <input
              id="faceit-api-key-input"
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="w-full rounded-xl border border-white/12 bg-[#0B0C0F] px-4 py-3 font-mono-num text-sm text-white placeholder:text-slate-600 focus:border-[#FF5500] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              Clear saved key
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/12 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5500] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e24b00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <ShieldCheck className="h-4 w-4" />
                {savedNotice ? 'Saved!' : 'Save API Key'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
