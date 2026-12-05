import {
  computeWrappedAnalytics,
  normalizeTimestampMs,
  safeNum,
  selectBestMatch,
  type LifetimeAggregate,
} from './analytics';
import { getMapMeta, normalizeMapName } from './maps';
import type {
  AdvancedCombatStats,
  BestMatchDetails,
  MapSummary,
  NormalizedMatch,
  PlayerProfile,
  RivalRecord,
  TeammateRecord,
  TimeRange,
  WrappedData,
} from '@/types/wrapped';

const FACEIT_BASE_URL = 'https://open.faceit.com/data/v4';
const FETCH_TIMEOUT_MS = 10000;

export type FaceitErrorCode =
  | 'MISSING_API_KEY'
  | 'INVALID_API_KEY'
  | 'PLAYER_NOT_FOUND'
  | 'NO_CS2_DATA'
  | 'RATE_LIMITED'
  | 'UPSTREAM_ERROR';

export class FaceitApiError extends Error {
  code: FaceitErrorCode;
  status: number;

  constructor(code: FaceitErrorCode, message: string, status: number) {
    super(message);
    this.name = 'FaceitApiError';
    this.code = code;
    this.status = status;
  }
}

interface FaceitPlayerResponse {
  player_id: string;
  nickname: string;
  avatar?: string;
  country?: string;
  activated_at?: string;
  games?: {
    cs2?: {
      skill_level?: number;
      faceit_elo?: number;
      region?: string;
    };
  };
}

interface FaceitStatSegment {
  type?: string;
  mode?: string;
  label?: string;
  stats?: Record<string, unknown>;
}

interface FaceitLifetimeStatsResponse {
  lifetime?: Record<string, unknown>;
  segments?: FaceitStatSegment[];
}

interface FaceitMatchStatsResponse {
  items?: Array<{
    stats?: Record<string, unknown>;
  }>;
}

interface FaceitHistoryPlayer {
  player_id: string;
  nickname: string;
  avatar?: string;
}

interface FaceitHistoryResponse {
  items?: Array<{
    match_id: string;
    teams?: {
      faction1?: { players?: FaceitHistoryPlayer[] };
      faction2?: { players?: FaceitHistoryPlayer[] };
    };
    results?: {
      winner?: 'faction1' | 'faction2' | string;
    };
  }>;
}

