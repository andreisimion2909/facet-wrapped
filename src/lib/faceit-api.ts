import { computeWrappedAnalytics, normalizeTimestampMs, safeNum } from './analytics';
import { normalizeMapName } from './maps';
import type {
  NormalizedMatch,
  PlayerProfile,
  RivalRecord,
  TeammateRecord,
  TimeRange,
  WrappedData,
} from '@/types/wrapped';

const FACEIT_BASE_URL = 'https://open.faceit.com/data/v4';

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

interface FaceitLifetimeStatsResponse {
  lifetime?: Record<string, unknown>;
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
    score: String(raw['Score'] ?? (won ? '13 / 9' : '9 / 13')).replace('/', ' / ').replace(/\s+/g, ' ').trim(),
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

function extractSocialFromHistory(
  playerId: string,
  history: FaceitHistoryResponse | null
): { teammates: TeammateRecord[]; rivals: RivalRecord[] } {
  if (!history?.items?.length) {
    return { teammates: [], rivals: [] };
  }

  const mateMap = new Map<string, { playerId: string; nickname: string; avatar: string; matches: number; wins: number }>();
  const rivalMap = new Map<string, { playerId: string; nickname: string; avatar: string; matches: number; lossesAgainst: number }>();

  for (const item of history.items) {
    const f1 = item.teams?.faction1?.players ?? [];
    const f2 = item.teams?.faction2?.players ?? [];
    const inF1 = f1.some((p) => p.player_id === playerId);
    const inF2 = f2.some((p) => p.player_id === playerId);
    if (!inF1 && !inF2) continue;

    const myTeam = inF1 ? f1 : f2;
    const enemyTeam = inF1 ? f2 : f1;
    const myFactionKey = inF1 ? 'faction1' : 'faction2';
    const playerWon = item.results?.winner === myFactionKey;

    for (const mate of myTeam) {
      if (mate.player_id === playerId) continue;
      const cur = mateMap.get(mate.player_id) ?? {
        playerId: mate.player_id,
        nickname: mate.nickname,
        avatar: mate.avatar ?? '',
        matches: 0,
        wins: 0,
      };
      cur.matches += 1;
      if (playerWon) cur.wins += 1;
      if (!cur.avatar && mate.avatar) cur.avatar = mate.avatar;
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

  const teammates: TeammateRecord[] = Array.from(mateMap.values()).map((t) => ({
    ...t,
    winRate: t.matches > 0 ? Math.round((t.wins / t.matches) * 1000) / 10 : 0,
  }));

  const rivals: RivalRecord[] = Array.from(rivalMap.values()).map((r) => ({
    ...r,
    lossRate: r.matches > 0 ? Math.round((r.lossesAgainst / r.matches) * 1000) / 10 : 0,
  }));

  return { teammates, rivals };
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

  const fetchSecondPage = range === 'year' || range === 'all';

  const [lifetimeStats, page1, page2, history] = await Promise.all([
    faceitGet<FaceitLifetimeStatsResponse>(`/players/${player.player_id}/stats/cs2`, apiKey, true),
    faceitGet<FaceitMatchStatsResponse>(
      `/players/${player.player_id}/games/cs2/stats?offset=0&limit=100`,
      apiKey,
      true
    ),
    fetchSecondPage
      ? faceitGet<FaceitMatchStatsResponse>(
          `/players/${player.player_id}/games/cs2/stats?offset=100&limit=100`,
          apiKey,
          true
        )
      : Promise.resolve(null),
    faceitGet<FaceitHistoryResponse>(
      `/players/${player.player_id}/history?game=cs2&offset=0&limit=50`,
      apiKey,
      true
    ),
  ]);

  const rawItems = [...(page1?.items ?? []), ...(page2?.items ?? [])];
  const deduped = new Map<string, NormalizedMatch>();

  rawItems.forEach((item, idx) => {
    if (!item.stats) return;
    const norm = normalizeFaceitMatch(item.stats, idx);
    if (!deduped.has(norm.matchId)) {
      deduped.set(norm.matchId, norm);
    }
  });

  let normalizedMatches = Array.from(deduped.values()).sort((a, b) => b.finishedAt - a.finishedAt);

  if (range === '50') {
    normalizedMatches = normalizedMatches.slice(0, 50);
  } else if (range === '100') {
    normalizedMatches = normalizedMatches.slice(0, 100);
  } else if (range === 'year') {
    const currentYear = new Date().getUTCFullYear();
    const startOfYear = Date.UTC(currentYear, 0, 1);
    const inYear = normalizedMatches.filter((m) => m.finishedAt >= startOfYear);
    if (inYear.length > 0) {
      normalizedMatches = inYear;
    }
  }

  const { teammates, rivals } = extractSocialFromHistory(player.player_id, history);
  const lt = lifetimeStats?.lifetime ?? {};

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
      kd: safeNum(lt['Average K/D Ratio'] as string),
      hsPercent: safeNum(lt['Average Headshot %'] as string),
      longestWinStreak: safeNum(lt['Longest Win Streak'] as string),
    },
  });
}

