'use client';

import type { WrappedData } from '@/types/wrapped';
import { Crown, Flame, MapPin, ShieldAlert } from 'lucide-react';
import { Footer } from './Footer';

interface FullRecapSectionProps {
  data: WrappedData;
}

function formatDate(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function FullRecapSection({ data }: FullRecapSectionProps) {
  return (
    <section className="mx-auto mt-10 w-full max-w-5xl space-y-8 border-t border-white/10 pt-10">
      <div>
        <div className="font-mono-num text-xs uppercase tracking-widest text-[#FF5500]">
          Full Match Archive
        </div>
        <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-white">
          Map Breakdown & Recent Matches
        </h2>
      </div>

      {/* Map Breakdown */}
      <div className="rounded-2xl border border-white/10 bg-[#13161F] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide text-white">
            <MapPin className="h-4 w-4 text-[#FF5500]" /> Map Pool Performance
          </h3>
          <span className="font-mono-num text-xs text-slate-400">
            {data.maps.list.length} maps played
          </span>
        </div>

        {data.maps.list.length === 0 ? (
          <p className="text-sm text-slate-400">No map-level matches found in this timeframe.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 font-mono-num text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Map</th>
                  <th className="pb-3 px-3">Matches</th>
                  <th className="pb-3 px-3">Record</th>
                  <th className="pb-3 px-3">Win Rate</th>
                  <th className="pb-3 px-3">K/D</th>
                  <th className="pb-3 pl-3 text-right">HS%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.maps.list.map((m) => {
                  const isBest = data.maps.bestMap?.map === m.map;
                  const isWorst = data.maps.worstMap?.map === m.map;
                  return (
                    <tr key={m.map} className="transition hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-medium text-white">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: m.accentColor }}
                          />
                          <span>{m.map}</span>
                          {isBest && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#B8FF3B]/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#B8FF3B]">
                              <Crown className="h-3 w-3" /> BEST
                            </span>
                          )}
                          {isWorst && !isBest && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FF3B5C]/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#FF3B5C]">
                              <ShieldAlert className="h-3 w-3" /> BAN
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-slate-300">{m.matches}</td>
                      <td className="py-3 px-3 font-mono-num text-slate-400">
                        {m.wins}W – {m.losses}L
                      </td>
                      <td className="py-3 px-3 font-mono-num font-semibold text-white">
                        <span className={m.winRate >= 52 ? 'text-[#B8FF3B]' : m.winRate < 48 ? 'text-[#FF3B5C]' : 'text-white'}>
                          {m.winRate}%
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-slate-200">{m.avgKd.toFixed(2)}</td>
                      <td className="py-3 pl-3 text-right font-mono-num text-slate-300">{m.avgHsPercent}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Matches Table */}
      <div className="rounded-2xl border border-white/10 bg-[#13161F] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide text-white">
            <Flame className="h-4 w-4 text-[#FF5500]" /> Recent Match Log
          </h3>
          <span className="font-mono-num text-xs text-slate-400">
            Showing latest {data.matches.length}
          </span>
        </div>

        {data.matches.length === 0 ? (
          <p className="text-sm text-slate-400">No recent matches available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 font-mono-num text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-3">Result</th>
                  <th className="pb-3 px-3">Map</th>
                  <th className="pb-3 px-3">Score</th>
                  <th className="pb-3 px-3">K / D / A</th>
                  <th className="pb-3 px-3">K/D</th>
                  <th className="pb-3 px-3">ADR</th>
                  <th className="pb-3 px-3">HS%</th>
                  <th className="pb-3 pl-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.matches.map((match) => (
                  <tr key={match.matchId} className="transition hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex w-12 items-center justify-center rounded-md py-0.5 font-mono-num text-xs font-bold ${
                          match.won
                            ? 'bg-[#B8FF3B]/15 text-[#B8FF3B]'
                            : 'bg-[#FF3B5C]/15 text-[#FF3B5C]'
                        }`}
                      >
                        {match.won ? 'WIN' : 'LOSS'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-white">{match.map}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-300">{match.score}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-200">
                      {match.kills} / {match.deaths} / {match.assists}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num font-semibold text-white">
                      {match.kd.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-300">
                      {match.adr > 0 ? match.adr.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-300">
                      {match.hsPercent}%
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono-num text-xs text-slate-400">
                      {formatDate(match.finishedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Footer />
    </section>
  );
}
