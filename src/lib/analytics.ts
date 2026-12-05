import { getMapMeta, normalizeMapName } from './maps';
import { matchProPlayer } from './pro-comparison';
import type {
  AdvancedCombatStats,
  ArchetypeResult,
  ArchetypeTraits,
  BestMatchDetails,
  MapSummary,
  NormalizedMatch,
  PersonalBestRecord,
  PersonalBests,
  PlayerProfile,
  RivalRecord,
  TeammateRecord,
  TimeBucket,
  TimeRange,
  WrappedData,
  WrappedOverview,
} from '@/types/wrapped';

export interface LifetimeAggregate {
  matches: number;
  wins: number;
  winRate: number;
  kd: number;
  kr: number;
  adr: number;
  hsPercent: number;
  longestWinStreak: number;
  kills: number;
  deaths: number;
  assists: number;
  rounds: number;
  headshots: number;
  mvps: number;
  tripleKills: number;
  quadroKills: number;
  pentaKills: number;
  maps: MapSummary[];
}

export interface AnalyticsInput {
  source: 'live' | 'demo';
  range: TimeRange;
  profile: PlayerProfile;
  matches: NormalizedMatch[];
  teammates?: TeammateRecord[];
  rivals?: RivalRecord[];
  lifetimeFallback?: {
    matches?: number;
    wins?: number;
    winRate?: number;
    kd?: number;
    hsPercent?: number;
    longestWinStreak?: number;
  };
  lifetimeAggregate?: LifetimeAggregate;
  advancedStats?: AdvancedCombatStats | null;
  bestMatchExtra?: Partial<BestMatchDetails>;
  sampledLobbyCount?: number;
}

/**
 * Converts a Unix timestamp in seconds or milliseconds to milliseconds.
 */
export function normalizeTimestampMs(ts: number | string | undefined | null): number {
  if (typeof ts === 'string') {
    const trimmed = ts.trim();
    if (!trimmed) return 0;
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum) && asNum > 0) {
      return asNum < 1e12 ? Math.round(asNum * 1000) : Math.round(asNum);
    }
    const parsedDate = Date.parse(trimmed);
    return Number.isFinite(parsedDate) && parsedDate > 0 ? Math.round(parsedDate) : 0;
  }
  if (!ts || !Number.isFinite(ts) || ts <= 0) {
    return 0;
  }
  return ts < 1e12 ? Math.round(ts * 1000) : Math.round(ts);
}

/**
 * Parses numeric strings from FACEIT stats payloads safely without returning NaN.
 */
