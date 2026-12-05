'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Clock,
  Image as ImageIcon,
  KeyRound,
  Search,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ApiKeyModal, FACEIT_KEY_STORAGE } from '@/components/ApiKeyModal';
import { Footer } from '@/components/Footer';
import { LevelBadge } from '@/components/LevelBadge';
import { DEMO_PROFILE_SUMMARIES } from '@/lib/demo-data';
import type { TimeRange } from '@/types/wrapped';

const RANGES: Array<{ value: TimeRange; label: string }> = [
  { value: '50', label: '50 Games' },
  { value: '100', label: '100 Games' },
  { value: 'year', label: String(new Date().getUTCFullYear()) },
  { value: 'all', label: 'All-Time' },
];

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState('');
  const [range, setRange] = useState<TimeRange>('100');
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [hasSessionKey, setHasSessionKey] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHasSessionKey(Boolean(window.sessionStorage.getItem(FACEIT_KEY_STORAGE)));
    }
    fetch('/api/status')
      .then((res) => res.json())
      .then((body: { hasServerApiKey?: boolean }) => {
        setHasServerKey(Boolean(body.hasServerApiKey));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickname.trim();
    if (!cleaned) {
      setValidationError('Enter a FACEIT nickname or click a Demo Profile below.');
      return;
    }
    setValidationError(null);
    router.push(`/wrapped/${encodeURIComponent(cleaned)}?range=${range}`);
  };

  const launchDemo = (demoNickname: string) => {
    router.push(`/wrapped/${encodeURIComponent(demoNickname)}?range=${range}&demo=1`);
  };

  return (
    <div className="min-h-screen bg-[#0B0C0F] bg-tactical-grid text-[#F3F5F8]">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#0B0C0F]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="FACEIT Wrapped logo"
              className="h-8 w-8 rounded-lg border border-white/10 object-cover"
            />
            <span className="font-display text-2xl font-extrabold uppercase tracking-wider text-white">
              FACEIT WRAPPED
            </span>
            <span className="hidden rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono-num text-[10px] font-semibold text-slate-400 sm:inline">
              CS2 EDITION
            </span>
          </div>

          {hasServerKey === true ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#B8FF3B]/30 bg-[#B8FF3B]/10 px-3.5 py-2 font-mono-num text-xs font-semibold text-[#B8FF3B]">
              <span className="h-2 w-2 rounded-full bg-[#B8FF3B]" />
              <span>Live CS2 Stats</span>
            </div>
          ) : hasServerKey === false ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#13161F] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-[#FF5500]"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasSessionKey ? 'bg-[#B8FF3B]' : 'bg-[#FFB800]'
                }`}
              />
              <KeyRound className="h-3.5 w-3.5 text-[#FF5500]" />
              <span>{hasSessionKey ? 'Session Key Active' : 'Add API Key'}</span>
            </button>
          ) : (
            <div className="h-8 w-28 animate-pulse rounded-xl bg-white/5" aria-hidden="true" />
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#FF5500]/18 blur-3xl" />
          <div className="relative mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5500]/30 bg-[#FF5500]/10 px-3.5 py-1 font-mono-num text-xs font-semibold uppercase tracking-wider text-[#FF5500]">
              <Sparkles className="h-3.5 w-3.5" /> 9-Chapter CS2 Story + Shareable Card
            </div>
            <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-7xl">
              Your FACEIT Season, Unwrapped.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-slate-300 sm:text-lg">
              Turn your CS2 match history into an animated recap: map dominance, peak hard-carries, late-night tilt windows, squad chemistry, and a custom PNG flex card.
            </p>

            {/* Search Form */}
            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Enter exact FACEIT nickname (e.g. s1mple_demo)..."
                    aria-label="FACEIT nickname"
                    className="w-full rounded-2xl border border-white/15 bg-[#0B0C0F] py-4 pl-12 pr-4 text-base text-white placeholder:text-slate-500 focus:border-[#FF5500] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF5500] px-7 py-4 font-display text-xl font-extrabold uppercase tracking-wide text-white transition hover:bg-[#e24b00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
                >
                  Unwrap <ArrowRight className="h-5 w-5" />
                </button>
              </div>

              {validationError && (
                <p className="text-left text-xs font-medium text-[#FF3B5C]" role="alert">
                  {validationError}
                </p>
              )}

              {/* Timeframe Selector */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                  Timeframe:
                </span>
                <div className="inline-flex flex-wrap rounded-xl border border-white/10 bg-[#0B0C0F] p-1">
                  {RANGES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRange(r.value)}
                      className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold transition ${
                        range === r.value
                          ? 'bg-[#FF5500] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Demo Profiles */}
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="font-mono-num text-xs uppercase tracking-widest text-[#B8FF3B]">
                Instant Preview // No API Key Needed
              </div>
              <h2 className="mt-1 font-display text-3xl font-extrabold uppercase text-white">
                Explore Demo Profiles
              </h2>
            </div>
            <p className="text-sm text-slate-400">
              Click any profile to launch the full 9-slide Wrapped experience.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEMO_PROFILE_SUMMARIES.map((demo) => (
              <button
                key={demo.nickname}
                type="button"
                onClick={() => launchDemo(demo.nickname)}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#13161F] p-5 text-left transition hover:-translate-y-0.5 hover:border-white/25 focus-visible:outline-2 focus-visible:outline-[#FF5500]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: `${demo.accentColor}1F`,
                        color: demo.accentColor,
                      }}
                    >
                      {demo.archetype}
                    </span>
                    <LevelBadge level={demo.skillLevel} size="sm" showElo={false} />
                  </div>

                  <div className="mt-4 font-display text-2xl font-extrabold uppercase text-white transition group-hover:text-[#FF5500]">
                    {demo.nickname}
                  </div>
                  <p className="mt-1 font-mono-num text-xs text-slate-400">{demo.tagline}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-3 text-xs font-semibold text-slate-300 group-hover:text-white">
                  <span>Launch Story</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Feature Strip */}
        <section className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Swords,
              title: 'Playstyle Archetype Engine',
              desc: 'Classifies your queue identity—from Final Boss and Mirage Merchant to Midnight Gambler—with a 5-axis performance matrix.',
            },
            {
              icon: Clock,
              title: 'Clock & Tilt Diagnostics',
              desc: 'Spots your highest-win-rate Golden Hour vs. late-night Elo-bleeding sessions across your match history.',
            },
            {
              icon: ImageIcon,
              title: 'High-DPI PNG Card Studio',
              desc: 'Export crisp 9:16 Story or 16:9 Wide summary cards with custom color themes for Discord, X, or Instagram.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-white/8 bg-[#13161F]/70 p-5"
            >
              <feat.icon className="h-5 w-5 text-[#FF5500]" />
              <h3 className="mt-3 font-display text-xl font-bold uppercase text-white">
                {feat.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <Footer />

      {!hasServerKey && (
        <ApiKeyModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSaved={(k) => setHasSessionKey(Boolean(k))}
        />
      )}
    </div>
  );
}
