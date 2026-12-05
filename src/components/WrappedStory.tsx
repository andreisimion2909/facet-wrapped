'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Copy,
  Crosshair,
  Crown,
  Download,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { downloadWrappedCard, type CardExportOptions, type CardFormat, type CardTheme } from '@/lib/export-card';
import type { WrappedData } from '@/types/wrapped';
import { CountUp } from './CountUp';
import { FullRecapSection } from './FullRecapSection';
import { LevelBadge } from './LevelBadge';
import { ShareCardPreview } from './ShareCardPreview';

interface WrappedStoryProps {
  data: WrappedData;
  initialSlide?: number;
}

const SLIDE_TITLES = [
  'Server Log',
  'Combat DNA',
  'Map Kingdom',
  'Hard-Carry',
  'Clock & Tilt',
  'Squad & Rivals',
  'Archetype',
  'Pro Twin',
  'Card Studio',
];

const LAST_SLIDE = SLIDE_TITLES.length - 1;
const SLIDE_DURATION_MS = 7000;

export function WrappedStory({ data, initialSlide = 0 }: WrappedStoryProps) {
  const [slide, setSlide] = useState(() => Math.max(0, Math.min(LAST_SLIDE, initialSlide)));
  const [paused, setPaused] = useState(initialSlide === LAST_SLIDE);
  const [exportOptions, setExportOptions] = useState<CardExportOptions>({
    format: 'story',
    theme: 'signal',
    showRoast: true,
    showTopMap: true,
  });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedFlex, setCopiedFlex] = useState(false);

  const isSummarySlide = slide === LAST_SLIDE;

  const goNext = useCallback(() => {
    setSlide((s) => (s < LAST_SLIDE ? s + 1 : s));
  }, []);

  const goPrev = useCallback(() => {
    setSlide((s) => (s > 0 ? s - 1 : s));
  }, []);

  // Auto-advance slides 0..6 when not paused
  useEffect(() => {
    if (paused || isSummarySlide) return;
    const timer = window.setTimeout(() => {
      goNext();
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [slide, paused, isSummarySlide, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        if (!isSummarySlide) {
          e.preventDefault();
          goNext();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isSummarySlide]);

  const handleDownload = async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadWrappedCard(data, exportOptions);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Failed to generate PNG card.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyFlex = async () => {
    const bestMapText = data.maps.bestMap
      ? `Best Map: ${data.maps.bestMap.map} (${data.maps.bestMap.winRate}% WR)`
      : '';
    const text = [
      `FACEIT WRAPPED // ${data.profile.nickname} (LVL ${data.profile.skillLevel} • ${data.profile.elo} Elo)`,
      `Archetype: ${data.archetype.title} — ${data.archetype.subtitle}`,
      `Stats: ${data.overview.matches} Matches | ${data.overview.winRate}% WR | ${data.overview.kd.toFixed(2)} K/D | ${data.overview.hsPercent}% HS`,
      bestMapText,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlex(true);
      setTimeout(() => setCopiedFlex(false), 2000);
    } catch {
      setCopiedFlex(false);
    }
  };

  const avatarSrc = data.profile.avatar
    ? `/api/avatar?url=${encodeURIComponent(data.profile.avatar)}`
    : '';

  return (
    <div className="min-h-screen bg-[#0B0C0F] bg-tactical-grid text-[#F3F5F8]">
      {/* Top Story Navigation & Progress */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0C0F]/90 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 py-3">
          {/* 9 Segmented Progress Bars */}
          <div className="mb-3 grid grid-cols-9 gap-1.5" role="tablist" aria-label="Story slides">
            {SLIDE_TITLES.map((title, idx) => {
              const isPast = idx < slide;
              const isCurrent = idx === slide;
              return (
                <button
                  key={title}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Slide ${idx + 1}: ${title}`}
                  onClick={() => setSlide(idx)}
                  className="group relative h-1.5 overflow-hidden rounded-full bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
                >
                  {isPast && <div className="h-full w-full bg-[#FF5500]" />}
                  {isCurrent && (
                    <motion.div
                      key={`${slide}-${paused}`}
                      className="h-full bg-[#FF5500]"
                      initial={{ width: paused || isSummarySlide ? '100%' : '0%' }}
                      animate={{ width: '100%' }}
                      transition={{
                        duration: paused || isSummarySlide ? 0.2 : SLIDE_DURATION_MS / 1000,
                        ease: 'linear',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Search
              </Link>
              <div className="flex items-center gap-2">
                <img
                  src="/logo.png"
                  alt="FACEIT Wrapped"
                  className="hidden h-6 w-6 rounded-md border border-white/10 object-cover sm:block"
                />
                <span className="font-display text-lg font-extrabold uppercase tracking-wide text-white">
                  {data.profile.nickname}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase ${
                    data.source === 'demo'
                      ? 'bg-[#FFB800]/15 text-[#FFB800]'
                      : 'bg-[#B8FF3B]/15 text-[#B8FF3B]'
                  }`}
                >
                  {data.source === 'demo' ? 'DEMO' : 'LIVE API'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden font-mono-num text-xs text-slate-400 sm:inline">
                {slide + 1} / {SLIDE_TITLES.length} • {SLIDE_TITLES[slide]}
              </span>
              {!isSummarySlide && (
                <>
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                    aria-label={paused ? 'Resume story auto-advance' : 'Pause story auto-advance'}
                  >
                    {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSlide(LAST_SLIDE);
                      setPaused(true);
                    }}
                    className="rounded-lg bg-[#FF5500]/15 px-3 py-1.5 text-xs font-semibold text-[#FF5500] transition hover:bg-[#FF5500]/25"
                  >
                    Skip to Card
                  </button>
                </>
              )}
              {isSummarySlide && (
                <button
                  type="button"
                  onClick={() => {
                    setSlide(0);
                    setPaused(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Replay Story
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {/* SLIDE 0: OPENER */}
            {slide === 0 && (
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF5500]/15 blur-3xl" />
                <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5500]/30 bg-[#FF5500]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#FF5500]">
                        <Sparkles className="h-3.5 w-3.5" /> CHAPTER 01 // SERVER LOG
                      </div>
                      <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-1 font-mono-num text-[11px] font-semibold text-slate-300">
                        {data.range === 'all'
                          ? 'ALL-TIME'
                          : data.range === 'year'
                            ? String(new Date().getUTCFullYear())
                            : `LAST ${data.range}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={data.profile.nickname}
                          className="h-20 w-20 rounded-2xl border-2 border-[#FF5500] object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#FF5500] bg-[#0B0C0F] font-display text-3xl font-extrabold text-[#FF5500]">
                          {data.profile.nickname.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h1 className="font-display text-5xl font-extrabold uppercase leading-none text-white sm:text-6xl">
                          {data.profile.nickname}
                        </h1>
                        <p className="mt-1.5 font-mono-num text-sm text-slate-400">
                          {data.profile.country} • {data.profile.region} Region
                        </p>
                      </div>
                    </div>
                    <p className="max-w-xl text-base text-slate-300 sm:text-lg">
                      You queued up, locked in, and left your mark on the server. Here is how your{' '}
                      <span className="font-semibold text-white">{data.overview.matches} matches</span> unfolded.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <LevelBadge level={data.profile.skillLevel} elo={data.profile.elo} size="lg" />
                  </div>
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                      Matches Played
                    </div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-white">
                      <CountUp value={data.overview.matches} />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.overview.wins}W – {data.overview.losses}L ({data.overview.winRate}% WR)
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                      Rounds Contested
                    </div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-[#FF5500]">
                      <CountUp value={data.overview.rounds} />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      Across {data.maps.list.length} maps
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                      Time In Server
                    </div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-[#B8FF3B]">
                      <CountUp value={data.overview.estimatedHours} decimals={1} suffix="h" />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      Estimated CS2 match time
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 1: COMBAT DNA */}
            {slide === 1 && (
              <div className="rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#B8FF3B]/30 bg-[#B8FF3B]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#B8FF3B]">
                  <Crosshair className="h-3.5 w-3.5" /> CHAPTER 02 // COMBAT DNA
                </div>
                <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
                  Raw Firepower & Precision
                </h2>
                <p className="mt-2 max-w-2xl text-slate-300">
                  Every duel, trade, and multi-kill round distilled into your combat signature.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-slate-400">K/D RATIO</div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-[#FF5500]">
                      <CountUp value={data.overview.kd} decimals={2} />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.overview.kills.toLocaleString()} K / {data.overview.deaths.toLocaleString()} D
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-slate-400">AVG ADR</div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-white">
                      {data.overview.hasAdrData ? (
                        <CountUp value={data.overview.adr} decimals={1} />
                      ) : (
                        'N/A'
                      )}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      K/R Ratio: {data.overview.kr.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-slate-400">HEADSHOT RATE</div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-[#B8FF3B]">
                      <CountUp value={data.overview.hsPercent} decimals={1} suffix="%" />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.overview.headshots.toLocaleString()} headshots
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-slate-400">ROUND MVPs</div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-[#FFB800]">
                      <CountUp value={data.overview.mvps} />
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.overview.assists.toLocaleString()} assists
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {[
                    { label: '3K ROUNDS', value: data.overview.tripleKills, color: 'text-white' },
                    { label: '4K ROUNDS', value: data.overview.quadroKills, color: 'text-[#FF8A33]' },
                    { label: 'ACES (5K)', value: data.overview.pentaKills, color: 'text-[#B8FF3B]' },
                  ].map((mk) => (
                    <div
                      key={mk.label}
                      className="flex items-center justify-between rounded-2xl border border-white/8 bg-[#0B0C0F] px-5 py-4"
                    >
                      <span className="font-mono-num text-xs font-semibold tracking-wider text-slate-400">
                        {mk.label}
                      </span>
                      <span className={`font-mono-num text-3xl font-bold ${mk.color}`}>
                        <CountUp value={mk.value} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SLIDE 2: MAP KINGDOM */}
            {slide === 2 && (
              <div className="rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5500]/30 bg-[#FF5500]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#FF5500]">
                  <Crown className="h-3.5 w-3.5" /> CHAPTER 03 // MAP KINGDOM
                </div>
                <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
                  Your Territory & Auto-Ban
                </h2>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#B8FF3B]/30 bg-[#0B0C0F] p-5">
                    <div className="flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[#B8FF3B]">
                      <Crown className="h-3.5 w-3.5" /> BEST PLAYGROUND
                    </div>
                    <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                      {data.maps.bestMap?.map ?? 'N/A'}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.maps.bestMap
                        ? `${data.maps.bestMap.winRate}% WR • ${data.maps.bestMap.avgKd.toFixed(2)} K/D (${data.maps.bestMap.matches}G)`
                        : 'Not enough matches'}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs font-semibold text-[#FF8A33]">
                      MOST QUEUED
                    </div>
                    <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                      {data.maps.mostPlayed?.map ?? 'N/A'}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.maps.mostPlayed
                        ? `${data.maps.mostPlayed.matches} matches • ${data.maps.mostPlayed.callout}`
                        : '—'}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#FF3B5C]/30 bg-[#0B0C0F] p-5">
                    <div className="flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[#FF3B5C]">
                      <ShieldAlert className="h-3.5 w-3.5" /> PERMA-BAN CANDIDATE
                    </div>
                    <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                      {data.maps.worstMap?.map ?? 'None'}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.maps.worstMap
                        ? `${data.maps.worstMap.winRate}% WR across ${data.maps.worstMap.matches} matches`
                        : 'Every map is holding strong'}
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                  {data.maps.list.slice(0, 6).map((m) => (
                    <div key={m.map} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 font-medium text-white">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: m.accentColor }}
                          />
                          <span>{m.map}</span>
                          <span className="font-mono-num text-xs text-slate-400">
                            ({m.matches}G)
                          </span>
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-slate-200">
                          {m.winRate}% WR • {m.avgKd.toFixed(2)} K/D
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.max(6, m.winRate)}%`,
                            backgroundColor: m.accentColor,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SLIDE 3: PEAK & STREAKS */}
            {slide === 3 && (
              <div className="rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FFB800]/30 bg-[#FFB800]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#FFB800]">
                  <Trophy className="h-3.5 w-3.5" /> CHAPTER 04 // HARD-CARRY & PERSONAL BESTS
                </div>
                <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
                  Peak Performance & Clutch DNA
                </h2>

                {data.bestMatch ? (
                  <div className="mt-6 rounded-2xl border border-[#FFB800]/35 bg-[#0B0C0F] p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono-num text-xs uppercase tracking-wider text-[#FFB800]">
                          Peak Performance Match
                          {data.bestMatch.finishedAt > 0 &&
                            ` • ${new Date(data.bestMatch.finishedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}`}
                        </span>
                        <h3 className="mt-1 font-display text-3xl font-extrabold uppercase text-white">
                          {data.bestMatch.map} • {data.bestMatch.score} ({data.bestMatch.won ? 'WIN' : 'LOSS'})
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-xl bg-[#B8FF3B]/15 px-3 py-1.5 font-mono-num text-sm font-bold text-[#B8FF3B]">
                          {data.bestMatch.rating.toFixed(2)} RATING
                        </span>
                        <span className="rounded-xl bg-[#FFB800]/15 px-3 py-1.5 font-mono-num text-sm font-bold text-[#FFB800]">
                          {data.bestMatch.kd.toFixed(2)} K/D
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[11px] text-slate-400">K / D / A</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-white">
                          {data.bestMatch.kills} / {data.bestMatch.deaths} / {data.bestMatch.assists}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[11px] text-slate-400">ADR</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#FF8A33]">
                          {data.bestMatch.adr > 0 ? data.bestMatch.adr.toFixed(1) : 'N/A'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[11px] text-slate-400">HEADSHOTS</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#B8FF3B]">
                          {data.bestMatch.hsPercent}%
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[11px] text-slate-400">MVPs • K/R</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-white">
                          {data.bestMatch.mvps} • {data.bestMatch.kr.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {/* Multi-kills & extended match highlights */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {data.bestMatch.tripleKills > 0 && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          {data.bestMatch.tripleKills}× 3K
                        </span>
                      )}
                      {data.bestMatch.quadroKills > 0 && (
                        <span className="rounded-lg border border-[#FF8A33]/30 bg-[#FF8A33]/10 px-2.5 py-1 font-mono-num text-xs text-[#FF8A33]">
                          {data.bestMatch.quadroKills}× 4K
                        </span>
                      )}
                      {data.bestMatch.pentaKills > 0 && (
                        <span className="rounded-lg border border-[#B8FF3B]/35 bg-[#B8FF3B]/15 px-2.5 py-1 font-mono-num text-xs font-bold text-[#B8FF3B]">
                          {data.bestMatch.pentaKills}× ACE
                        </span>
                      )}
                      {typeof data.bestMatch.entryWins === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          Entry Duels: {data.bestMatch.entryWins}
                          {data.bestMatch.entryCount ? `/${data.bestMatch.entryCount}` : ''}
                        </span>
                      )}
                      {typeof data.bestMatch.clutch1v1Wins === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          1v1 Clutches: {data.bestMatch.clutch1v1Wins}
                          {data.bestMatch.clutch1v1Count ? `/${data.bestMatch.clutch1v1Count}` : ''}
                        </span>
                      )}
                      {typeof data.bestMatch.clutch1v2Wins === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          1v2 Clutches: {data.bestMatch.clutch1v2Wins}
                          {data.bestMatch.clutch1v2Count ? `/${data.bestMatch.clutch1v2Count}` : ''}
                        </span>
                      )}
                      {typeof data.bestMatch.utilityDamage === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          Util DMG: {data.bestMatch.utilityDamage}
                        </span>
                      )}
                      {typeof data.bestMatch.enemiesFlashed === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          Flashed: {data.bestMatch.enemiesFlashed}
                        </span>
                      )}
                      {typeof data.bestMatch.sniperKills === 'number' && (
                        <span className="rounded-lg border border-white/10 bg-[#13161F] px-2.5 py-1 font-mono-num text-xs text-slate-200">
                          AWP/Sniper: {data.bestMatch.sniperKills}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 text-slate-400">No individual match breakdown available.</p>
                )}

                {/* Personal Single-Game Records */}
                {(data.personalBests.mostKills ||
                  data.personalBests.highestAdr ||
                  data.personalBests.highestRating ||
                  data.personalBests.highestHs) && (
                  <div className="mt-6">
                    <div className="mb-3 font-mono-num text-xs uppercase tracking-wider text-slate-400">
                      Single-Game Personal Records
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        {
                          label: 'MOST KILLS',
                          rec: data.personalBests.mostKills,
                          fmt: (v: number) => `${v}`,
                          color: 'text-white',
                        },
                        {
                          label: 'PEAK ADR',
                          rec: data.personalBests.highestAdr,
                          fmt: (v: number) => v.toFixed(1),
                          color: 'text-[#FF5500]',
                        },
                        {
                          label: 'PEAK RATING',
                          rec: data.personalBests.highestRating,
                          fmt: (v: number) => v.toFixed(2),
                          color: 'text-[#B8FF3B]',
                        },
                        {
                          label: 'SHARPEST HS%',
                          rec: data.personalBests.highestHs,
                          fmt: (v: number) => `${v}%`,
                          color: 'text-[#FFB800]',
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-4"
                        >
                          <div className="font-mono-num text-[10px] uppercase tracking-wider text-slate-400">
                            {item.label}
                          </div>
                          <div className={`mt-1.5 font-mono-num text-2xl font-bold ${item.color}`}>
                            {item.rec ? item.fmt(item.rec.value) : '—'}
                          </div>
                          <div className="mt-1 truncate font-mono-num text-[11px] text-slate-500">
                            {item.rec ? `${item.rec.map} • ${item.rec.score}` : 'No data'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clutch, Entry & Utility Mastery (from FACEIT CS2 stats) */}
                {data.advancedStats && (
                  <div className="mt-6 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-xs uppercase tracking-wider text-slate-300">
                        Clutch, Entry & Utility Mastery
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-500">
                        FACEIT CS2 Combat Metrics
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">1v1 CLUTCH</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#B8FF3B]">
                          {data.advancedStats.clutch1v1WinRate > 0
                            ? `${data.advancedStats.clutch1v1WinRate}%`
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          {data.advancedStats.clutch1v1Count > 0
                            ? `${data.advancedStats.clutch1v1Wins} / ${data.advancedStats.clutch1v1Count} won`
                            : 'Win rate'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">1v2 CLUTCH</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-white">
                          {data.advancedStats.clutch1v2WinRate > 0
                            ? `${data.advancedStats.clutch1v2WinRate}%`
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          {data.advancedStats.clutch1v2Count > 0
                            ? `${data.advancedStats.clutch1v2Wins} / ${data.advancedStats.clutch1v2Count} won`
                            : 'Win rate'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">ENTRY WIN %</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#FF5500]">
                          {data.advancedStats.entrySuccessRate > 0
                            ? `${data.advancedStats.entrySuccessRate}%`
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          {data.advancedStats.entryCount > 0
                            ? `${data.advancedStats.entryWins.toLocaleString()} / ${data.advancedStats.entryCount.toLocaleString()}`
                            : data.advancedStats.entryRate > 0
                              ? `${data.advancedStats.entryRate}% attempt rate`
                              : 'Opening duels'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">UTIL DMG / RD</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#FF8A33]">
                          {data.advancedStats.utilityDamagePerRound > 0
                            ? data.advancedStats.utilityDamagePerRound.toFixed(1)
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          {data.advancedStats.utilitySuccessRate > 0
                            ? `${data.advancedStats.utilitySuccessRate}% success`
                            : 'HE & Molotov'}
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">FLASHED / RD</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-[#38BDF8]">
                          {data.advancedStats.enemiesFlashedPerRound > 0
                            ? data.advancedStats.enemiesFlashedPerRound.toFixed(2)
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          Enemies blinded
                        </div>
                      </div>

                      <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                        <div className="font-mono-num text-[10px] text-slate-400">FLASH ACCURACY</div>
                        <div className="mt-1 font-mono-num text-xl font-bold text-white">
                          {data.advancedStats.flashSuccessRate > 0
                            ? `${data.advancedStats.flashSuccessRate}%`
                            : '—'}
                        </div>
                        <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                          Effective flashes
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="flex items-center gap-2 font-mono-num text-xs text-[#B8FF3B]">
                      <Flame className="h-4 w-4" /> LONGEST WIN STREAK
                    </div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-white">
                      {data.streaks.longestWin} Wins
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-[#FF3B5C]">LONGEST LOSS SPIRAL</div>
                    <div className="mt-2 font-mono-num text-4xl font-bold text-white">
                      {data.streaks.longestLoss} Losses
                    </div>
                  </div>
                </div>

                {data.streaks.recentForm.length > 0 && (
                  <div className="mt-6 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                    <div className="mb-3 font-mono-num text-xs uppercase tracking-wider text-slate-400">
                      Recent Form (Latest → Older)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.streaks.recentForm.map((res, idx) => (
                        <span
                          key={idx}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono-num text-xs font-bold ${
                            res === 'W'
                              ? 'bg-[#B8FF3B]/15 text-[#B8FF3B]'
                              : 'bg-[#FF3B5C]/15 text-[#FF3B5C]'
                          }`}
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE 4: CLOCK & TILT */}
            {slide === 4 && (
              <div className="rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#38BDF8]">
                  <Clock className="h-3.5 w-3.5" /> CHAPTER 05 // CLOCK & TILT REPORT
                </div>
                <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
                  When You Gain vs. Bleed Elo
                </h2>
                <p className="mt-2 text-slate-300">
                  Win rate grouped by UTC match completion hour. Know your peak queue window.
                  {data.range === 'all' && data.overview.matches > 200 && (
                    <span className="ml-1.5 font-mono-num text-xs text-slate-400">
                      (Based on latest 200 sampled matches)
                    </span>
                  )}
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#B8FF3B]/30 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-[#B8FF3B]">GOLDEN HOUR</div>
                    <div className="mt-1 font-display text-3xl font-extrabold uppercase text-white">
                      {data.timeOfDay.goldenHour?.label ?? 'Not enough data'}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.timeOfDay.goldenHour
                        ? `${data.timeOfDay.goldenHour.winRate}% WR across ${data.timeOfDay.goldenHour.matches} matches (${data.timeOfDay.goldenHour.hoursLabel})`
                        : '—'}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-[#FF3B5C]/30 bg-[#0B0C0F] p-5">
                    <div className="font-mono-num text-xs text-[#FF3B5C]">DANGER ZONE</div>
                    <div className="mt-1 font-display text-3xl font-extrabold uppercase text-white">
                      {data.timeOfDay.dangerZone?.label ?? 'No tilt window detected'}
                    </div>
                    <div className="mt-1 font-mono-num text-xs text-slate-400">
                      {data.timeOfDay.dangerZone
                        ? `${data.timeOfDay.dangerZone.winRate}% WR across ${data.timeOfDay.dangerZone.matches} matches (${data.timeOfDay.dangerZone.hoursLabel})`
                        : 'Steady performance across hours'}
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {data.timeOfDay.buckets.map((bucket) => {
                    const isGold = data.timeOfDay.goldenHour?.id === bucket.id;
                    const isDanger = data.timeOfDay.dangerZone?.id === bucket.id;
                    const barColor = isGold ? '#B8FF3B' : isDanger ? '#FF3B5C' : '#FF5500';

                    return (
                      <div
                        key={bucket.id}
                        className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#0B0C0F] p-4"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{bucket.label}</div>
                          <div className="font-mono-num text-[11px] text-slate-400">
                            {bucket.hoursLabel}
                          </div>
                        </div>

                        <div className="my-4 flex h-28 items-end">
                          <div className="w-full overflow-hidden rounded-lg bg-white/5 p-1">
                            <div
                              className="w-full rounded-md transition-all"
                              style={{
                                height: `${Math.max(12, Math.round(bucket.winRate))}px`,
                                backgroundColor: bucket.matches > 0 ? barColor : 'rgba(255,255,255,0.1)',
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="font-mono-num text-xl font-bold text-white">
                            {bucket.matches > 0 ? `${bucket.winRate}%` : '—'}
                          </div>
                          <div className="font-mono-num text-[11px] text-slate-400">
                            {bucket.matches} matches
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SLIDE 5: SQUAD & RIVALS */}
            {slide === 5 && (
              <div className="rounded-3xl border border-white/10 bg-[#13161F] p-6 sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5500]/30 bg-[#FF5500]/10 px-3 py-1 font-mono-num text-xs font-semibold text-[#FF5500]">
                    <Users className="h-3.5 w-3.5" /> CHAPTER 06 // SQUAD & RIVALS
                  </div>
                  {data.social.sampledLobbyCount > 0 && (
                    <span className="font-mono-num text-xs text-slate-400">
                      Analyzed from last {data.social.sampledLobbyCount} lobbies
                    </span>
                  )}
                </div>
                <h2 className="mt-4 font-display text-4xl font-extrabold uppercase text-white sm:text-5xl">
                  Your Squad, Synergy & Rivals
                </h2>

                {!data.social.isSoloWarrior && data.social.mostPlayedWith ? (
                  <div className="mt-6 space-y-5">
                    {/* Most-Queued Teammate Spotlight */}
                    <div className="rounded-2xl border border-[#B8FF3B]/35 bg-[#0B0C0F] p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-4">
                          {data.social.mostPlayedWith.avatar ? (
                            <img
                              src={`/api/avatar?url=${encodeURIComponent(data.social.mostPlayedWith.avatar)}`}
                              alt={data.social.mostPlayedWith.nickname}
                              className="h-16 w-16 rounded-2xl border-2 border-[#B8FF3B] object-cover"
                            />
                          ) : (
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#B8FF3B] bg-[#13161F] font-display text-2xl font-extrabold text-[#B8FF3B]">
                              {data.social.mostPlayedWith.nickname.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[#B8FF3B]">
                              Most Queued Teammate
                              {typeof data.social.mostPlayedWith.sharePercent === 'number' &&
                                data.social.mostPlayedWith.sharePercent > 0 &&
                                ` • ${data.social.mostPlayedWith.sharePercent}% of lobbies`}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="font-display text-4xl font-extrabold uppercase leading-none text-white">
                                {data.social.mostPlayedWith.nickname}
                              </span>
                              {data.social.mostPlayedWith.country && (
                                <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono-num text-[10px] text-slate-300">
                                  {data.social.mostPlayedWith.country}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {typeof data.social.mostPlayedWith.skillLevel === 'number' && (
                          <div className="self-start rounded-xl border border-white/10 bg-[#13161F] px-3.5 py-2 sm:self-center">
                            <LevelBadge
                              level={data.social.mostPlayedWith.skillLevel}
                              elo={data.social.mostPlayedWith.elo}
                              size="sm"
                            />
                          </div>
                        )}
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                          <div className="font-mono-num text-[10px] text-slate-400">RECORD TOGETHER</div>
                          <div className="mt-1 font-mono-num text-xl font-bold text-white">
                            {data.social.mostPlayedWith.wins}W –{' '}
                            {data.social.mostPlayedWith.losses ??
                              Math.max(
                                0,
                                data.social.mostPlayedWith.matches - data.social.mostPlayedWith.wins
                              )}
                            L
                          </div>
                          <div className="mt-0.5 font-mono-num text-[11px] text-[#B8FF3B]">
                            {data.social.mostPlayedWith.winRate}% Win Rate ({data.social.mostPlayedWith.matches}G)
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                          <div className="font-mono-num text-[10px] text-slate-400">SYNERGY DELTA</div>
                          <div
                            className={`mt-1 font-mono-num text-xl font-bold ${
                              (data.social.mostPlayedWith.winRateDelta ?? 0) >= 0
                                ? 'text-[#B8FF3B]'
                                : 'text-[#FF3B5C]'
                            }`}
                          >
                            {(data.social.mostPlayedWith.winRateDelta ?? 0) >= 0 ? '+' : ''}
                            {(data.social.mostPlayedWith.winRateDelta ?? 0).toFixed(1)}%
                          </div>
                          <div className="mt-0.5 font-mono-num text-[11px] text-slate-400">
                            vs your {data.overview.winRate}% avg WR
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                          <div className="font-mono-num text-[10px] text-slate-400">YOUR STATS WITH THEM</div>
                          <div className="mt-1 font-mono-num text-xl font-bold text-white">
                            {typeof data.social.mostPlayedWith.avgKdWith === 'number'
                              ? `${data.social.mostPlayedWith.avgKdWith.toFixed(2)} K/D`
                              : '—'}
                          </div>
                          <div className="mt-0.5 font-mono-num text-[11px] text-[#FF8A33]">
                            {typeof data.social.mostPlayedWith.avgAdrWith === 'number'
                              ? `${data.social.mostPlayedWith.avgAdrWith.toFixed(1)} ADR`
                              : 'Shared lobby impact'}
                          </div>
                        </div>

                        <div className="rounded-xl border border-white/8 bg-[#13161F] p-3.5">
                          <div className="font-mono-num text-[10px] text-slate-400">FAVORITE MAP</div>
                          <div className="mt-1 truncate font-display text-2xl font-extrabold uppercase leading-none text-white">
                            {data.social.mostPlayedWith.topMap?.map ?? '—'}
                          </div>
                          <div className="mt-1 font-mono-num text-[11px] text-slate-400">
                            {data.social.mostPlayedWith.topMap
                              ? `${data.social.mostPlayedWith.topMap.winRate}% WR (${data.social.mostPlayedWith.topMap.matches}G)`
                              : 'No map overlap'}
                          </div>
                        </div>
                      </div>

                      {data.social.mostPlayedWith.recentForm &&
                        data.social.mostPlayedWith.recentForm.length > 0 && (
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span className="font-mono-num text-[11px] text-slate-400">
                              Recent games together:
                            </span>
                            {data.social.mostPlayedWith.recentForm.map((r, idx) => (
                              <span
                                key={idx}
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono-num text-[11px] font-bold ${
                                  r === 'W'
                                    ? 'bg-[#B8FF3B]/15 text-[#B8FF3B]'
                                    : 'bg-[#FF3B5C]/15 text-[#FF3B5C]'
                                }`}
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>

                    {/* Top Squad Roster + Highest-WR Duo / Nemesis */}
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="rounded-2xl border border-white/10 bg-[#0B0C0F] p-5">
                        <div className="mb-3 font-mono-num text-xs uppercase tracking-wider text-slate-300">
                          Top Squad Roster
                        </div>
                        <div className="space-y-3">
                          {data.social.topTeammates.map((mate) => (
                            <div
                              key={mate.playerId}
                              className="rounded-xl border border-white/8 bg-[#13161F] p-3"
                            >
                              <div className="flex items-center justify-between gap-2 text-sm">
                                <span className="truncate font-semibold text-white">
                                  {mate.nickname}
                                </span>
                                <span className="shrink-0 font-mono-num text-xs text-slate-300">
                                  {mate.wins}W–{mate.losses ?? mate.matches - mate.wins}L •{' '}
                                  <span
                                    className={
                                      mate.winRate >= 52
                                        ? 'text-[#B8FF3B]'
                                        : mate.winRate < 48
                                          ? 'text-[#FF3B5C]'
                                          : 'text-white'
                                    }
                                  >
                                    {mate.winRate}%
                                  </span>
                                </span>
                              </div>
                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full bg-[#FF5500]"
                                  style={{ width: `${Math.max(8, mate.winRate)}%` }}
                                />
                              </div>
                              {typeof mate.avgKdWith === 'number' && (
                                <div className="mt-1.5 font-mono-num text-[10px] text-slate-400">
                                  {mate.matches} games • Your avg: {mate.avgKdWith.toFixed(2)} K/D
                                  {typeof mate.avgAdrWith === 'number'
                                    ? ` • ${mate.avgAdrWith.toFixed(1)} ADR`
                                    : ''}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {data.social.bestDuo && (
                          <div className="rounded-2xl border border-[#3FE08C]/30 bg-[#0B0C0F] p-5">
                            <div className="font-mono-num text-xs font-semibold text-[#3FE08C]">
                              {data.social.bestDuo.playerId ===
                              data.social.mostPlayedWith.playerId
                                ? 'RIDE-OR-DIE MVP'
                                : 'HIGHEST-WIN-RATE DUO'}
                            </div>
                            <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                              {data.social.bestDuo.nickname}
                            </div>
                            <div className="mt-1 font-mono-num text-xs text-slate-300">
                              {data.social.bestDuo.winRate}% Win Rate across{' '}
                              {data.social.bestDuo.matches} matches
                              {typeof data.social.bestDuo.winRateDelta === 'number' &&
                                ` (${data.social.bestDuo.winRateDelta >= 0 ? '+' : ''}${data.social.bestDuo.winRateDelta.toFixed(1)}% vs solo/avg)`}
                            </div>
                          </div>
                        )}

                        <div className="rounded-2xl border border-[#FF3B5C]/30 bg-[#0B0C0F] p-5">
                          <div className="flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[#FF3B5C]">
                            <Swords className="h-3.5 w-3.5" /> BIGGEST NEMESIS
                          </div>
                          {data.social.nemesis ? (
                            <>
                              <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                                {data.social.nemesis.nickname}
                              </div>
                              <div className="mt-1 font-mono-num text-xs text-slate-300">
                                Beat you in{' '}
                                <span className="text-white">
                                  {data.social.nemesis.lossesAgainst} of{' '}
                                  {data.social.nemesis.matches}
                                </span>{' '}
                                encounters ({data.social.nemesis.lossRate}% loss rate)
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="mt-2 font-display text-3xl font-extrabold uppercase text-white">
                                UNTOUCHED
                              </div>
                              <p className="mt-1 text-xs text-slate-300">
                                No single opponent has farmed you repeatedly across recent matches.
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#B8FF3B]/30 bg-[#0B0C0F] p-6">
                      <div className="font-mono-num text-xs font-semibold text-[#B8FF3B]">
                        SOLO QUEUE WARRIOR
                      </div>
                      <div className="mt-3 font-display text-4xl font-extrabold uppercase text-white">
                        LONE WOLF
                      </div>
                      <p className="mt-2 text-sm text-slate-300">
                        No recurring duo detected in recent lobbies. You trusted random teammates and carried your own Elo.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-[#FF3B5C]/30 bg-[#0B0C0F] p-6">
                      <div className="flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[#FF3B5C]">
                        <Swords className="h-3.5 w-3.5" /> BIGGEST NEMESIS
                      </div>
                      {data.social.nemesis ? (
                        <>
                          <div className="mt-3 font-display text-4xl font-extrabold uppercase text-white">
                            {data.social.nemesis.nickname}
                          </div>
                          <div className="mt-2 font-mono-num text-sm text-slate-300">
                            Beat you in{' '}
                            <span className="text-white">
                              {data.social.nemesis.lossesAgainst} of {data.social.nemesis.matches}
                            </span>{' '}
                            encounters ({data.social.nemesis.lossRate}% loss rate)
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="mt-3 font-display text-4xl font-extrabold uppercase text-white">
                            UNTOUCHED
                          </div>
                          <p className="mt-2 text-sm text-slate-300">
                            No single opponent has farmed you repeatedly across recent matches.
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE 6: ARCHETYPE REVEAL */}
            {slide === 6 && (
              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#13161F] p-6 sm:p-10">
                <div
                  className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl opacity-25"
                  style={{ backgroundColor: data.archetype.accentColor }}
                />
                <div className="relative">
                  <div
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono-num text-xs font-bold"
                    style={{
                      borderColor: `${data.archetype.accentColor}55`,
                      backgroundColor: `${data.archetype.accentColor}1A`,
                      color: data.archetype.accentColor,
                    }}
                  >
                    CHAPTER 07 // {data.archetype.badge}
                  </div>
                  <h2 className="mt-4 font-display text-5xl font-extrabold uppercase leading-none text-white sm:text-7xl">
                    {data.archetype.title}
                  </h2>
                  <p className="mt-1 font-mono-num text-sm uppercase tracking-wider text-slate-400">
                    {data.archetype.subtitle}
                  </p>
                  <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200">
                    {data.archetype.description}
                  </p>

                  <div className="mt-8 grid gap-6 lg:grid-cols-2">
                    <div className="space-y-3 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                      <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                        Playstyle Trait Matrix
                      </div>
                      {(
                        [
                          ['Firepower', data.archetype.traits.firepower],
                          ['Precision', data.archetype.traits.precision],
                          ['Consistency', data.archetype.traits.consistency],
                          ['Impact', data.archetype.traits.impact],
                          ['Versatility', data.archetype.traits.versatility],
                        ] as Array<[string, number]>
                      ).map(([label, val]) => (
                        <div key={label} className="grid grid-cols-[100px_1fr_36px] items-center gap-3">
                          <span className="font-mono-num text-xs text-slate-300">{label}</span>
                          <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${val}%`, backgroundColor: data.archetype.accentColor }}
                            />
                          </div>
                          <span className="text-right font-mono-num text-xs font-bold text-white">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-3 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                      <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                        Scouting Takeaways
                      </div>
                      {data.archetype.highlights.map((quote, idx) => (
                        <div
                          key={idx}
                          className="border-l-2 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                          style={{ borderColor: data.archetype.accentColor }}
                        >
                          {quote}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 7: PRO TWIN COMPARISON */}
            {slide === 7 && (
              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#13161F] p-6 sm:p-10">
                <div
                  className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
                  style={{ backgroundColor: data.proComparison.primary.accentColor }}
                />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono-num text-xs font-bold"
                      style={{
                        borderColor: `${data.proComparison.primary.accentColor}55`,
                        backgroundColor: `${data.proComparison.primary.accentColor}1A`,
                        color: data.proComparison.primary.accentColor,
                      }}
                    >
                      CHAPTER 08 // PRO PLAYSTYLE TWIN
                    </div>
                    <span
                      className="rounded-xl border px-3.5 py-1.5 font-mono-num text-sm font-bold"
                      style={{
                        borderColor: `${data.proComparison.primary.accentColor}55`,
                        backgroundColor: `${data.proComparison.primary.accentColor}1A`,
                        color: data.proComparison.primary.accentColor,
                      }}
                    >
                      {data.proComparison.primary.matchPercent}% PLAYSTYLE MATCH
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-baseline gap-3">
                    <h2 className="font-display text-5xl font-extrabold uppercase leading-none text-white sm:text-7xl">
                      {data.proComparison.primary.name}
                    </h2>
                    <span className="rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 font-mono-num text-xs font-semibold text-slate-200">
                      {data.proComparison.primary.team} • {data.proComparison.primary.country}
                    </span>
                    <span
                      className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-bold uppercase"
                      style={{
                        backgroundColor: `${data.proComparison.primary.accentColor}22`,
                        color: data.proComparison.primary.accentColor,
                      }}
                    >
                      {data.proComparison.primary.role}
                    </span>
                  </div>
                  <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-200">
                    {data.proComparison.primary.tagline}
                  </p>

                  {/* 2-Column Comparison */}
                  <div className="mt-8 grid gap-6 lg:grid-cols-2">
                    {/* Left: Dual Bar Stat Comparison */}
                    <div className="space-y-4 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                          You vs. {data.proComparison.primary.name}
                        </span>
                        <div className="flex items-center gap-3 font-mono-num text-[11px]">
                          <span className="flex items-center gap-1.5 text-white">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: data.proComparison.primary.accentColor }}
                            />
                            You
                          </span>
                          <span className="flex items-center gap-1.5 text-slate-400">
                            <span className="h-2 w-2 rounded-full bg-slate-500" />
                            Pro Benchmark
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {data.proComparison.primary.statComparison.map((row) => (
                          <div key={row.label} className="space-y-1.5">
                            <div className="flex items-center justify-between font-mono-num text-xs">
                              <span className="text-slate-300">{row.label}</span>
                              <span>
                                <span className="font-bold text-white">{row.you}</span>
                                <span className="mx-1.5 text-slate-600">vs</span>
                                <span className="text-slate-400">{row.pro}</span>
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${row.youPct}%`,
                                    backgroundColor: data.proComparison.primary.accentColor,
                                  }}
                                />
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                                <div
                                  className="h-full rounded-full bg-slate-500"
                                  style={{ width: `${row.proPct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right: Why You Match & Shared Maps */}
                    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/8 bg-[#0B0C0F] p-5">
                      <div className="space-y-3">
                        <div className="font-mono-num text-xs uppercase tracking-wider text-slate-400">
                          Why You Play Alike
                        </div>
                        {data.proComparison.primary.whyYouMatch.map((reason, idx) => (
                          <div
                            key={idx}
                            className="border-l-2 bg-white/[0.03] px-4 py-3 text-sm text-slate-200"
                            style={{ borderColor: data.proComparison.primary.accentColor }}
                          >
                            {reason}
                          </div>
                        ))}
                      </div>

                      <div>
                        <div className="mb-2 font-mono-num text-[11px] uppercase tracking-wider text-slate-400">
                          {data.proComparison.primary.name}&apos;s Signature Maps
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {data.proComparison.primary.signatureMaps.map((m) => {
                            const isYours =
                              data.maps.bestMap?.map === m || data.maps.mostPlayed?.map === m;
                            return (
                              <span
                                key={m}
                                className={`rounded-lg border px-2.5 py-1 font-mono-num text-xs ${
                                  isYours
                                    ? 'border-[#B8FF3B]/40 bg-[#B8FF3B]/15 font-semibold text-[#B8FF3B]'
                                    : 'border-white/10 bg-[#13161F] text-slate-300'
                                }`}
                              >
                                {m}
                                {isYours ? ' ★' : ''}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Runner-ups */}
                  {data.proComparison.runnersUp.length > 0 && (
                    <div className="mt-6">
                      <div className="mb-3 font-mono-num text-xs uppercase tracking-wider text-slate-400">
                        Also Similar To
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {data.proComparison.runnersUp.map((alt, idx) => (
                          <div
                            key={alt.id}
                            className="flex items-center justify-between rounded-2xl border border-white/8 bg-[#0B0C0F] px-5 py-4"
                          >
                            <div>
                              <div className="font-mono-num text-[10px] uppercase tracking-wider text-slate-500">
                                #{idx + 2} Match • {alt.role}
                              </div>
                              <div className="mt-0.5 font-display text-2xl font-extrabold uppercase text-white">
                                {alt.name}{' '}
                                <span className="font-mono-num text-xs font-normal text-slate-400">
                                  ({alt.team})
                                </span>
                              </div>
                            </div>
                            <span className="rounded-lg border border-white/12 bg-white/5 px-3 py-1 font-mono-num text-sm font-bold text-slate-200">
                              {alt.matchPercent}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SLIDE 8: SHAREABLE CARD STUDIO + FULL RECAP */}
            {slide === 8 && (
              <div className="space-y-8">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                  {/* Controls */}
                  <div className="space-y-6 rounded-3xl border border-white/10 bg-[#13161F] p-6 lg:col-span-5">
                    <div>
                      <div className="font-mono-num text-xs uppercase tracking-widest text-[#FF5500]">
                        Chapter 09 // Card Studio
                      </div>
                      <h2 className="mt-1 font-display text-4xl font-extrabold uppercase text-white">
                        Export Your Wrapped
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Customize layout, color accent, and overlays, then download a crisp high-DPI PNG.
                      </p>
                    </div>

                    {/* Format */}
                    <div>
                      <div className="mb-2 font-mono-num text-xs uppercase tracking-wider text-slate-400">
                        Card Format
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ['story', 'Story 9:16'],
                            ['wide', 'Wide 16:9'],
                          ] as Array<[CardFormat, string]>
                        ).map(([fmt, label]) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setExportOptions((o) => ({ ...o, format: fmt }))}
                            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                              exportOptions.format === fmt
                                ? 'border-[#FF5500] bg-[#FF5500]/15 text-white'
                                : 'border-white/10 bg-[#0B0C0F] text-slate-400 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Theme */}
                    <div>
                      <div className="mb-2 font-mono-num text-xs uppercase tracking-wider text-slate-400">
                        Color Theme
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            ['signal', 'Signal', '#FF5500'],
                            ['acid', 'Acid', '#B8FF3B'],
                            ['gold', 'Major', '#FFB800'],
                          ] as Array<[CardTheme, string, string]>
                        ).map(([theme, label, hex]) => (
                          <button
                            key={theme}
                            type="button"
                            onClick={() => setExportOptions((o) => ({ ...o, theme }))}
                            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                              exportOptions.theme === theme
                                ? 'border-white/40 bg-white/10 text-white'
                                : 'border-white/10 bg-[#0B0C0F] text-slate-400 hover:text-white'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: hex }}
                            />
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Toggles */}
                    <div className="space-y-2.5">
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B0C0F] px-4 py-3 text-sm text-slate-200">
                        <span>Include Top Map Callout</span>
                        <input
                          type="checkbox"
                          checked={exportOptions.showTopMap}
                          onChange={(e) =>
                            setExportOptions((o) => ({ ...o, showTopMap: e.target.checked }))
                          }
                          className="h-4 w-4 accent-[#FF5500]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0B0C0F] px-4 py-3 text-sm text-slate-200">
                        <span>Include Scouting Quote</span>
                        <input
                          type="checkbox"
                          checked={exportOptions.showRoast}
                          onChange={(e) =>
                            setExportOptions((o) => ({ ...o, showRoast: e.target.checked }))
                          }
                          className="h-4 w-4 accent-[#FF5500]"
                        />
                      </label>
                    </div>

                    {downloadError && (
                      <div className="rounded-xl border border-[#FF3B5C]/40 bg-[#FF3B5C]/10 px-4 py-2.5 text-xs text-[#FF3B5C]">
                        {downloadError}
                      </div>
                    )}

                    <div className="flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownload}
                        disabled={downloading}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5500] px-5 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[#e24b00] disabled:opacity-60"
                      >
                        <Download className="h-4 w-4" />
                        {downloading ? 'Rendering PNG...' : 'Download PNG Card'}
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyFlex}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#0B0C0F] px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
                      >
                        {copiedFlex ? <Check className="h-4 w-4 text-[#B8FF3B]" /> : <Copy className="h-4 w-4" />}
                        {copiedFlex ? 'Copied Flex Summary!' : 'Copy Flex Summary'}
                      </button>
                    </div>
                  </div>

                  {/* Live Card Preview */}
                  <div className="lg:col-span-7">
                    <ShareCardPreview data={data} options={exportOptions} />
                  </div>
                </div>

                {/* Full Scrollable Recap below */}
                <FullRecapSection data={data} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Prev / Next Controls (Slides 0..7) */}
        {!isSummarySlide && (
          <div className="mt-8 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={slide === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#13161F] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Previous
            </button>

            <span className="hidden font-mono-num text-xs text-slate-500 sm:inline">
              Use ← / → or Space to navigate • P to pause
            </span>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5500] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e24b00]"
            >
              {slide === LAST_SLIDE - 1 ? 'Open Card Studio' : 'Next Slide'} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