export function safeNum(value: number | string | undefined | null, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[,%\s]/g, '').trim();
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function roundTo(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function computeOverview(
  matches: NormalizedMatch[],
  lifetimeFallback?: AnalyticsInput['lifetimeFallback']
): WrappedOverview {
  if (matches.length === 0) {
    const fbMatches = lifetimeFallback?.matches ?? 0;
    const fbWins = lifetimeFallback?.wins ?? 0;
    return {
      matches: fbMatches,
      wins: fbWins,
      losses: Math.max(0, fbMatches - fbWins),
      winRate: fbMatches > 0 ? roundTo((fbWins / fbMatches) * 100, 1) : (lifetimeFallback?.winRate ?? 0),
      rounds: fbMatches * 22,
      estimatedHours: roundTo((fbMatches * 38) / 60, 1),
      kills: 0,
      deaths: 0,
      assists: 0,
      kd: lifetimeFallback?.kd ?? 0,
      kr: 0,
      adr: 0,
      headshots: 0,
      hsPercent: lifetimeFallback?.hsPercent ?? 0,
      mvps: 0,
      tripleKills: 0,
      quadroKills: 0,
      pentaKills: 0,
      hasAdrData: false,
    };
  }

  let wins = 0;
  let rounds = 0;
  let kills = 0;
  let deaths = 0;
  let assists = 0;
  let headshots = 0;
  let hsSum = 0;
  let adrSum = 0;
  let adrCount = 0;
  let krSum = 0;
  let mvps = 0;
  let tripleKills = 0;
  let quadroKills = 0;
  let pentaKills = 0;

  for (const m of matches) {
    if (m.won) wins += 1;
    rounds += Math.max(0, m.rounds);
    kills += Math.max(0, m.kills);
    deaths += Math.max(0, m.deaths);
    assists += Math.max(0, m.assists);
    headshots += Math.max(0, m.headshots);
    hsSum += Math.max(0, m.hsPercent);
    krSum += Math.max(0, m.kr);
    if (m.adr > 0) {
      adrSum += m.adr;
      adrCount += 1;
    }
    mvps += Math.max(0, m.mvps);
    tripleKills += Math.max(0, m.tripleKills);
    quadroKills += Math.max(0, m.quadroKills);
    pentaKills += Math.max(0, m.pentaKills);
  }

  const totalMatches = matches.length;
  const losses = totalMatches - wins;
  const winRate = roundTo((wins / totalMatches) * 100, 1);
  const kd = deaths > 0 ? roundTo(kills / deaths, 2) : roundTo(kills, 2);
  const kr = rounds > 0 ? roundTo(kills / rounds, 2) : roundTo(krSum / totalMatches, 2);
  const hasAdrData = adrCount > 0;
  const adr = hasAdrData ? roundTo(adrSum / adrCount, 1) : 0;
  const hsPercent =
    kills > 0 && headshots > 0
      ? roundTo((headshots / kills) * 100, 1)
      : roundTo(hsSum / totalMatches, 1);

  // Average CS2 match length ~38 mins (scales nicely with round count when available)
  const totalMinutes = rounds > 0 ? rounds * 1.75 : totalMatches * 38;
  const estimatedHours = roundTo(totalMinutes / 60, 1);

  return {
    matches: totalMatches,
    wins,
    losses,
    winRate,
    rounds,
    estimatedHours,
    kills,
    deaths,
    assists,
    kd,
    kr,
    adr,
    headshots,
    hsPercent,
    mvps,
    tripleKills,
    quadroKills,
    pentaKills,
    hasAdrData,
  };
}

function computeMaps(matches: NormalizedMatch[]): WrappedData['maps'] {
  if (matches.length === 0) {
    return {
      list: [],
      mostPlayed: null,
      bestMap: null,
      worstMap: null,
    };
  }

  const grouped = new Map<
    string,
    {
      matches: number;
      wins: number;
      kills: number;
      deaths: number;
      adrSum: number;
      adrCount: number;
      hsSum: number;
    }
  >();

  for (const m of matches) {
    const mapName = normalizeMapName(m.map);
    const entry = grouped.get(mapName) ?? {
      matches: 0,
      wins: 0,
      kills: 0,
      deaths: 0,
      adrSum: 0,
      adrCount: 0,
      hsSum: 0,
    };
    entry.matches += 1;
    if (m.won) entry.wins += 1;
    entry.kills += m.kills;
    entry.deaths += m.deaths;
    if (m.adr > 0) {
      entry.adrSum += m.adr;
      entry.adrCount += 1;
    }
    entry.hsSum += m.hsPercent;
    grouped.set(mapName, entry);
  }

  const list: MapSummary[] = Array.from(grouped.entries()).map(([map, agg]) => {
    const meta = getMapMeta(map);
    const losses = agg.matches - agg.wins;
    return {
      map,
      matches: agg.matches,
      wins: agg.wins,
      losses,
      winRate: roundTo((agg.wins / agg.matches) * 100, 1),
      avgKd: agg.deaths > 0 ? roundTo(agg.kills / agg.deaths, 2) : roundTo(agg.kills, 2),
      avgAdr: agg.adrCount > 0 ? roundTo(agg.adrSum / agg.adrCount, 1) : 0,
      avgHsPercent: roundTo(agg.hsSum / agg.matches, 1),
      accentColor: meta.accentColor,
      callout: meta.callout,
    };
  });

  return summarizeMapList(list);
}

function summarizeMapList(list: MapSummary[]): WrappedData['maps'] {
  if (list.length === 0) {
    return {
      list: [],
      mostPlayed: null,
      bestMap: null,
      worstMap: null,
    };
  }

  const sorted = [...list].sort((a, b) => b.matches - a.matches || b.winRate - a.winRate);
  const mostPlayed = sorted[0] ?? null;
  const totalMatches = sorted.reduce((s, m) => s + m.matches, 0);
  const minSample = Math.max(3, Math.min(20, Math.floor(totalMatches * 0.03)));

  const scaledEligible = sorted.filter((m) => m.matches >= minSample);
  const baseEligible = sorted.filter((m) => m.matches >= 3);
  const pool =
    scaledEligible.length > 0
      ? scaledEligible
      : baseEligible.length > 0
        ? baseEligible
        : sorted;

  const byBest = [...pool].sort(
    (a, b) => b.winRate - a.winRate || b.avgKd - a.avgKd || b.matches - a.matches
  );
  const bestMap = byBest[0] ?? null;

  const byWorst = [...pool].sort(
    (a, b) => a.winRate - b.winRate || a.avgKd - b.avgKd || b.matches - a.matches
  );
  const worstMap = byWorst.find((m) => m.map !== bestMap?.map) ?? null;

  return {
    list: sorted,
    mostPlayed,
    bestMap,
    worstMap,
  };
}

function computeStreaks(
  sortedMatchesNewestFirst: NormalizedMatch[],
  lifetimeLongestWin?: number
): WrappedData['streaks'] {
  if (sortedMatchesNewestFirst.length === 0) {
    return {
      longestWin: lifetimeLongestWin ?? 0,
      longestLoss: 0,
      current: null,
      recentForm: [],
    };
  }

  // Chronological order (oldest -> newest) for streak scanning
  const chrono = [...sortedMatchesNewestFirst].reverse();
  let longestWin = 0;
  let longestLoss = 0;
  let curWin = 0;
  let curLoss = 0;

  for (const m of chrono) {
    if (m.won) {
      curWin += 1;
      curLoss = 0;
      if (curWin > longestWin) longestWin = curWin;
    } else {
      curLoss += 1;
      curWin = 0;
      if (curLoss > longestLoss) longestLoss = curLoss;
    }
  }

  const newest = sortedMatchesNewestFirst[0];
  const streakType: 'W' | 'L' = newest.won ? 'W' : 'L';
  let currentCount = 0;
  for (const m of sortedMatchesNewestFirst) {
    if ((m.won && streakType === 'W') || (!m.won && streakType === 'L')) {
      currentCount += 1;
    } else {
      break;
    }
  }

  const recentForm = sortedMatchesNewestFirst
    .slice(0, 12)
    .map((m): 'W' | 'L' => (m.won ? 'W' : 'L'));

  return {
    longestWin: Math.max(longestWin, lifetimeLongestWin ?? 0),
    longestLoss,
    current: { type: streakType, count: currentCount },
    recentForm,
  };
}

/**
 * Estimates an HLTV 2.0-style performance rating from a normalized match box score.
 */
export function estimateMatchRating(match: NormalizedMatch): number {
  const rounds = Math.max(1, match.rounds);
  const kpr = match.kills / rounds;
  const dpr = match.deaths / rounds;
  const apr = match.assists / rounds;
  const adr = match.adr > 0 ? match.adr : kpr * 105;
  const impact = Math.max(0.2, 2.13 * kpr + 0.42 * apr - 0.41);
  const kastEst = Math.min(95, Math.max(45, 52 + kpr * 26 + apr * 20 - dpr * 14));
  const rating =
    0.0073 * kastEst +
    0.3591 * kpr -
    0.5329 * dpr +
    0.2372 * impact +
    0.0032 * adr +
    0.1587;

  return roundTo(Math.max(0.2, rating), 2);
}

/**
 * Selects the single highest-impact carry match from a normalized match array.
 */
export function selectBestMatch(matches: NormalizedMatch[]): NormalizedMatch | null {
  if (matches.length === 0) return null;

  let best = matches[0];
  let bestScore = -Infinity;

  for (const m of matches) {
    const score =
      m.kills * 2.2 +
      m.kd * 18 +
      (m.adr > 0 ? m.adr * 0.35 : 0) +
      m.mvps * 3 +
      m.tripleKills * 4 +
      m.quadroKills * 8 +
      m.pentaKills * 15 +
      (m.won ? 12 : 0);

    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }

  return best;
}

function computeBestMatch(
  matches: NormalizedMatch[],
  extra?: Partial<BestMatchDetails>
): BestMatchDetails | null {
  const best = selectBestMatch(matches);
  if (!best) return null;
  return {
    ...best,
    ...(extra ?? {}),
    rating: extra?.rating ?? estimateMatchRating(best),
  };
}

function toPersonalBest(
  match: NormalizedMatch | undefined,
  value: number
): PersonalBestRecord | null {
  if (!match || !Number.isFinite(value) || value <= 0) return null;
  return {
    value,
    map: match.map,
    score: match.score,
    won: match.won,
  };
}

function computePersonalBests(matches: NormalizedMatch[]): PersonalBests {
  if (matches.length === 0) {
    return {
      mostKills: null,
      highestAdr: null,
      highestRating: null,
      highestHs: null,
    };
  }

  const byKills = [...matches].sort((a, b) => b.kills - a.kills || b.kd - a.kd)[0];
  const adrMatches = matches.filter((m) => m.adr > 0);
  const byAdr = [...adrMatches].sort((a, b) => b.adr - a.adr || b.kills - a.kills)[0];
  const byRating = [...matches]
    .map((m) => ({ m, rating: estimateMatchRating(m) }))
    .sort((a, b) => b.rating - a.rating || b.m.kills - a.m.kills)[0];

  const hsEligible = matches.filter((m) => m.kills >= 10 && m.hsPercent > 0);
  const hsPool = hsEligible.length > 0 ? hsEligible : matches.filter((m) => m.hsPercent > 0);
  const byHs = [...hsPool].sort((a, b) => b.hsPercent - a.hsPercent || b.kills - a.kills)[0];

  return {
    mostKills: toPersonalBest(byKills, byKills?.kills ?? 0),
    highestAdr: toPersonalBest(byAdr, byAdr ? roundTo(byAdr.adr, 1) : 0),
    highestRating: byRating ? toPersonalBest(byRating.m, byRating.rating) : null,
    highestHs: toPersonalBest(byHs, byHs ? roundTo(byHs.hsPercent, 1) : 0),
  };
}

function computeTimeOfDay(matches: NormalizedMatch[]): WrappedData['timeOfDay'] {
  const buckets: TimeBucket[] = [
    { id: 'morning', label: 'Morning Grind', hoursLabel: '06:00–11:59', matches: 0, wins: 0, winRate: 0 },
    { id: 'afternoon', label: 'Afternoon', hoursLabel: '12:00–17:59', matches: 0, wins: 0, winRate: 0 },
    { id: 'prime', label: 'Prime Time', hoursLabel: '18:00–23:59', matches: 0, wins: 0, winRate: 0 },
    { id: 'latenight', label: 'Late Night', hoursLabel: '00:00–05:59', matches: 0, wins: 0, winRate: 0 },
  ];

  for (const m of matches) {
    if (!m.finishedAt) continue;
    const hour = new Date(m.finishedAt).getUTCHours();
    let idx = 2;
    if (hour >= 6 && hour < 12) idx = 0;
    else if (hour >= 12 && hour < 18) idx = 1;
    else if (hour >= 18 && hour <= 23) idx = 2;
    else idx = 3;

    buckets[idx].matches += 1;
    if (m.won) buckets[idx].wins += 1;
  }

  for (const b of buckets) {
    b.winRate = b.matches > 0 ? roundTo((b.wins / b.matches) * 100, 1) : 0;
  }

  const withMinMatches = buckets.filter((b) => b.matches >= 3);
  const pool = withMinMatches.length > 0 ? withMinMatches : buckets.filter((b) => b.matches > 0);

  if (pool.length === 0) {
    return { buckets, goldenHour: null, dangerZone: null };
  }

  const sortedHigh = [...pool].sort((a, b) => b.winRate - a.winRate || b.matches - a.matches);
  const sortedLow = [...pool].sort((a, b) => a.winRate - b.winRate || b.matches - a.matches);

  const goldenHour = sortedHigh[0] ?? null;
  const dangerZone =
    sortedLow[0] && goldenHour && sortedLow[0].id !== goldenHour.id ? sortedLow[0] : null;

  return { buckets, goldenHour, dangerZone };
}

function computeSocial(
  teammates: TeammateRecord[] = [],
  rivals: RivalRecord[] = [],
  overallWinRate = 50,
  sampledLobbyCount = 0
): WrappedData['social'] {
  const enriched = teammates.map((t) => ({
    ...t,
    losses: t.losses ?? Math.max(0, t.matches - t.wins),
    winRateDelta:
      typeof t.winRateDelta === 'number'
        ? t.winRateDelta
        : roundTo(t.winRate - overallWinRate, 1),
  }));

  const frequentDuos = enriched.filter((t) => t.matches >= 2);
  const duoPool = frequentDuos.length > 0 ? frequentDuos : enriched;

  const mostPlayedWith =
    [...duoPool].sort((a, b) => b.matches - a.matches || b.winRate - a.winRate)[0] ?? null;

  const eligibleBestDuo = enriched.filter((t) => t.matches >= 3);
  const bestDuoPool = eligibleBestDuo.length > 0 ? eligibleBestDuo : duoPool;
  const bestDuo =
    [...bestDuoPool].sort((a, b) => b.winRate - a.winRate || b.matches - a.matches)[0] ?? null;

  const topTeammates = [...enriched]
    .sort((a, b) => b.matches - a.matches || b.winRate - a.winRate)
    .slice(0, 4);

  const nemesisPool = rivals.filter((r) => r.matches >= 2 && r.lossesAgainst >= 2);
  const nemesis =
    [...nemesisPool].sort(
      (a, b) => b.lossesAgainst - a.lossesAgainst || b.lossRate - a.lossRate
    )[0] ??
    [...rivals].sort((a, b) => b.lossesAgainst - a.lossesAgainst)[0] ??
    null;

  const isSoloWarrior = !mostPlayedWith || mostPlayedWith.matches < 2;

  return {
    bestDuo,
    mostPlayedWith,
    topTeammates,
    sampledLobbyCount,
    nemesis,
    isSoloWarrior,
  };
}

function computeTraits(
  overview: WrappedOverview,
  maps: WrappedData['maps'],
  matches: NormalizedMatch[]
): ArchetypeTraits {
  const firepower = clamp(
    (overview.kd / 1.55) * 60 + (overview.hasAdrData ? (overview.adr / 105) * 40 : (overview.kr / 0.9) * 40)
  );
  const precision = clamp((overview.hsPercent / 68) * 100);
  const impact = clamp(
    (overview.winRate / 65) * 45 +
      Math.min(
        55,
        ((overview.tripleKills + overview.quadroKills * 2 + overview.pentaKills * 4) /
          Math.max(1, overview.matches)) *
          22
      )
  );

  // Consistency based on K/D variance across matches
  let consistency = clamp((overview.winRate / 60) * 65 + 20);
  if (matches.length >= 4) {
    const meanKd = matches.reduce((s, m) => s + m.kd, 0) / matches.length;
    const variance =
      matches.reduce((s, m) => s + (m.kd - meanKd) ** 2, 0) / matches.length;
    const stdDev = Math.sqrt(variance);
    consistency = clamp(100 - stdDev * 65 + (overview.winRate >= 50 ? 10 : 0));
  }

  const activeMaps = maps.list.filter((m) => m.matches >= 2).length;
  const topMapShare =
    maps.mostPlayed && overview.matches > 0
      ? maps.mostPlayed.matches / overview.matches
      : 1;
  const versatility = clamp(activeMaps * 14 + (1 - topMapShare) * 45);

  return {
    firepower,
    precision,
    consistency,
    impact,
    versatility,
  };
}

function classifyArchetype(
  profile: PlayerProfile,
  overview: WrappedOverview,
  maps: WrappedData['maps'],
  streaks: WrappedData['streaks'],
  timeOfDay: WrappedData['timeOfDay'],
  social: WrappedData['social'],
  traits: ArchetypeTraits
): ArchetypeResult {
  const safeMatches = Math.max(1, overview.matches);
  const topMap = maps.mostPlayed;
  const topMapShare = topMap ? topMap.matches / safeMatches : 0;
  const activeMaps = maps.list.filter((m) => m.matches >= 3).length;

  const totalTimedMatches = Math.max(
    1,
    timeOfDay.buckets.reduce((sum, b) => sum + b.matches, 0)
  );
  const lateNight = timeOfDay.buckets.find((b) => b.id === 'latenight');
  const lateNightShare = lateNight ? lateNight.matches / totalTimedMatches : 0;

  const bigMultiRate = (overview.quadroKills + overview.pentaKills * 3) / safeMatches;
  const mvpRate = overview.mvps / safeMatches;
  const assistRate = overview.assists / safeMatches;

  const highlights: string[] = [];

  if (topMap && topMapShare >= 0.42) {
    highlights.push(
      `${Math.round(topMapShare * 100)}% of your matches were on ${topMap.map} (${topMap.winRate}% WR).`
    );
  } else if (maps.bestMap) {
    highlights.push(
      `Your deadliest playground was ${maps.bestMap.map} with a ${maps.bestMap.winRate}% win rate.`
    );
  }

  if (timeOfDay.dangerZone && timeOfDay.goldenHour) {
    highlights.push(
      `You win ${timeOfDay.goldenHour.winRate}% in ${timeOfDay.goldenHour.label} vs ${timeOfDay.dangerZone.winRate}% during ${timeOfDay.dangerZone.label}.`
    );
  } else if (streaks.longestWin >= 4) {
    highlights.push(
      `Unstoppable peak: you strung together a ${streaks.longestWin}-match win streak.`
    );
  }

  if (social.bestDuo && !social.isSoloWarrior) {
    highlights.push(
      `With ${social.bestDuo.nickname}, your squad hit a ${social.bestDuo.winRate}% win rate across ${social.bestDuo.matches} maps.`
    );
  } else {
    highlights.push(
      `Pure solo-queue grit: ${overview.mvps.toLocaleString()} MVPs and ${overview.kills.toLocaleString()} frags earned on your own terms.`
    );
  }

  interface ScoredArchetype extends Omit<ArchetypeResult, 'traits' | 'highlights'> {
    score: number;
  }

  const candidates: ScoredArchetype[] = [
    {
      id: 'final-boss',
      title: 'THE FINAL BOSS',
      subtitle: 'Server-Wide Raid Encounter',
      badge: 'S-TIER CARRY',
      accentColor: '#FF5500',
      description:
        'Opponents check the lobby before knife round and immediately regret queuing. Relentless firepower paired with winning impact.',
      score:
        overview.kd >= 1.28 && overview.winRate >= 56 && profile.skillLevel >= 9
          ? 85 + (overview.kd - 1.28) * 35 + (overview.winRate - 56) * 1.4
          : 0,
    },
    {
      id: 'map-merchant',
      title: `${(topMap?.map ?? 'MIRAGE').toUpperCase()} MERCHANT`,
      subtitle: 'One-Map Specialist',
      badge: 'MAP ARCHITECT',
      accentColor: topMap?.accentColor ?? '#FF8A33',
      description: `Why learn seven maps when you already own ${topMap?.map ?? 'Mirage'}? You know every pixel line-up, timing, and pre-fire angle on the server.`,
      score:
        topMap && topMapShare >= 0.44 && overview.matches >= 4
          ? 74 + (topMapShare - 0.44) * 90
          : 0,
    },
    {
      id: 'midnight-gambler',
      title: 'MIDNIGHT GAMBLER',
      subtitle: 'After-Hours Elo Chaser',
      badge: 'DEGEN QUEUE',
      accentColor: '#FF3B5C',
      description:
        'You told yourself "one last win before bed" three hours ago. High-variance 2 AM lobbies are where your legend was forged.',
      score:
        (lateNight?.matches ?? 0) >= 6 &&
        (lateNightShare >= 0.28 ||
          (timeOfDay.dangerZone?.id === 'latenight' &&
            (timeOfDay.goldenHour?.winRate ?? 0) - (lateNight?.winRate ?? 0) >= 6))
          ? 64 +
            Math.min(
              22,
              lateNightShare * 35 + (timeOfDay.dangerZone?.id === 'latenight' ? 10 : 0)
            )
          : 0,
    },
    {
      id: 'headshot-machine',
      title: 'HEADSHOT MACHINE',
      subtitle: 'Crosshair Placement Purist',
      badge: 'TAP SURGEON',
      accentColor: '#B8FF3B',
      description: `A lethal ${overview.hsPercent}% headshot rate. Why spray body shots when first-bullet accuracy ends the duel instantly?`,
      score:
        overview.hsPercent >= 55
          ? 62 + Math.min(24, (overview.hsPercent - 55) * 1.8)
          : 0,
    },
    {
      id: 'awp-turret',
      title: 'BODY-SHOT TURRET',
      subtitle: 'Big Green & Spray Merchant',
      badge: 'CHEST SEEKER',
      accentColor: '#F5B841',
      description: `${overview.kd.toFixed(2)} K/D with only ${overview.hsPercent}% headshots. Heads are overrated when AWP chest tags and disciplined sprays drop everyone anyway.`,
      score:
        overview.kd >= 1.08 && overview.hsPercent > 0 && overview.hsPercent <= 40
          ? 62 + Math.min(24, (40 - overview.hsPercent) * 1.6 + (overview.kd - 1.08) * 16)
          : 0,
    },
    {
      id: 'stat-padder',
      title: 'K/D MERCHANT',
      subtitle: 'Top Frag, Red History',
      badge: 'UNCARRYABLE LOBBIES',
      accentColor: '#C084FC',
      description: `Posting a ${overview.kd.toFixed(2)} K/D while stuck at a ${overview.winRate}% win rate. Either your teammates are allergic to trading or you love saving for next round.`,
      score:
        overview.kd >= 1.1 && overview.winRate <= 48.5
          ? 62 + Math.min(22, (overview.kd - 1.1) * 28 + (48.5 - overview.winRate) * 1.6)
          : 0,
    },
    {
      id: 'entry-demon',
      title: 'ENTRY DEMON',
      subtitle: 'First Contact Disruptor',
      badge: 'SPACE CREATOR',
      accentColor: '#FF5500',
      description:
        'First into the site, first to crack the defense open. Relentless damage output and high kills-per-round turn stalemates into round wins.',
      score:
        overview.hasAdrData && overview.adr >= 94 && overview.kr >= 0.8
          ? 58 + Math.min(22, (overview.adr - 94) * 1.5 + (overview.kr - 0.8) * 40)
          : 0,
    },
    {
      id: 'highlight-hunter',
      title: 'HIGHLIGHT HUNTER',
      subtitle: 'Clip-Reel Machine',
      badge: 'MULTI-KILL DEMON',
      accentColor: '#FF8A33',
      description: `${overview.quadroKills.toLocaleString()} 4Ks and ${overview.pentaKills.toLocaleString()} Aces—you do not settle for single trades when an entire site execute can be shut down.`,
      score:
        bigMultiRate >= 0.55 && overview.quadroKills + overview.pentaKills >= 4
          ? 56 + Math.min(20, (bigMultiRate - 0.55) * 30 + 6)
          : 0,
    },
    {
      id: 'chaos-agent',
      title: 'CHAOS AGENT',
      subtitle: '30-Bomb or 6-18 Coin Flip',
      badge: 'MAX VARIANCE',
      accentColor: '#FF3B5C',
      description:
        'No one—not even you—knows which version of you loads into the server tonight. Peak highs, brutal spirals, zero boring games.',
      score:
        traits.consistency <= 44 || streaks.longestLoss >= 6
          ? 54 +
            Math.min(18, Math.max(0, 44 - traits.consistency) * 1.1) +
            Math.min(14, Math.max(0, streaks.longestLoss - 5) * 3)
          : 0,
    },
    {
      id: 'mvp-magnet',
      title: 'MVP MAGNET',
      subtitle: 'Round-Winning Closer',
      badge: 'STAR PLAYER',
      accentColor: '#FFB800',
      description: `Averaging ${mvpRate.toFixed(1)} MVPs per match (${overview.mvps.toLocaleString()} total). When rounds get decided, your name owns the banner.`,
      score: mvpRate >= 3.3 ? 55 + (mvpRate - 3.3) * 16 : 0,
    },
    {
      id: 'ice-cold-closer',
      title: 'ICE-COLD CLOSER',
      subtitle: 'High-Leverage Winner',
      badge: 'CLUTCH GENE',
      accentColor: '#FFB800',
      description: `A ${overview.winRate}% win rate with a ${streaks.longestWin}-match heater. Converting tight late rounds and overtime maps is your signature.`,
      score:
        overview.winRate >= 53 && streaks.longestWin >= 5
          ? 57 + Math.min(22, (overview.winRate - 53) * 1.6 + (streaks.longestWin - 5) * 2.2)
          : 0,
    },
    {
      id: 'duo-merchant',
      title: 'POWER DUO',
      subtitle: 'Two-Man Wrecking Crew',
      badge: 'SYNERGY LOCK',
      accentColor: '#3FE08C',
      description: `You and ${social.bestDuo?.nickname ?? 'your duo'} hit a ${social.bestDuo?.winRate ?? overview.winRate}% win rate together. Why trust randoms when two-man chemistry farms Elo?`,
      score:
        !social.isSoloWarrior &&
        social.bestDuo &&
        social.bestDuo.matches >= 8 &&
        social.bestDuo.winRate >= 58
          ? 58 + (social.bestDuo.winRate - 58) * 1.5 + Math.min(12, social.bestDuo.matches * 0.4)
          : 0,
    },
    {
      id: 'lone-wolf',
      title: 'LONE WOLF',
      subtitle: 'Solo Queue Climber',
      badge: 'NO STACK NEEDED',
      accentColor: '#38BDF8',
      description: `Zero regular stack, ${overview.winRate}% win rate, and ${overview.kd.toFixed(2)} K/D. You queue solo into four strangers and still find a way to win.`,
      score:
        social.isSoloWarrior && overview.winRate >= 51 && overview.kd >= 1.05
          ? 52 +
            Math.min(9, (overview.winRate - 51) * 0.9) +
            Math.min(6, (overview.kd - 1.05) * 15)
          : 0,
    },
    {
      id: 'map-nomad',
      title: 'MAP POOL NOMAD',
      subtitle: 'Every Veto, Every Site',
      badge: '7-MAP FLEX',
      accentColor: '#3FE08C',
      description: `${activeMaps} maps in active rotation with no crutch pick. Captains love queuing with you because you never force a veto.`,
      score:
        activeMaps >= 6 && topMapShare <= 0.28 && traits.versatility >= 78
          ? 53 + Math.min(13, (activeMaps - 5) * 2.5 + (0.28 - topMapShare) * 30)
          : 0,
    },
    {
      id: 'unsung-anchor',
      title: 'UNSUNG ANCHOR',
      subtitle: 'Utility & Site Foundation',
      badge: 'TEAM BACKBONE',
      accentColor: '#38BDF8',
      description:
        'Flash assists, solo site holds, and selfless trades. Your teammates get the highlight clips because you set up the entire round.',
      score:
        assistRate >= 4.2 && overview.kd < 1.08
          ? 60 + Math.min(20, (assistRate - 4.2) * 10 + (1.08 - overview.kd) * 20)
          : 0,
    },
    {
      id: 'ranked-grinder',
      title: 'RANKED GRINDER',
      subtitle: 'Relentless Queue Veteran',
      badge: 'IRON MENTAL',
      accentColor: '#FF5500',
      description:
        'Win streak or tilt spiral, you stay locked in and hit Accept again. Consistency and pure rep volume keep your Elo moving.',
      score: 45,
    },
  ];

  candidates.sort((a, b) => b.score - a.score);
  const winner = candidates[0];

  return {
    id: winner.id,
    title: winner.title,
    subtitle: winner.subtitle,
    badge: winner.badge,
    accentColor: winner.accentColor,
    description: winner.description,
    traits,
    highlights: highlights.slice(0, 3),
  };
}

/**
 * Computes the complete FACEIT Wrapped analytics payload from normalized match and player data.
 */
export function computeWrappedAnalytics(input: AnalyticsInput): WrappedData {
  const sortedMatches = [...input.matches].sort((a, b) => b.finishedAt - a.finishedAt);

  const sampledOverview = computeOverview(sortedMatches, input.lifetimeFallback);
  const ltAgg = input.lifetimeAggregate;
  const useCareerTotals =
    input.range === 'all' && Boolean(ltAgg && ltAgg.matches > 0);

  let overview = sampledOverview;
  if (useCareerTotals && ltAgg) {
    const matches = ltAgg.matches;
    const wins = Math.min(matches, Math.max(0, ltAgg.wins));
    const losses = Math.max(0, matches - wins);
    const winRate =
      ltAgg.winRate > 0
        ? roundTo(ltAgg.winRate, 1)
        : matches > 0
          ? roundTo((wins / matches) * 100, 1)
          : 0;
    const rounds = ltAgg.rounds > 0 ? ltAgg.rounds : matches * 22;
    const estimatedHours =
      ltAgg.rounds > 0 ? roundTo((ltAgg.rounds * 1.75) / 60, 1) : roundTo((matches * 38) / 60, 1);
    const adr = ltAgg.adr > 0 ? roundTo(ltAgg.adr, 1) : sampledOverview.adr;
    const hasAdrData = adr > 0;

    overview = {
      matches,
      wins,
      losses,
      winRate,
      rounds,
      estimatedHours,
      kills: ltAgg.kills,
      deaths: ltAgg.deaths,
      assists: ltAgg.assists,
      kd: ltAgg.kd > 0 ? roundTo(ltAgg.kd, 2) : sampledOverview.kd,
      kr:
        ltAgg.kr > 0
          ? roundTo(ltAgg.kr, 2)
          : rounds > 0 && ltAgg.kills > 0
            ? roundTo(ltAgg.kills / rounds, 2)
            : sampledOverview.kr,
      adr,
      headshots: ltAgg.headshots,
      hsPercent: ltAgg.hsPercent > 0 ? roundTo(ltAgg.hsPercent, 1) : sampledOverview.hsPercent,
      mvps: ltAgg.mvps,
      tripleKills: ltAgg.tripleKills,
      quadroKills: ltAgg.quadroKills,
      pentaKills: ltAgg.pentaKills,
      hasAdrData,
    };
  }

  const maps =
    useCareerTotals && ltAgg && ltAgg.maps.length > 0
      ? summarizeMapList(ltAgg.maps)
      : computeMaps(sortedMatches);

  const longestWinHint =
    useCareerTotals && ltAgg
      ? Math.max(ltAgg.longestWinStreak, input.lifetimeFallback?.longestWinStreak ?? 0)
      : input.lifetimeFallback?.longestWinStreak;

  const streaks = computeStreaks(sortedMatches, longestWinHint);
  const bestMatch = computeBestMatch(sortedMatches, input.bestMatchExtra);
  const personalBests = computePersonalBests(sortedMatches);
  const timeOfDay = computeTimeOfDay(sortedMatches);
  const social = computeSocial(
    input.teammates,
    input.rivals,
    overview.winRate,
    input.sampledLobbyCount ?? sortedMatches.length
  );
  const traits = computeTraits(overview, maps, sortedMatches);
  const archetype = classifyArchetype(
    input.profile,
    overview,
    maps,
    streaks,
    timeOfDay,
    social,
    traits
  );
  const proComparison = matchProPlayer({
    overview,
    maps,
    advancedStats: input.advancedStats ?? null,
    traits,
  });

  return {
    source: input.source,
    range: input.range,
    generatedAt: new Date().toISOString(),
    profile: input.profile,
    overview,
    maps,
    streaks,
    bestMatch,
    personalBests,
    advancedStats: input.advancedStats ?? null,
    timeOfDay,
    social,
    archetype,
    proComparison,
    matches: sortedMatches.slice(0, 25),
  };
}