async function faceitGet<T>(path: string, apiKey: string, allow404 = false): Promise<T | null> {
  const res = await fetch(`${FACEIT_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (res.status === 404 && allow404) {
    return null;
  }

  if (res.status === 401 || res.status === 403) {
    throw new FaceitApiError(
      'INVALID_API_KEY',
      'FACEIT API key was rejected. Check your Server API key at developers.faceit.com.',
      401
    );
  }

  if (res.status === 404) {
    throw new FaceitApiError('PLAYER_NOT_FOUND', 'Player not found on FACEIT.', 404);
  }

  if (res.status === 429) {
    throw new FaceitApiError(
      'RATE_LIMITED',
      'FACEIT API rate limit reached. Wait a few seconds and try again.',
      429
    );
  }

  if (!res.ok) {
    throw new FaceitApiError(
      'UPSTREAM_ERROR',
      `FACEIT API returned status ${res.status}.`,
      502
    );
  }

  return (await res.json()) as T;
}

function normalizeFaceitMatch(raw: Record<string, unknown>, idx: number): NormalizedMatch {
  const kills = safeNum(raw['Kills'] as string);
  const deaths = safeNum(raw['Deaths'] as string);
  const assists = safeNum(raw['Assists'] as string);
  const rounds = Math.max(1, safeNum(raw['Rounds'] as string, 22));
  const kdRaw = safeNum(raw['K/D Ratio'] as string);
  const kd = kdRaw > 0 ? kdRaw : deaths > 0 ? Math.round((kills / deaths) * 100) / 100 : kills;
  const krRaw = safeNum(raw['K/R Ratio'] as string);
  const kr = krRaw > 0 ? krRaw : Math.round((kills / rounds) * 100) / 100;
  const adr = safeNum(raw['ADR'] as string, 0);
  const headshots = safeNum(raw['Headshots'] as string);
  const hsPercent = safeNum(raw['Headshots %'] as string);
  const mvps = safeNum(raw['MVPs'] as string);
  const tripleKills = safeNum(raw['Triple Kills'] as string);
  const quadroKills = safeNum(raw['Quadro Kills'] as string);
  const pentaKills = safeNum(raw['Penta Kills'] as string);
  const resultVal = String(raw['Result'] ?? '').trim();
  const won = resultVal === '1' || resultVal.toLowerCase() === 'true';
  const finishedAt = normalizeTimestampMs(
    (raw['Match Finished At'] as number | string | undefined) ??
    (raw['Updated At'] as number | string | undefined) ??
    (raw['Created At'] as number | string | undefined)
  );

  return {
    matchId: String(raw['Match Id'] ?? `faceit-match-${idx}`),
    map: normalizeMapName(String(raw['Map'] ?? 'Unknown')),
    won,
    score: String(raw['Score'] ?? (won ? '13 / 9' : '9 / 13'))
      .replace('/', ' / ')
      .replace(/\s+/g, ' ')
      .trim(),
    rounds,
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
    finishedAt,
  };
}

function parsePercentageField(
  rawAvgCandidates: unknown[],
  rawTotal: unknown,
  matches: number,
  headshots = 0,
  kills = 0
): number {
  for (const candidate of rawAvgCandidates) {
    const val = safeNum(candidate as string);
    if (val > 0 && val <= 100) {
      return Math.round(val * 10) / 10;
    }
  }
  if (kills > 0 && headshots > 0) {
    return Math.min(100, Math.round((headshots / kills) * 1000) / 10);
  }
  const total = safeNum(rawTotal as string);
  if (total > 0 && matches > 0) {
    return Math.min(100, Math.max(0, Math.round((total / matches) * 10) / 10));
  }
  return 0;
}

function parseRatioField(
  rawAvg: unknown,
  rawSumOrVal: unknown,
  numerator: number,
  denominator: number,
  matches: number,
  maxSane: number
): number {
  const avg = safeNum(rawAvg as string);
  if (avg > 0 && avg <= maxSane) {
    return Math.round(avg * 100) / 100;
  }
  if (denominator > 0 && numerator > 0) {
    return Math.round((numerator / denominator) * 100) / 100;
  }
  const raw = safeNum(rawSumOrVal as string);
  if (raw > 0) {
    if (raw <= maxSane) return Math.round(raw * 100) / 100;
    if (matches > 0) return Math.round((raw / matches) * 100) / 100;
  }
  return 0;
}

export function buildLifetimeAggregate(
  statsPayload: FaceitLifetimeStatsResponse | null
): LifetimeAggregate | undefined {
  if (!statsPayload) return undefined;

  const lt = statsPayload.lifetime ?? {};
  const rawSegments = statsPayload.segments ?? [];
  const allMapSegments = rawSegments.filter(
    (s) => s.type?.toLowerCase() === 'map' && s.label && s.stats
  );
  const fiveVFiveSegments = allMapSegments.filter(
    (s) => s.mode?.toLowerCase() === '5v5'
  );
  const chosenSegments = fiveVFiveSegments.length > 0 ? fiveVFiveSegments : allMapSegments;

  const mapAgg = new Map<
    string,
    {
      matches: number;
      wins: number;
      kills: number;
      deaths: number;
      assists: number;
      rounds: number;
      headshots: number;
      mvps: number;
      tripleKills: number;
      quadroKills: number;
      pentaKills: number;
      adrWeightedSum: number;
      adrMatches: number;
      hsWeightedSum: number;
      hsMatches: number;
      kdWeightedSum: number;
      kdMatches: number;
    }
  >();

  let segMatches = 0;
  let segWins = 0;
  let segKills = 0;
  let segDeaths = 0;
  let segAssists = 0;
  let segRounds = 0;
  let segHeadshots = 0;
  let segMvps = 0;
  let segTriple = 0;
  let segQuadro = 0;
  let segPenta = 0;
  let segAdrWeighted = 0;
  let segAdrMatches = 0;

  for (const seg of chosenSegments) {
    const st = seg.stats ?? {};
    const mapName = normalizeMapName(seg.label);
    const matches = safeNum(st['Matches'] as string);
    if (matches <= 0) continue;

    const wins = safeNum(st['Wins'] as string);
    const kills = safeNum(st['Kills'] as string);
    const deaths = safeNum(st['Deaths'] as string);
    const assists = safeNum(st['Assists'] as string);
    const rounds = safeNum(st['Rounds'] as string);
    const headshots = safeNum(st['Headshots'] as string);
    const mvps = safeNum(st['MVPs'] as string);
    const triple = safeNum(st['Triple Kills'] as string);
    const quadro = safeNum(st['Quadro Kills'] as string);
    const penta = safeNum(st['Penta Kills'] as string);
    const adr = safeNum(st['ADR'] as string);
    const hsPct = parsePercentageField(
      [st['Average Headshots %'], st['Average Headshot %'], st['Headshots %']],
      st['Total Headshots %'],
      matches,
      headshots,
      kills
    );
    const avgKd = parseRatioField(
      st['Average K/D Ratio'],
      st['K/D Ratio'],
      kills,
      deaths,
      matches,
      10
    );

    segMatches += matches;
    segWins += wins;
    segKills += kills;
    segDeaths += deaths;
    segAssists += assists;
    segRounds += rounds;
    segHeadshots += headshots;
    segMvps += mvps;
    segTriple += triple;
    segQuadro += quadro;
    segPenta += penta;
    if (adr > 0) {
      segAdrWeighted += adr * matches;
      segAdrMatches += matches;
    }

    const cur = mapAgg.get(mapName) ?? {
      matches: 0,
      wins: 0,
      kills: 0,
      deaths: 0,
      assists: 0,
      rounds: 0,
      headshots: 0,
      mvps: 0,
      tripleKills: 0,
      quadroKills: 0,
      pentaKills: 0,
      adrWeightedSum: 0,
      adrMatches: 0,
      hsWeightedSum: 0,
      hsMatches: 0,
      kdWeightedSum: 0,
      kdMatches: 0,
    };

    cur.matches += matches;
    cur.wins += wins;
    cur.kills += kills;
    cur.deaths += deaths;
    cur.assists += assists;
    cur.rounds += rounds;
    cur.headshots += headshots;
    cur.mvps += mvps;
    cur.tripleKills += triple;
    cur.quadroKills += quadro;
    cur.pentaKills += penta;
    if (adr > 0) {
      cur.adrWeightedSum += adr * matches;
      cur.adrMatches += matches;
    }
    if (hsPct > 0) {
      cur.hsWeightedSum += hsPct * matches;
      cur.hsMatches += matches;
    }
    if (avgKd > 0) {
      cur.kdWeightedSum += avgKd * matches;
      cur.kdMatches += matches;
    }
    mapAgg.set(mapName, cur);
  }

  const maps: MapSummary[] = Array.from(mapAgg.entries()).map(([mapName, agg]) => {
    const meta = getMapMeta(mapName);
    const losses = Math.max(0, agg.matches - agg.wins);
    const winRate = agg.matches > 0 ? Math.round((agg.wins / agg.matches) * 1000) / 10 : 0;
    const avgKd =
      agg.deaths > 0
        ? Math.round((agg.kills / agg.deaths) * 100) / 100
        : agg.kdMatches > 0
          ? Math.round((agg.kdWeightedSum / agg.kdMatches) * 100) / 100
          : 0;
    const avgAdr =
      agg.adrMatches > 0 ? Math.round((agg.adrWeightedSum / agg.adrMatches) * 10) / 10 : 0;
    const avgHsPercent =
      agg.kills > 0 && agg.headshots > 0
        ? Math.round((agg.headshots / agg.kills) * 1000) / 10
        : agg.hsMatches > 0
          ? Math.round((agg.hsWeightedSum / agg.hsMatches) * 10) / 10
          : 0;

    return {
      map: mapName,
      matches: agg.matches,
      wins: agg.wins,
      losses,
      winRate,
      avgKd,
      avgAdr,
      avgHsPercent,
      accentColor: meta.accentColor,
      callout: meta.callout,
    };
  });

  const ltMatches = safeNum(lt['Matches'] as string);
  const matches = ltMatches > 0 ? ltMatches : segMatches;
  if (matches <= 0 && maps.length === 0) {
    return undefined;
  }

  const ltWins = safeNum(lt['Wins'] as string);
  const wins = ltWins > 0 ? ltWins : segWins;
  const winRate = safeNum(lt['Win Rate %'] as string);
  const kills = safeNum(lt['Kills'] as string) || segKills;
  const deaths = safeNum(lt['Deaths'] as string) || segDeaths;
  const assists = safeNum(lt['Assists'] as string) || segAssists;
  const rounds = safeNum(lt['Rounds'] as string) || segRounds;
  const headshots = safeNum(lt['Headshots'] as string) || segHeadshots;
  const mvps = safeNum(lt['MVPs'] as string) || segMvps;
  const tripleKills = safeNum(lt['Triple Kills'] as string) || segTriple;
  const quadroKills = safeNum(lt['Quadro Kills'] as string) || segQuadro;
  const pentaKills = safeNum(lt['Penta Kills'] as string) || segPenta;

  const kd = parseRatioField(
    lt['Average K/D Ratio'],
    lt['K/D Ratio'],
    kills,
    deaths,
    matches,
    10
  );
  const kr = parseRatioField(
    lt['Average K/R Ratio'],
    lt['K/R Ratio'],
    kills,
    rounds,
    matches,
    5
  );
  const adr =
    safeNum(lt['ADR'] as string) ||
    (segAdrMatches > 0 ? Math.round((segAdrWeighted / segAdrMatches) * 10) / 10 : 0);
  const hsPercent = parsePercentageField(
    [lt['Average Headshots %'], lt['Average Headshot %'], lt['Headshots %']],
    lt['Total Headshots %'],
    matches,
    headshots,
    kills
  );
  const longestWinStreak = safeNum(lt['Longest Win Streak'] as string);

  return {
    matches,
    wins,
    winRate,
    kd,
    kr,
    adr,
    hsPercent,
    longestWinStreak,
    kills,
    deaths,
    assists,
    rounds,
    headshots,
    mvps,
    tripleKills,
    quadroKills,
    pentaKills,
    maps,
  };
}

async function fetchMatchesForRange(
  playerId: string,
  range: TimeRange,
  apiKey: string
): Promise<NormalizedMatch[]> {
  const deduped = new Map<string, NormalizedMatch>();

  const addBatch = (items: Array<{ stats?: Record<string, unknown> }>): number => {
    let oldestTs = Infinity;
    items.forEach((item, idx) => {
      if (!item.stats) return;
      const norm = normalizeFaceitMatch(item.stats, deduped.size + idx);
      if (!deduped.has(norm.matchId)) {
        deduped.set(norm.matchId, norm);
      }
      if (norm.finishedAt > 0 && norm.finishedAt < oldestTs) {
        oldestTs = norm.finishedAt;
      }
    });
    return oldestTs;
  };

  if (range === '50' || range === '100') {
    const page = await faceitGet<FaceitMatchStatsResponse>(
      `/players/${playerId}/games/cs2/stats?offset=0&limit=100`,
      apiKey,
      true
    );
    addBatch(page?.items ?? []);
    const sorted = Array.from(deduped.values()).sort((a, b) => b.finishedAt - a.finishedAt);
    return range === '50' ? sorted.slice(0, 50) : sorted.slice(0, 100);
  }

  if (range === 'all') {
    const [page1, page2] = await Promise.all([
      faceitGet<FaceitMatchStatsResponse>(
        `/players/${playerId}/games/cs2/stats?offset=0&limit=100`,
        apiKey,
        true
      ),
      faceitGet<FaceitMatchStatsResponse>(
        `/players/${playerId}/games/cs2/stats?offset=100&limit=100`,
        apiKey,
        true
      ),
    ]);
    addBatch(page1?.items ?? []);
    addBatch(page2?.items ?? []);
    return Array.from(deduped.values()).sort((a, b) => b.finishedAt - a.finishedAt);
  }

  // range === 'year': cursor-paginate past 200 matches using `to` timestamp up to 1,000 matches
  const currentYear = new Date().getUTCFullYear();
  const startOfYear = Date.UTC(currentYear, 0, 1);
  let cursorTo: number | undefined;

  for (let pageIdx = 0; pageIdx < 10; pageIdx += 1) {
    const qs = new URLSearchParams({
      offset: '0',
      limit: '100',
      from: String(startOfYear),
      ...(cursorTo ? { to: String(cursorTo) } : {}),
    });

    const page = await faceitGet<FaceitMatchStatsResponse>(
      `/players/${playerId}/games/cs2/stats?${qs.toString()}`,
      apiKey,
      true
    );

    const items = page?.items ?? [];
    if (items.length === 0) break;

    const oldestTs = addBatch(items);
    if (items.length < 100 || !Number.isFinite(oldestTs) || oldestTs <= startOfYear) {
      break;
    }

    const nextCursor = oldestTs - 1;
    if (cursorTo !== undefined && nextCursor >= cursorTo) {
      break;
    }
    cursorTo = nextCursor;
  }

  const sorted = Array.from(deduped.values()).sort((a, b) => b.finishedAt - a.finishedAt);
  const inYear = sorted.filter((m) => m.finishedAt >= startOfYear);
  return inYear.length > 0 ? inYear : sorted;
}

interface FaceitSingleMatchStatsResponse {
  rounds?: Array<{
    teams?: Array<{
      players?: Array<{
        player_id?: string;
        player_stats?: Record<string, unknown>;
      }>;
    }>;
  }>;
}

/**
 * Normalizes rate strings that may be fractional ("0.54") or percentage ("54%" / "54") into 0..100.
 */
export function parseRatePercent(raw: unknown): number {
  if (raw === undefined || raw === null) return 0;
  const rawStr = String(raw).trim();
  if (!rawStr) return 0;
  const hasPct = rawStr.includes('%');
  const num = safeNum(rawStr, 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const scaled = !hasPct && num <= 1 ? num * 100 : num;
  return Math.min(100, Math.max(0, Math.round(scaled * 10) / 10));
}

/**
 * Extracts CS2 clutch, entry, utility, and flash stats from FACEIT /stats/cs2 lifetime or segments.
 */
export function extractAdvancedStats(
  statsPayload: FaceitLifetimeStatsResponse | null
): AdvancedCombatStats | null {
  if (!statsPayload) return null;

  const lt = statsPayload.lifetime ?? {};
  const overallSeg =
    statsPayload.segments?.find((s) =>
      ['lifetime', 'overall', 'all'].includes((s.label ?? '').toLowerCase())
    )?.stats ?? {};

  const pick = (...keys: string[]): unknown => {
    for (const k of keys) {
      if (lt[k] !== undefined && lt[k] !== null && String(lt[k]).trim() !== '') {
        return lt[k];
      }
      if (
        overallSeg[k] !== undefined &&
        overallSeg[k] !== null &&
        String(overallSeg[k]).trim() !== ''
      ) {
        return overallSeg[k];
      }
    }
    return undefined;
  };

  const clutch1v1Wins = safeNum(pick('Total 1v1 Wins', '1v1 Wins', '1v1Wins') as string);
  const clutch1v1Count = safeNum(pick('Total 1v1 Count', '1v1 Count', '1v1Count') as string);
  const clutch1v1Raw = parseRatePercent(pick('1v1 Win Rate', 'Match 1v1 Win Rate'));
  const clutch1v1WinRate =
    clutch1v1Raw > 0
      ? clutch1v1Raw
      : clutch1v1Count > 0
        ? Math.round((clutch1v1Wins / clutch1v1Count) * 1000) / 10
        : 0;

  const clutch1v2Wins = safeNum(pick('Total 1v2 Wins', '1v2 Wins', '1v2Wins') as string);
  const clutch1v2Count = safeNum(pick('Total 1v2 Count', '1v2 Count', '1v2Count') as string);
  const clutch1v2Raw = parseRatePercent(pick('1v2 Win Rate', 'Match 1v2 Win Rate'));
  const clutch1v2WinRate =
    clutch1v2Raw > 0
      ? clutch1v2Raw
      : clutch1v2Count > 0
        ? Math.round((clutch1v2Wins / clutch1v2Count) * 1000) / 10
        : 0;

  const entryWins = safeNum(pick('Total Entry Wins', 'Entry Wins') as string);
  const entryCount = safeNum(pick('Total Entry Count', 'Entry Count') as string);
  const entrySuccessRaw = parseRatePercent(pick('Entry Success Rate', 'Match Entry Success Rate'));
  const entrySuccessRate =
    entrySuccessRaw > 0
      ? entrySuccessRaw
      : entryCount > 0
        ? Math.round((entryWins / entryCount) * 1000) / 10
        : 0;
  const entryRate = parseRatePercent(pick('Entry Rate', 'Match Entry Rate'));

  const utilityDamagePerRound =
    Math.round(
      safeNum(pick('Utility Damage per Round', 'Average Utility Damage') as string) * 10
    ) / 10;
  const utilitySuccessRate = parseRatePercent(pick('Utility Success Rate'));
  const enemiesFlashedPerRound =
    Math.round(safeNum(pick('Enemies Flashed per Round') as string) * 100) / 100;
  const flashSuccessRate = parseRatePercent(pick('Flash Success Rate'));

  const hasAny =
    clutch1v1WinRate > 0 ||
    clutch1v1Count > 0 ||
    clutch1v2WinRate > 0 ||
    clutch1v2Count > 0 ||
    entrySuccessRate > 0 ||
    entryRate > 0 ||
    entryCount > 0 ||
    utilityDamagePerRound > 0 ||
    utilitySuccessRate > 0 ||
    enemiesFlashedPerRound > 0 ||
    flashSuccessRate > 0;

  if (!hasAny) return null;

  return {
    clutch1v1WinRate,
    clutch1v1Wins,
    clutch1v1Count,
    clutch1v2WinRate,
    clutch1v2Wins,
    clutch1v2Count,
    entrySuccessRate,
    entryRate,
    entryWins,
    entryCount,
    utilityDamagePerRound,
    utilitySuccessRate,
    enemiesFlashedPerRound,
    flashSuccessRate,
  };
}

function extractSocialFromHistory(
  playerId: string,
  history: FaceitHistoryResponse | null,
  matchesById: Map<string, NormalizedMatch>
): { teammates: TeammateRecord[]; rivals: RivalRecord[]; sampledLobbyCount: number } {
  if (!history?.items?.length) {
    return { teammates: [], rivals: [], sampledLobbyCount: 0 };
  }

  const mateMap = new Map<
    string,
    {
      playerId: string;
      nickname: string;
      avatar: string;
      matches: number;
      wins: number;
      kdSum: number;
      kdCount: number;
      adrSum: number;
      adrCount: number;
      maps: Map<string, { matches: number; wins: number }>;
      form: ('W' | 'L')[];
    }
  >();
  const rivalMap = new Map<
    string,
    { playerId: string; nickname: string; avatar: string; matches: number; lossesAgainst: number }
  >();

  let sampledLobbyCount = 0;

  for (const item of history.items) {
    const f1 = item.teams?.faction1?.players ?? [];
    const f2 = item.teams?.faction2?.players ?? [];
    const inF1 = f1.some((p) => p.player_id === playerId);
    const inF2 = f2.some((p) => p.player_id === playerId);
    if (!inF1 && !inF2) continue;

    sampledLobbyCount += 1;
    const myTeam = inF1 ? f1 : f2;
    const enemyTeam = inF1 ? f2 : f1;
    const myFactionKey = inF1 ? 'faction1' : 'faction2';
    const playerWon = item.results?.winner === myFactionKey;
    const matchPerf = matchesById.get(item.match_id);

    for (const mate of myTeam) {
      if (mate.player_id === playerId) continue;
      const cur = mateMap.get(mate.player_id) ?? {
        playerId: mate.player_id,
        nickname: mate.nickname,
        avatar: mate.avatar ?? '',
        matches: 0,
        wins: 0,
        kdSum: 0,
        kdCount: 0,
        adrSum: 0,
        adrCount: 0,
        maps: new Map(),
        form: [] as ('W' | 'L')[],
      };
      cur.matches += 1;
      if (playerWon) cur.wins += 1;
      if (cur.form.length < 8) cur.form.push(playerWon ? 'W' : 'L');
      if (!cur.avatar && mate.avatar) cur.avatar = mate.avatar;
      if (matchPerf) {
        cur.kdSum += matchPerf.kd;
        cur.kdCount += 1;
        if (matchPerf.adr > 0) {
          cur.adrSum += matchPerf.adr;
          cur.adrCount += 1;
        }
        const mapStat = cur.maps.get(matchPerf.map) ?? { matches: 0, wins: 0 };
        mapStat.matches += 1;
        if (playerWon) mapStat.wins += 1;
        cur.maps.set(matchPerf.map, mapStat);
      }
      mateMap.set(mate.player_id, cur);
    }

    for (const enemy of enemyTeam) {
      const cur = rivalMap.get(enemy.player_id) ?? {
        playerId: enemy.player_id,
        nickname: enemy.nickname,
        avatar: enemy.avatar ?? '',
        matches: 0,
        lossesAgainst: 0,
      };
      cur.matches += 1;
      if (!playerWon) cur.lossesAgainst += 1;
      if (!cur.avatar && enemy.avatar) cur.avatar = enemy.avatar;
      rivalMap.set(enemy.player_id, cur);
    }
  }

  const teammates: TeammateRecord[] = Array.from(mateMap.values()).map((t) => {
    const losses = Math.max(0, t.matches - t.wins);
    const winRate = t.matches > 0 ? Math.round((t.wins / t.matches) * 1000) / 10 : 0;
    const sharePercent =
      sampledLobbyCount > 0 ? Math.round((t.matches / sampledLobbyCount) * 100) : 0;

    let topMap: TeammateRecord['topMap'] = null;
    const sortedMaps = Array.from(t.maps.entries()).sort(
      (a, b) => b[1].matches - a[1].matches || b[1].wins - a[1].wins
    );
    if (sortedMaps[0]) {
      const [mapName, agg] = sortedMaps[0];
      topMap = {
        map: mapName,
        matches: agg.matches,
        winRate: agg.matches > 0 ? Math.round((agg.wins / agg.matches) * 1000) / 10 : 0,
      };
    }

    return {
      playerId: t.playerId,
      nickname: t.nickname,
      avatar: t.avatar,
      matches: t.matches,
      wins: t.wins,
      losses,
      winRate,
      sharePercent,
      avgKdWith: t.kdCount > 0 ? Math.round((t.kdSum / t.kdCount) * 100) / 100 : undefined,
      avgAdrWith: t.adrCount > 0 ? Math.round((t.adrSum / t.adrCount) * 10) / 10 : undefined,
      topMap,
      recentForm: t.form,
    };
  });

  const rivals: RivalRecord[] = Array.from(rivalMap.values()).map((r) => ({
    ...r,
    lossRate: r.matches > 0 ? Math.round((r.lossesAgainst / r.matches) * 1000) / 10 : 0,
  }));

  return { teammates, rivals, sampledLobbyCount };
}

function extractBestMatchExtra(
  playerId: string,
  matchStats: FaceitSingleMatchStatsResponse | null
): Partial<BestMatchDetails> | undefined {
  const firstRound = matchStats?.rounds?.[0];
  if (!firstRound?.teams) return undefined;

  let stats: Record<string, unknown> | undefined;
  for (const team of firstRound.teams) {
    const found = team.players?.find((p) => p.player_id === playerId);
    if (found?.player_stats) {
      stats = found.player_stats;
      break;
    }
  }
  if (!stats) return undefined;

  const entryWins = safeNum((stats['Entry Wins'] ?? stats['First Kills']) as string);
  const entryCount = safeNum(stats['Entry Count'] as string);
  const clutch1v1Wins = safeNum((stats['1v1Wins'] ?? stats['1v1 Wins']) as string);
  const clutch1v1Count = safeNum((stats['1v1Count'] ?? stats['1v1 Count']) as string);
  const clutch1v2Wins = safeNum((stats['1v2Wins'] ?? stats['1v2 Wins']) as string);
  const clutch1v2Count = safeNum((stats['1v2Count'] ?? stats['1v2 Count']) as string);
  const utilityDamage = Math.round(safeNum(stats['Utility Damage'] as string));
  const enemiesFlashed = safeNum(stats['Enemies Flashed'] as string);
  const flashSuccesses = safeNum(stats['Flash Successes'] as string);
  const sniperKills = safeNum(stats['Sniper Kills'] as string);
  const pistolKills = safeNum(stats['Pistol Kills'] as string);
  const doubleKills = safeNum(stats['Double Kills'] as string);

  return {
    ...(entryWins > 0 || entryCount > 0 ? { entryWins, entryCount } : {}),
    ...(clutch1v1Wins > 0 || clutch1v1Count > 0 ? { clutch1v1Wins, clutch1v1Count } : {}),
    ...(clutch1v2Wins > 0 || clutch1v2Count > 0 ? { clutch1v2Wins, clutch1v2Count } : {}),
    ...(utilityDamage > 0 ? { utilityDamage } : {}),
    ...(enemiesFlashed > 0 ? { enemiesFlashed } : {}),
    ...(flashSuccesses > 0 ? { flashSuccesses } : {}),
    ...(sniperKills > 0 ? { sniperKills } : {}),
    ...(pistolKills > 0 ? { pistolKills } : {}),
    ...(doubleKills > 0 ? { doubleKills } : {}),
  };
}

/**
 * Fetches live CS2 player profile, match stats, and match history from FACEIT Data API v4.
 */
export async function fetchFaceitWrapped(
  nickname: string,
  range: TimeRange,
  apiKey: string
): Promise<WrappedData> {
  if (!apiKey.trim()) {
    throw new FaceitApiError(
      'MISSING_API_KEY',
      'A FACEIT Data API key is required for live player lookups.',
      401
    );
  }

  const player = await faceitGet<FaceitPlayerResponse>(
    `/players?nickname=${encodeURIComponent(nickname.trim())}`,
    apiKey
  );

  if (!player) {
    throw new FaceitApiError('PLAYER_NOT_FOUND', `Player "${nickname}" was not found on FACEIT.`, 404);
  }

  const cs2 = player.games?.cs2;
  if (!cs2) {
    throw new FaceitApiError(
      'NO_CS2_DATA',
      `Player "${player.nickname}" does not have CS2 data on FACEIT yet.`,
      404
    );
  }

  const profile: PlayerProfile = {
    playerId: player.player_id,
    nickname: player.nickname,
    avatar: player.avatar ?? '',
    country: (player.country ?? 'EU').toUpperCase(),
    elo: safeNum(cs2.faceit_elo, 1000),
    skillLevel: Math.min(10, Math.max(1, safeNum(cs2.skill_level, 1))),
    region: cs2.region ?? 'EU',
    activatedAt: player.activated_at ?? '',
  };

  const [lifetimeStats, normalizedMatches, history] = await Promise.all([
    faceitGet<FaceitLifetimeStatsResponse>(`/players/${player.player_id}/stats/cs2`, apiKey, true),
    fetchMatchesForRange(player.player_id, range, apiKey),
    faceitGet<FaceitHistoryResponse>(
      `/players/${player.player_id}/history?game=cs2&offset=0&limit=50`,
      apiKey,
      true
    ),
  ]);

  const matchesById = new Map<string, NormalizedMatch>();
  for (const m of normalizedMatches) {
    matchesById.set(m.matchId, m);
  }

  const { teammates, rivals, sampledLobbyCount } = extractSocialFromHistory(
    player.player_id,
    history,
    matchesById
  );

  const bestCandidate = selectBestMatch(normalizedMatches);
  const topMateCandidate =
    [...teammates]
      .filter((t) => t.matches >= 2)
      .sort((a, b) => b.matches - a.matches || b.winRate - a.winRate)[0] ?? null;

  const [bestMatchDetail, topMateProfile] = await Promise.all([
    bestCandidate?.matchId && !bestCandidate.matchId.startsWith('faceit-match-')
      ? faceitGet<FaceitSingleMatchStatsResponse>(
          `/matches/${encodeURIComponent(bestCandidate.matchId)}/stats`,
          apiKey,
          true
        ).catch(() => null)
      : Promise.resolve(null),
    topMateCandidate
      ? faceitGet<FaceitPlayerResponse>(
          `/players/${encodeURIComponent(topMateCandidate.playerId)}`,
          apiKey,
          true
        ).catch(() => null)
      : Promise.resolve(null),
  ]);

  if (topMateCandidate && topMateProfile) {
    const mateCs2 = topMateProfile.games?.cs2;
    if (mateCs2) {
      topMateCandidate.elo = safeNum(mateCs2.faceit_elo, 0) || undefined;
      topMateCandidate.skillLevel = mateCs2.skill_level
        ? Math.min(10, Math.max(1, safeNum(mateCs2.skill_level, 1)))
        : undefined;
    }
    if (topMateProfile.country) {
      topMateCandidate.country = topMateProfile.country.toUpperCase();
    }
    if (topMateProfile.avatar) {
      topMateCandidate.avatar = topMateProfile.avatar;
    }
  }

  const bestMatchExtra = extractBestMatchExtra(player.player_id, bestMatchDetail);
  const advancedStats = extractAdvancedStats(lifetimeStats);
  const lt = lifetimeStats?.lifetime ?? {};
  const lifetimeAggregate = range === 'all' ? buildLifetimeAggregate(lifetimeStats) : undefined;

  return computeWrappedAnalytics({
    source: 'live',
    range,
    profile,
    matches: normalizedMatches,
    teammates,
    rivals,
    lifetimeFallback: {
      matches: safeNum(lt['Matches'] as string),
      wins: safeNum(lt['Wins'] as string),
      winRate: safeNum(lt['Win Rate %'] as string),
      kd: parseRatioField(lt['Average K/D Ratio'], lt['K/D Ratio'], 0, 0, safeNum(lt['Matches'] as string), 10),
      hsPercent: parsePercentageField(
        [lt['Average Headshots %'], lt['Average Headshot %'], lt['Headshots %']],
        lt['Total Headshots %'],
        safeNum(lt['Matches'] as string)
      ),
      longestWinStreak: safeNum(lt['Longest Win Streak'] as string),
    },
    lifetimeAggregate,
    advancedStats,
    bestMatchExtra,
    sampledLobbyCount,
  });
}
