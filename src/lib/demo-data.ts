import { computeWrappedAnalytics } from './analytics';
import type {
  AdvancedCombatStats,
  BestMatchDetails,
  NormalizedMatch,
  PlayerProfile,
  RivalRecord,
  TeammateRecord,
  TimeRange,
  WrappedData,
} from '@/types/wrapped';

interface DemoSeedConfig {
  profile: PlayerProfile;
  tagline: string;
  previewArchetype: string;
  previewAccent: string;
  seed: number;
  totalMatches: number;
  winProb: number;
  baseKills: number;
  baseDeaths: number;
  baseAdr: number;
  baseHs: number;
  mapWeights: Array<{ map: string; weight: number; winBonus: number }>;
  hourWeights: Array<{ hour: number; weight: number; winBonus: number }>;
  teammates: TeammateRecord[];
  rivals: RivalRecord[];
  advancedStats: AdvancedCombatStats;
  bestMatchExtra: Partial<BestMatchDetails>;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickWeighted<T>(items: Array<T & { weight: number }>, rng: () => number): T & { weight: number } {
  const total = items.reduce((s, item) => s + item.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

const DEMO_CONFIGS: DemoSeedConfig[] = [
  {
    profile: {
      playerId: 'demo-s1mple',
      nickname: 's1mple_demo',
      avatar: '',
      country: 'UA',
      elo: 3284,
      skillLevel: 10,
      region: 'EU',
      activatedAt: '2018-04-12T10:00:00Z',
    },
    tagline: '3,284 Elo Raid Boss • 1.38 K/D • 60% WR',
    previewArchetype: 'THE FINAL BOSS',
    previewAccent: '#FF5500',
    seed: 1337,
    totalMatches: 120,
    winProb: 0.61,
    baseKills: 23,
    baseDeaths: 16,
    baseAdr: 97,
    baseHs: 53,
    mapWeights: [
      { map: 'Mirage', weight: 28, winBonus: 0.06 },
      { map: 'Inferno', weight: 20, winBonus: 0.04 },
      { map: 'Ancient', weight: 18, winBonus: 0.08 },
      { map: 'Nuke', weight: 14, winBonus: 0.02 },
      { map: 'Anubis', weight: 12, winBonus: -0.05 },
      { map: 'Dust II', weight: 8, winBonus: -0.1 },
    ],
    hourWeights: [
      { hour: 15, weight: 22, winBonus: 0.05 },
      { hour: 19, weight: 35, winBonus: 0.08 },
      { hour: 21, weight: 28, winBonus: 0.03 },
      { hour: 1, weight: 15, winBonus: -0.14 },
    ],
    teammates: [
      {
        playerId: 'tm-1',
        nickname: 'b1t_aim',
        avatar: '',
        matches: 24,
        wins: 17,
        losses: 7,
        winRate: 70.8,
        elo: 3140,
        skillLevel: 10,
        country: 'UA',
        sharePercent: 48,
        avgKdWith: 1.44,
        avgAdrWith: 101.2,
        topMap: { map: 'Mirage', matches: 9, winRate: 77.8 },
        recentForm: ['W', 'W', 'L', 'W', 'W', 'W', 'L', 'W'],
      },
      {
        playerId: 'tm-2',
        nickname: 'electroNic99',
        avatar: '',
        matches: 19,
        wins: 12,
        losses: 7,
        winRate: 63.2,
        elo: 2980,
        skillLevel: 10,
        country: 'EU',
        sharePercent: 38,
        avgKdWith: 1.32,
        avgAdrWith: 94.6,
        topMap: { map: 'Inferno', matches: 7, winRate: 71.4 },
        recentForm: ['W', 'L', 'W', 'W', 'L', 'W'],
      },
    ],
    rivals: [
      { playerId: 'rv-1', nickname: 'zywoo_eu', avatar: '', matches: 7, lossesAgainst: 5, lossRate: 71.4 },
    ],
    advancedStats: {
      clutch1v1WinRate: 62.5,
      clutch1v1Wins: 45,
      clutch1v1Count: 72,
      clutch1v2WinRate: 28.6,
      clutch1v2Wins: 12,
      clutch1v2Count: 42,
      entrySuccessRate: 59.4,
      entryRate: 26.2,
      entryWins: 196,
      entryCount: 330,
      utilityDamagePerRound: 5.8,
      utilitySuccessRate: 44.0,
      enemiesFlashedPerRound: 0.34,
      flashSuccessRate: 56.0,
    },
    bestMatchExtra: {
      entryWins: 5,
      entryCount: 7,
      clutch1v1Wins: 2,
      clutch1v1Count: 2,
      utilityDamage: 164,
      enemiesFlashed: 11,
      sniperKills: 9,
    },
  },
  {
    profile: {
      playerId: 'demo-mirage',
      nickname: 'MirageMerchant',
      avatar: '',
      country: 'SE',
      elo: 2145,
      skillLevel: 10,
      region: 'EU',
      activatedAt: '2020-07-02T14:00:00Z',
    },
    tagline: '2,145 Elo • 64% Mirage Queue • 57% HS',
    previewArchetype: 'MIRAGE MERCHANT',
    previewAccent: '#FF8A33',
    seed: 4242,
    totalMatches: 115,
    winProb: 0.54,
    baseKills: 19,
    baseDeaths: 17,
    baseAdr: 82,
    baseHs: 57,
    mapWeights: [
      { map: 'Mirage', weight: 64, winBonus: 0.1 },
      { map: 'Inferno', weight: 14, winBonus: -0.08 },
      { map: 'Dust II', weight: 10, winBonus: -0.04 },
      { map: 'Ancient', weight: 7, winBonus: -0.15 },
      { map: 'Nuke', weight: 5, winBonus: -0.22 },
    ],
    hourWeights: [
      { hour: 14, weight: 18, winBonus: 0.03 },
      { hour: 20, weight: 46, winBonus: 0.08 },
      { hour: 22, weight: 24, winBonus: -0.02 },
      { hour: 2, weight: 12, winBonus: -0.15 },
    ],
    teammates: [
      {
        playerId: 'tm-3',
        nickname: 'WindowSmoke',
        avatar: '',
        matches: 31,
        wins: 20,
        losses: 11,
        winRate: 64.5,
        elo: 2090,
        skillLevel: 10,
        country: 'SE',
        sharePercent: 62,
        avgKdWith: 1.19,
        avgAdrWith: 85.4,
        topMap: { map: 'Mirage', matches: 23, winRate: 69.6 },
        recentForm: ['W', 'W', 'L', 'W', 'L', 'W', 'W', 'W'],
      },
      {
        playerId: 'tm-4',
        nickname: 'JungleLurk',
        avatar: '',
        matches: 16,
        wins: 9,
        losses: 7,
        winRate: 56.3,
        elo: 1975,
        skillLevel: 9,
        country: 'DK',
        sharePercent: 32,
        avgKdWith: 1.11,
        avgAdrWith: 80.1,
        topMap: { map: 'Mirage', matches: 11, winRate: 63.6 },
        recentForm: ['L', 'W', 'W', 'L', 'W'],
      },
    ],
    rivals: [
      { playerId: 'rv-2', nickname: 'NukeOnlyPls', avatar: '', matches: 5, lossesAgainst: 4, lossRate: 80.0 },
    ],
    advancedStats: {
      clutch1v1WinRate: 51.2,
      clutch1v1Wins: 31,
      clutch1v1Count: 60,
      clutch1v2WinRate: 19.0,
      clutch1v2Wins: 8,
      clutch1v2Count: 42,
      entrySuccessRate: 52.8,
      entryRate: 21.5,
      entryWins: 142,
      entryCount: 269,
      utilityDamagePerRound: 4.9,
      utilitySuccessRate: 39.5,
      enemiesFlashedPerRound: 0.29,
      flashSuccessRate: 52.0,
    },
    bestMatchExtra: {
      entryWins: 4,
      entryCount: 6,
      clutch1v1Wins: 1,
      clutch1v1Count: 2,
      utilityDamage: 128,
      enemiesFlashed: 8,
    },
  },
  {
    profile: {
      playerId: 'demo-midnight',
      nickname: 'MidnightTilter',
      avatar: '',
      country: 'DE',
      elo: 1640,
      skillLevel: 8,
      region: 'EU',
      activatedAt: '2021-11-18T22:00:00Z',
    },
    tagline: '1,640 Elo • 2 AM Specialist • Volatile Streaks',
    previewArchetype: 'MIDNIGHT GAMBLER',
    previewAccent: '#FF3B5C',
    seed: 9001,
    totalMatches: 110,
    winProb: 0.48,
    baseKills: 18,
    baseDeaths: 18,
    baseAdr: 84,
    baseHs: 49,
    mapWeights: [
      { map: 'Dust II', weight: 30, winBonus: 0.05 },
      { map: 'Mirage', weight: 28, winBonus: 0.02 },
      { map: 'Anubis', weight: 20, winBonus: -0.06 },
      { map: 'Inferno', weight: 14, winBonus: -0.04 },
      { map: 'Vertigo', weight: 8, winBonus: -0.14 },
    ],
    hourWeights: [
      { hour: 16, weight: 14, winBonus: 0.18 },
      { hour: 20, weight: 24, winBonus: 0.1 },
      { hour: 1, weight: 36, winBonus: -0.16 },
      { hour: 3, weight: 26, winBonus: -0.2 },
    ],
    teammates: [
      {
        playerId: 'tm-5',
        nickname: 'OneMoreGame',
        avatar: '',
        matches: 22,
        wins: 9,
        losses: 13,
        winRate: 40.9,
        elo: 1585,
        skillLevel: 8,
        country: 'DE',
        sharePercent: 44,
        avgKdWith: 0.96,
        avgAdrWith: 79.8,
        topMap: { map: 'Dust II', matches: 9, winRate: 44.4 },
        recentForm: ['L', 'L', 'W', 'L', 'L', 'W', 'L'],
      },
    ],
    rivals: [
      { playerId: 'rv-3', nickname: 'FiveStackEU', avatar: '', matches: 6, lossesAgainst: 5, lossRate: 83.3 },
    ],
    advancedStats: {
      clutch1v1WinRate: 41.0,
      clutch1v1Wins: 25,
      clutch1v1Count: 61,
      clutch1v2WinRate: 14.3,
      clutch1v2Wins: 5,
      clutch1v2Count: 35,
      entrySuccessRate: 48.2,
      entryRate: 24.8,
      entryWins: 130,
      entryCount: 270,
      utilityDamagePerRound: 4.1,
      utilitySuccessRate: 34.0,
      enemiesFlashedPerRound: 0.21,
      flashSuccessRate: 45.0,
    },
    bestMatchExtra: {
      entryWins: 4,
      entryCount: 8,
      clutch1v1Wins: 1,
      clutch1v1Count: 3,
      utilityDamage: 92,
      enemiesFlashed: 6,
    },
  },
  {
    profile: {
      playerId: 'demo-anchor',
      nickname: 'SupportAnchor',
      avatar: '',
      country: 'PL',
      elo: 1920,
      skillLevel: 9,
      region: 'EU',
      activatedAt: '2019-02-09T09:00:00Z',
    },
    tagline: '1,920 Elo • Utility & Assists • Solo Anchor',
    previewArchetype: 'UNSUNG ANCHOR',
    previewAccent: '#38BDF8',
    seed: 7777,
    totalMatches: 105,
    winProb: 0.53,
    baseKills: 15,
    baseDeaths: 16,
    baseAdr: 72,
    baseHs: 46,
    mapWeights: [
      { map: 'Inferno', weight: 30, winBonus: 0.09 },
      { map: 'Overpass', weight: 22, winBonus: 0.06 },
      { map: 'Nuke', weight: 20, winBonus: 0.04 },
      { map: 'Ancient', weight: 16, winBonus: -0.02 },
      { map: 'Mirage', weight: 12, winBonus: -0.06 },
    ],
    hourWeights: [
      { hour: 10, weight: 24, winBonus: 0.08 },
      { hour: 15, weight: 30, winBonus: 0.06 },
      { hour: 19, weight: 38, winBonus: 0.02 },
      { hour: 1, weight: 8, winBonus: -0.1 },
    ],
    teammates: [],
    rivals: [
      { playerId: 'rv-4', nickname: 'RushB_Enjoyer', avatar: '', matches: 4, lossesAgainst: 3, lossRate: 75.0 },
    ],
    advancedStats: {
      clutch1v1WinRate: 47.4,
      clutch1v1Wins: 27,
      clutch1v1Count: 57,
      clutch1v2WinRate: 21.6,
      clutch1v2Wins: 8,
      clutch1v2Count: 37,
      entrySuccessRate: 44.5,
      entryRate: 15.0,
      entryWins: 65,
      entryCount: 146,
      utilityDamagePerRound: 7.4,
      utilitySuccessRate: 49.0,
      enemiesFlashedPerRound: 0.42,
      flashSuccessRate: 61.0,
    },
    bestMatchExtra: {
      clutch1v1Wins: 2,
      clutch1v1Count: 2,
      clutch1v2Wins: 1,
      clutch1v2Count: 1,
      utilityDamage: 215,
      enemiesFlashed: 14,
    },
  },
];

export const DEMO_PROFILE_SUMMARIES = DEMO_CONFIGS.map((c) => ({
  nickname: c.profile.nickname,
  elo: c.profile.elo,
  skillLevel: c.profile.skillLevel,
  country: c.profile.country,
  tagline: c.tagline,
  archetype: c.previewArchetype,
  accentColor: c.previewAccent,
}));

function generateDemoMatches(cfg: DemoSeedConfig): NormalizedMatch[] {
  const rng = createRng(cfg.seed);
  const matches: NormalizedMatch[] = [];
  // Anchor recent matches near late 2026 so "2026" and "all" behave distinctly and deterministically
  const baseDateMs = Date.UTC(2026, 11, 4, 18, 0, 0);

  for (let i = 0; i < cfg.totalMatches; i += 1) {
    const mapPick = pickWeighted(cfg.mapWeights, rng);
    const hourPick = pickWeighted(cfg.hourWeights, rng);

    const dayOffset = Math.floor(i * 3.1 + rng() * 2);
    const matchDate = new Date(baseDateMs - dayOffset * 86400 * 1000);
    matchDate.setUTCHours(hourPick.hour, Math.floor(rng() * 60), 0, 0);

    const winChance = Math.min(0.85, Math.max(0.18, cfg.winProb + mapPick.winBonus + hourPick.winBonus));
    const won = rng() < winChance;

    const roundsLost = Math.floor(4 + rng() * 9);
    const isOt = roundsLost === 12 && rng() < 0.35;
    const roundsWon = isOt ? 16 : 13;
    const totalRounds = isOt ? roundsWon + 12 + Math.floor(rng() * 3) : 13 + roundsLost;
    const score = won
      ? `${roundsWon} / ${isOt ? totalRounds - roundsWon : roundsLost}`
      : `${isOt ? totalRounds - roundsWon : roundsLost} / ${roundsWon}`;

    const perfVariance = (rng() - 0.45) * 10 + (won ? 2.5 : -1.5);
    const kills = Math.max(5, Math.round(cfg.baseKills + perfVariance));
    const deaths = Math.max(6, Math.round(cfg.baseDeaths + (rng() - 0.5) * 6 - (won ? 1 : -2)));
    const assists = Math.max(1, Math.round((cfg.profile.nickname === 'SupportAnchor' ? 6.5 : 4.2) + rng() * 4));
    const kd = Math.round((kills / deaths) * 100) / 100;
    const kr = Math.round((kills / totalRounds) * 100) / 100;
    const adr = Math.round((cfg.baseAdr + perfVariance * 2.3 + (rng() - 0.5) * 12) * 10) / 10;
    const hsPercent = Math.min(82, Math.max(22, Math.round(cfg.baseHs + (rng() - 0.5) * 16)));
    const headshots = Math.round((kills * hsPercent) / 100);
    const mvps = won ? Math.max(1, Math.round(1.5 + rng() * 4)) : Math.round(rng() * 2.5);
    const tripleKills = kills >= 20 && rng() < 0.48 ? 1 + (rng() < 0.2 ? 1 : 0) : rng() < 0.2 ? 1 : 0;
    const quadroKills = kills >= 24 && rng() < 0.24 ? 1 : 0;
    const pentaKills = kills >= 28 && rng() < 0.08 ? 1 : 0;

    matches.push({
      matchId: `${cfg.profile.playerId}-m-${i + 1}`,
      map: mapPick.map,
      won,
      score,
      rounds: totalRounds,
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
      finishedAt: matchDate.getTime(),
    });
  }

  return matches;
}

export function isDemoNickname(nickname: string): boolean {
  const lower = nickname.trim().toLowerCase();
  return DEMO_CONFIGS.some((c) => c.profile.nickname.toLowerCase() === lower);
}

/**
 * Generates deterministic demo Wrapped analytics for any of the 4 built-in demo profiles.
 */
export function getDemoWrappedData(nickname: string, range: TimeRange): WrappedData {
  const lower = nickname.trim().toLowerCase();
  const cfg =
    DEMO_CONFIGS.find((c) => c.profile.nickname.toLowerCase() === lower) ?? DEMO_CONFIGS[0];

  const allMatches = generateDemoMatches(cfg);
  let filtered = allMatches;

  if (range === '50') {
    filtered = allMatches.slice(0, 50);
  } else if (range === '100') {
    filtered = allMatches.slice(0, 100);
  } else if (range === 'year') {
    const startOfYear = Date.UTC(2026, 0, 1);
    filtered = allMatches.filter((m) => m.finishedAt >= startOfYear);
  }

  return computeWrappedAnalytics({
    source: 'demo',
    range,
    profile: cfg.profile,
    matches: filtered,
    teammates: cfg.teammates,
    rivals: cfg.rivals,
    advancedStats: cfg.advancedStats,
    bestMatchExtra: cfg.bestMatchExtra,
    sampledLobbyCount: 50,
  });
}
