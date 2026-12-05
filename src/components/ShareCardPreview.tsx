'use client';

import type { CardExportOptions } from '@/lib/export-card';
import type { WrappedData } from '@/types/wrapped';
import { LevelBadge } from './LevelBadge';

interface ShareCardPreviewProps {
  data: WrappedData;
  options: CardExportOptions;
}

const THEME_ACCENTS = {
  signal: {
    accent: '#FF5500',
    secondary: '#FF8A33',
    glow: 'rgba(255, 85, 0, 0.22)',
    surface: '#13161F',
  },
  acid: {
    accent: '#B8FF3B',
    secondary: '#3FE08C',
    glow: 'rgba(184, 255, 59, 0.18)',
    surface: '#111819',
  },
  gold: {
    accent: '#FFB800',
    secondary: '#FF7A00',
    glow: 'rgba(255, 184, 0, 0.22)',
    surface: '#171510',
  },
};

function getRangeLabel(range: WrappedData['range']): string {
  if (range === '50') return 'LAST 50 MATCHES';
  if (range === '100') return 'LAST 100 MATCHES';
  if (range === 'year') return `${new Date().getUTCFullYear()} SEASON`;
  return 'ALL-TIME ARCHIVE';
}

export function ShareCardPreview({ data, options }: ShareCardPreviewProps) {
  const palette = THEME_ACCENTS[options.theme];
  const isStory = options.format === 'story';
  const avatarSrc = data.profile.avatar
    ? `/api/avatar?url=${encodeURIComponent(data.profile.avatar)}`
    : '';

  const traits: Array<[string, number]> = [
    ['FIREPOWER', data.archetype.traits.firepower],
    ['PRECISION', data.archetype.traits.precision],
    ['CONSISTENCY', data.archetype.traits.consistency],
    ['IMPACT', data.archetype.traits.impact],
    ['VERSATILITY', data.archetype.traits.versatility],
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[#0B0C0F] p-5 sm:p-6 shadow-2xl transition-all ${
        isStory ? 'mx-auto w-full max-w-[400px]' : 'w-full'
      }`}
      style={{
        backgroundImage: `radial-gradient(circle at 82% 14%, ${palette.glow}, transparent 55%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)`,
        backgroundSize: '100% 100%, 28px 28px, 28px 28px',
      }}
    >
      {/* Header */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-5 w-2 rounded-xs"
            style={{ backgroundColor: palette.accent }}
          />
          <span className="font-display text-lg font-extrabold tracking-wide text-white">
            FACEIT WRAPPED
          </span>
        </div>
        <span className="rounded-md border border-white/12 bg-white/5 px-2.5 py-1 font-mono-num text-[10px] font-semibold tracking-wider text-slate-300">
          {getRangeLabel(data.range)}
        </span>
      </div>

      {/* Player Row */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={data.profile.nickname}
              className="h-12 w-12 shrink-0 rounded-xl border-2 object-cover"
              style={{ borderColor: palette.accent }}
            />
          ) : (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#1B202C] font-display text-xl font-extrabold"
              style={{ borderColor: palette.accent, color: palette.accent }}
            >
              {data.profile.nickname.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate font-display text-2xl font-extrabold leading-none text-white">
              {data.profile.nickname}
            </div>
            <div className="mt-1 truncate font-mono-num text-[11px] text-slate-400">
              {data.profile.country} • {data.profile.region} • {data.profile.elo.toLocaleString()} ELO
            </div>
          </div>
        </div>
        <LevelBadge level={data.profile.skillLevel} size="sm" showElo={false} />
      </div>

      {/* Main Content Layout: Stacked in Story, 2-Column in Wide */}
      <div className={isStory ? 'space-y-4' : 'grid gap-4 lg:grid-cols-12'}>
        <div className={isStory ? 'space-y-4' : 'space-y-4 lg:col-span-7'}>
          {/* Archetype Box */}
          <div
            className="rounded-xl border p-4"
            style={{ backgroundColor: palette.surface, borderColor: palette.accent }}
          >
            <div
              className="font-mono-num text-[10px] font-bold tracking-widest"
              style={{ color: palette.accent }}
            >
              ARCHETYPE // {data.archetype.badge}
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold uppercase leading-none text-white">
              {data.archetype.title}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {data.archetype.description}
            </p>
          </div>

          {/* Core Stats Grid */}
          <div className={`grid gap-2.5 ${isStory ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {[
              { label: 'MATCHES', value: String(data.overview.matches), color: '#FFFFFF' },
              { label: 'WIN RATE', value: `${data.overview.winRate}%`, color: palette.accent },
              { label: 'K/D RATIO', value: data.overview.kd.toFixed(2), color: '#FFFFFF' },
              isStory
                ? {
                    label: 'AVG ADR',
                    value: data.overview.hasAdrData ? String(data.overview.adr) : 'N/A',
                    color: palette.secondary,
                  }
                : { label: 'HEADSHOT %', value: `${data.overview.hsPercent}%`, color: palette.secondary },
              ...(isStory
                ? [
                    { label: 'HEADSHOT %', value: `${data.overview.hsPercent}%`, color: '#FFFFFF' },
                    { label: 'WIN STREAK', value: `${data.streaks.longestWin}W`, color: palette.accent },
                  ]
                : []),
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 p-3"
                style={{ backgroundColor: palette.surface }}
              >
                <div className="font-mono-num text-[10px] font-semibold tracking-wider text-slate-400">
                  {stat.label}
                </div>
                <div
                  className="mt-1 font-mono-num text-xl font-bold"
                  style={{ color: stat.color }}
                >
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={isStory ? 'space-y-3' : 'space-y-3 lg:col-span-5'}>
          {/* Traits DNA */}
          <div
            className="rounded-xl border border-white/10 p-3.5"
            style={{ backgroundColor: palette.surface }}
          >
            <div className="mb-2.5 font-mono-num text-[10px] font-semibold tracking-wider text-slate-400">
              PERFORMANCE DNA
            </div>
            <div className="space-y-2">
              {traits.map(([label, val]) => (
                <div key={label} className="grid grid-cols-[82px_1fr_28px] items-center gap-2">
                  <span className="font-mono-num text-[10px] font-semibold text-slate-300">
                    {label}
                  </span>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${val}%`, backgroundColor: palette.accent }}
                    />
                  </div>
                  <span className="text-right font-mono-num text-[10px] font-bold text-white">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {options.showTopMap && data.maps.bestMap && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <div className="font-mono-num text-[10px] font-semibold tracking-wider text-slate-400">
                SIGNATURE MAP
              </div>
              <div className="mt-0.5 font-display text-lg font-bold uppercase text-white">
                {data.maps.bestMap.map} • {data.maps.bestMap.winRate}% WR ({data.maps.bestMap.matches}G)
              </div>
            </div>
          )}

          {options.showRoast && data.archetype.highlights[0] && (
            <div className="border-l-2 bg-white/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-slate-200" style={{ borderColor: palette.accent }}>
              “{data.archetype.highlights[0]}”
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono-num text-[10px] text-slate-500">
        <span>GENERATED WITH FACEIT WRAPPED</span>
        <span>{data.overview.estimatedHours} HRS IN SERVER</span>
      </div>
    </div>
  );
}
