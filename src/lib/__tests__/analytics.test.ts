import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWrappedAnalytics,
  estimateMatchRating,
  normalizeTimestampMs,
  safeNum,
} from '../analytics';
import { getDemoWrappedData, isDemoNickname } from '../demo-data';
import { buildLifetimeAggregate, extractAdvancedStats, parseRatePercent } from '../faceit-api';
import { normalizeMapName } from '../maps';
import { matchProPlayer } from '../pro-comparison';
import type { NormalizedMatch, PlayerProfile } from '@/types/wrapped';

const BASE_PROFILE: PlayerProfile = {
  playerId: 'p-1',
  nickname: 'TestPlayer',
  avatar: '',
  country: 'US',
  elo: 2050,
  skillLevel: 10,
  region: 'NA',
  activatedAt: '2022-01-01T00:00:00Z',
};

function makeMatch(overrides: Partial<NormalizedMatch> = {}): NormalizedMatch {
  return {
    matchId: 'm-1',
    map: 'Mirage',
    won: true,
    score: '13 / 9',
    rounds: 22,
    kills: 22,
    deaths: 14,
    assists: 4,
    kd: 1.57,
    kr: 1.0,
    adr: 92.4,
    headshots: 11,
    hsPercent: 50,
    mvps: 4,
    tripleKills: 1,
    quadroKills: 0,
    pentaKills: 0,
    finishedAt: Date.UTC(2026, 5, 10, 20, 0, 0),
    ...overrides,
  };
}

test('normalizeMapName handles FACEIT raw map strings cleanly', () => {
  assert.equal(normalizeMapName('de_mirage'), 'Mirage');
  assert.equal(normalizeMapName('De_dust2'), 'Dust II');
  assert.equal(normalizeMapName('de_inferno'), 'Inferno');
  assert.equal(normalizeMapName('ancient'), 'Ancient');
  assert.equal(normalizeMapName(''), 'Unknown');
});

test('normalizeTimestampMs converts seconds and milliseconds properly', () => {
  assert.equal(normalizeTimestampMs(1700000000), 1700000000000);
  assert.equal(normalizeTimestampMs(1700000000000), 1700000000000);
  assert.equal(normalizeTimestampMs(null), 0);
  assert.equal(safeNum('54.2%'), 54.2);
  assert.equal(safeNum(undefined, 7), 7);
});

test('computeWrappedAnalytics handles zero matches gracefully without NaN', () => {
  const result = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: BASE_PROFILE,
    matches: [],
    lifetimeFallback: { matches: 10, wins: 6, kd: 1.15, hsPercent: 48, longestWinStreak: 3 },
  });

  assert.equal(result.overview.matches, 10);
  assert.equal(result.overview.winRate, 60);
  assert.equal(result.maps.list.length, 0);
  assert.equal(result.bestMatch, null);
  assert.equal(result.social.isSoloWarrior, true);
  assert.equal(Number.isNaN(result.overview.kd), false);
});

test('computeWrappedAnalytics handles missing ADR and computes streaks & archetypes', () => {
  const matches: NormalizedMatch[] = [
    makeMatch({ matchId: 'm1', map: 'Mirage', won: true, adr: 0, finishedAt: 1000 }),
    makeMatch({ matchId: 'm2', map: 'Mirage', won: true, adr: 0, finishedAt: 2000 }),
    makeMatch({ matchId: 'm3', map: 'Mirage', won: false, adr: 0, finishedAt: 3000 }),
    makeMatch({ matchId: 'm4', map: 'Mirage', won: true, adr: 0, finishedAt: 4000 }),
    makeMatch({ matchId: 'm5', map: 'Inferno', won: true, adr: 0, finishedAt: 5000 }),
  ];

  const result = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 7 },
    matches,
  });

  assert.equal(result.overview.hasAdrData, false);
  assert.equal(result.overview.adr, 0);
  assert.equal(result.streaks.longestWin, 2);
  assert.equal(result.streaks.current?.type, 'W');
  assert.equal(result.streaks.current?.count, 2);
  assert.equal(result.archetype.id, 'map-merchant');
  assert.equal(result.archetype.title, 'MIRAGE MERCHANT');
});

test('demo data generator creates deterministic profiles with distinct archetypes', () => {
  assert.equal(isDemoNickname('s1mple_demo'), true);
  assert.equal(isDemoNickname('S1MPLE_DEMO'), true);
  assert.equal(isDemoNickname('random_unknown_player'), false);

  const s1mple50 = getDemoWrappedData('s1mple_demo', '50');
  const s1mple100 = getDemoWrappedData('s1mple_demo', '100');
  const mirage = getDemoWrappedData('MirageMerchant', '100');
  const midnight = getDemoWrappedData('MidnightTilter', '100');

  assert.equal(s1mple50.overview.matches, 50);
  assert.equal(s1mple100.overview.matches, 100);
  assert.equal(mirage.archetype.title, 'MIRAGE MERCHANT');
  assert.equal(midnight.archetype.id, 'midnight-gambler');
});

test('all-time range uses full career lifetimeAggregate totals and avoids worstMap === bestMap tie', () => {
  const sampled = Array.from({ length: 10 }, (_, idx) =>
    makeMatch({
      matchId: `m-${idx}`,
      map: idx % 2 === 0 ? 'Mirage' : 'Inferno',
      won: idx % 2 === 0,
      kd: 1.0,
      finishedAt: Date.UTC(2026, 10, 1 + idx, 20, 0, 0),
    })
  );

  const result = computeWrappedAnalytics({
    source: 'live',
    range: 'all',
    profile: BASE_PROFILE,
    matches: sampled,
    lifetimeAggregate: {
      matches: 1079,
      wins: 507,
      winRate: 47,
      kd: 1.04,
      kr: 0.71,
      adr: 78.4,
      hsPercent: 48.5,
      longestWinStreak: 9,
      kills: 19200,
      deaths: 18460,
      assists: 4100,
      rounds: 24800,
      headshots: 9312,
      mvps: 2150,
      tripleKills: 410,
      quadroKills: 82,
      pentaKills: 14,
      maps: [
        {
          map: 'Mirage',
          matches: 600,
          wins: 300,
          losses: 300,
          winRate: 50,
          avgKd: 1.05,
          avgAdr: 80,
          avgHsPercent: 49,
          accentColor: '#FF8A33',
          callout: 'Mid Window & Connector',
        },
        {
          map: 'Inferno',
          matches: 479,
          wins: 239,
          losses: 240,
          winRate: 50,
          avgKd: 1.05,
          avgAdr: 77,
          avgHsPercent: 48,
          accentColor: '#FF5500',
          callout: 'Banana Control',
        },
      ],
    },
  });

  assert.equal(result.overview.matches, 1079);
  assert.equal(result.overview.wins, 507);
  assert.equal(result.overview.losses, 572);
  assert.equal(result.overview.winRate, 47);
  assert.equal(result.streaks.longestWin, 9);
  assert.equal(result.maps.list.length, 2);
  assert.equal(result.maps.mostPlayed?.matches, 600);
  assert.notEqual(result.maps.worstMap?.map, result.maps.bestMap?.map);
});

test('buildLifetimeAggregate ignores cumulative Total Headshots % sum and scales minSample on large careers', () => {
  const aggWithAvg = buildLifetimeAggregate({
    lifetime: {
      Matches: '1079',
      Wins: '507',
      'Win Rate %': '47',
      'Average Headshots %': '42',
      'Total Headshots %': '45638',
      'Average K/D Ratio': '1.14',
      ADR: '87.3',
    },
    segments: [
      {
        type: 'Map',
        mode: '5v5',
        label: 'de_mirage',
        stats: {
          Matches: '400',
          Wins: '220',
          'Average Headshots %': '44',
          'Total Headshots %': '17600',
          Kills: '7200',
          Deaths: '6400',
        },
      },
      {
        type: 'Map',
        mode: '5v5',
        label: 'de_overpass',
        stats: {
          Matches: '3',
          Wins: '2',
          'Average Headshots %': '40',
          Kills: '50',
          Deaths: '45',
        },
      },
      {
        type: 'Map',
        mode: '5v5',
        label: 'de_inferno',
        stats: {
          Matches: '200',
          Wins: '80',
          'Average Headshots %': '41',
          Kills: '3100',
          Deaths: '3000',
        },
      },
    ],
  });

  assert.ok(aggWithAvg);
  assert.equal(aggWithAvg.hsPercent, 42);
  assert.equal(aggWithAvg.maps[0].avgHsPercent <= 100, true);

  // Even if Average Headshots % is missing, dividing Total Headshots % by Matches yields ~42.3 instead of 45638
  const aggTotalOnly = buildLifetimeAggregate({
    lifetime: {
      Matches: '1079',
      Wins: '507',
      'Total Headshots %': '45638',
    },
    segments: [],
  });
  assert.ok(aggTotalOnly);
  assert.equal(aggTotalOnly.hsPercent, 42.3);

  // A 3-match Overpass sample with 66.7% WR should not beat 400-match Mirage in a 1079-match career
  const wrapped = computeWrappedAnalytics({
    source: 'live',
    range: 'all',
    profile: BASE_PROFILE,
    matches: [makeMatch({ matchId: 'm-1' })],
    lifetimeAggregate: aggWithAvg,
  });
  assert.equal(wrapped.maps.bestMap?.map, 'Mirage');
  assert.equal(wrapped.overview.hsPercent, 42);
});

test('safeNum strips commas, normalizeTimestampMs parses ISO strings, and All-Time uses exact CS2 lifetime count even when <= 200', () => {
  assert.equal(safeNum('1,234'), 1234);
  assert.equal(safeNum('45.6 %'), 45.6);
  assert.equal(normalizeTimestampMs('2026-06-01T12:00:00Z'), Date.UTC(2026, 5, 1, 12, 0, 0));

  const cs2 = buildLifetimeAggregate({
    lifetime: {
      Matches: '180',
      Wins: '95',
      'Average Headshots %': '51',
      'Average K/D Ratio': '1.18',
      ADR: '88.5',
      'Longest Win Streak': '6',
    },
    segments: [
      {
        type: 'Map',
        mode: '5v5',
        label: 'de_mirage',
        stats: {
          Matches: '180',
          Wins: '95',
          Kills: '3400',
          Deaths: '2880',
          ADR: '88.5',
          'Average Headshots %': '51',
        },
      },
    ],
  });
  assert.ok(cs2);

  // Even if 200 raw match rows exist (e.g. hubs/mixed), All-Time honors CS2 lifetime Matches (180)
  const rawSample = Array.from({ length: 200 }, (_, i) => makeMatch({ matchId: `s-${i}` }));
  const wrapped = computeWrappedAnalytics({
    source: 'live',
    range: 'all',
    profile: BASE_PROFILE,
    matches: rawSample,
    lifetimeAggregate: cs2,
  });

  assert.equal(wrapped.overview.matches, 180);
  assert.equal(wrapped.overview.wins, 95);
  assert.equal(wrapped.overview.adr, 88.5);
  assert.equal(wrapped.maps.list[0].matches, 180);
});

test('16-archetype classifier assigns varied archetypes without over-triggering entry-demon', () => {
  const mapCycle = ['Mirage', 'Inferno', 'Ancient', 'Nuke', 'Anubis', 'Dust II', 'Vertigo'];
  const buildSample = (count: number, overrides: (i: number) => Partial<NormalizedMatch>) =>
    Array.from({ length: count }, (_, i) =>
      makeMatch({
        matchId: `arch-${i}`,
        map: mapCycle[i % mapCycle.length],
        won: i % 2 === 0,
        adr: 82,
        hsPercent: 48,
        mvps: 2,
        tripleKills: 1,
        quadroKills: 0,
        pentaKills: 0,
        ...overrides(i),
      })
    );

  // 1. Body-Shot Turret (AWP/spray profile: high K/D, low HS%)
  const awp = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 8 },
    matches: buildSample(21, (i) => ({
      kills: 21,
      deaths: 17,
      kd: 1.24,
      headshots: 7,
      hsPercent: 33,
      adr: 86,
      won: i % 2 === 0,
    })),
  });
  assert.equal(awp.archetype.id, 'awp-turret');

  // 2. K/D Merchant (high K/D + 89 ADR despite losing record)
  const kdMerchant = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 7 },
    matches: buildSample(21, (i) => ({
      kills: 22,
      deaths: 18,
      kd: 1.22,
      adr: 89,
      won: i % 7 < 3, // 9 of 21 won (42.9% WR) without an artificial 12-loss streak
    })),
  });
  assert.equal(kdMerchant.archetype.id, 'stat-padder');

  // 3. Map Pool Nomad (balanced 7-map pool, solid win rate, moderate ADR)
  const nomad = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 7 },
    matches: buildSample(21, () => ({
      kills: 18,
      deaths: 17,
      kd: 1.06,
      adr: 81,
      headshots: 9,
      hsPercent: 49,
    })),
  });
  assert.equal(nomad.archetype.id, 'map-nomad');

  // 4. Entry Demon (truly elite ADR + K/R)
  const entry = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 8 },
    matches: buildSample(21, (i) => ({
      kills: 24,
      deaths: 19,
      rounds: 24,
      kd: 1.26,
      kr: 1.0,
      adr: 103,
      hsPercent: 48,
      won: i % 2 === 0,
    })),
  });
  assert.equal(entry.archetype.id, 'entry-demon');

  // 5. All 4 demo profiles keep their intended signature archetypes
  assert.equal(getDemoWrappedData('s1mple_demo', '100').archetype.id, 'final-boss');
  assert.equal(getDemoWrappedData('MirageMerchant', '100').archetype.id, 'map-merchant');
  assert.equal(getDemoWrappedData('MidnightTilter', '100').archetype.id, 'midnight-gambler');
  assert.equal(getDemoWrappedData('SupportAnchor', '100').archetype.id, 'unsung-anchor');
});

test('realistic CS2 multi-kill rates (1.5-2.0/game) do not force entry-demon or max impact', () => {
  const mapCycle = ['Mirage', 'Inferno', 'Ancient', 'Nuke', 'Anubis', 'Dust II', 'Vertigo'];
  const sample = Array.from({ length: 28 }, (_, i) =>
    makeMatch({
      matchId: `mk-${i}`,
      map: mapCycle[i % mapCycle.length],
      won: i % 2 === 0,
      kills: 19,
      deaths: 17,
      rounds: 23,
      kd: 1.12,
      kr: 0.78,
      adr: 86,
      headshots: 9,
      hsPercent: 48,
      mvps: 2,
      tripleKills: 2, // multiKillRate ~ 2.0/game
      quadroKills: 0,
      pentaKills: 0,
    })
  );

  // Typical Level 10 7-map rifler with 1.8-2.0 multi-kills/game -> NOT entry-demon
  const rifler = computeWrappedAnalytics({
    source: 'live',
    range: '50',
    profile: { ...BASE_PROFILE, skillLevel: 10 },
    matches: sample,
  });
  assert.notEqual(rifler.archetype.id, 'entry-demon');
  assert.equal(rifler.archetype.traits.impact < 100, true);

  // Mateiasu-like profile (1079 matches, 47% WR, 1.14 K/D, 87.3 ADR, 42% HS, 1.91 multi-kills/game) -> K/D Merchant
  const mateiasu = computeWrappedAnalytics({
    source: 'live',
    range: 'all',
    profile: { ...BASE_PROFILE, skillLevel: 6, elo: 1275 },
    matches: sample,
    lifetimeAggregate: {
      matches: 1079,
      wins: 507,
      winRate: 47,
      kd: 1.14,
      kr: 0.76,
      adr: 87.3,
      hsPercent: 42,
      longestWinStreak: 8,
      kills: 20500,
      deaths: 17980,
      assists: 4100,
      rounds: 26900,
      headshots: 8610,
      mvps: 2500,
      tripleKills: 1700,
      quadroKills: 320,
      pentaKills: 45,
      maps: mapCycle.map((m, idx) => ({
        map: m,
        matches: 150 + idx,
        wins: 70 + idx,
        losses: 80,
        winRate: 47,
        avgKd: 1.14,
        avgAdr: 87.3,
        avgHsPercent: 42,
        accentColor: '#FF5500',
        callout: 'Active Duty',
      })),
    },
  });
  assert.equal(mateiasu.archetype.id, 'stat-padder');
  assert.equal(mateiasu.archetype.traits.impact < 100, true);
});

test('estimateMatchRating, parseRatePercent, extractAdvancedStats, personalBests, and squad stats work cleanly', () => {
  const avgMatch = makeMatch({ kills: 16, deaths: 16, assists: 4, rounds: 22, adr: 76 });
  const carryMatch = makeMatch({ kills: 31, deaths: 11, assists: 6, rounds: 22, adr: 128 });
  const avgRating = estimateMatchRating(avgMatch);
  const carryRating = estimateMatchRating(carryMatch);
  assert.equal(avgRating >= 0.85 && avgRating <= 1.2, true);
  assert.equal(carryRating > 1.5, true);

  assert.equal(parseRatePercent('0.54'), 54);
  assert.equal(parseRatePercent('54%'), 54);
  assert.equal(parseRatePercent('54'), 54);
  assert.equal(parseRatePercent('1'), 100);
  assert.equal(parseRatePercent('0'), 0);

  const adv = extractAdvancedStats({
    lifetime: {
      '1v1 Win Rate': '0.44',
      'Total 1v1 Wins': '22',
      'Total 1v1 Count': '50',
      '1v2 Win Rate': '20%',
      'Total 1v2 Wins': '6',
      'Total 1v2 Count': '30',
      'Entry Success Rate': '53',
      'Entry Rate': '0.24',
      'Total Entry Wins': '159',
      'Total Entry Count': '300',
      'Utility Damage per Round': '5.4',
      'Utility Success Rate': '38%',
      'Enemies Flashed per Round': '0.31',
      'Flash Success Rate': '0.52',
    },
  });
  assert.ok(adv);
  assert.equal(adv.clutch1v1WinRate, 44);
  assert.equal(adv.clutch1v2WinRate, 20);
  assert.equal(adv.entrySuccessRate, 53);
  assert.equal(adv.entryRate, 24);
  assert.equal(adv.utilityDamagePerRound, 5.4);
  assert.equal(adv.enemiesFlashedPerRound, 0.31);
  assert.equal(adv.flashSuccessRate, 52);

  const demo = getDemoWrappedData('s1mple_demo', '100');
  assert.ok(demo.bestMatch);
  assert.equal(demo.bestMatch.rating > 1.2, true);
  assert.ok(demo.personalBests.mostKills);
  assert.ok(demo.personalBests.highestAdr);
  assert.ok(demo.personalBests.highestRating);
  assert.ok(demo.advancedStats);
  assert.ok(demo.social.mostPlayedWith);
  assert.equal(typeof demo.social.mostPlayedWith.winRateDelta, 'number');
  assert.equal(demo.social.topTeammates.length >= 2, true);
});

test('matchProPlayer matches headshot, AWPer, and IGL playstyles accurately', () => {
  const baseMaps = {
    list: [],
    mostPlayed: null,
    bestMap: null,
    worstMap: null,
  };
  const baseTraits = {
    firepower: 75,
    precision: 70,
    consistency: 82,
    impact: 72,
    versatility: 75,
  };

  // High HS% (65%) rifler -> b1t / Twistzz / donk
  const hsPro = matchProPlayer({
    overview: {
      matches: 100,
      wins: 55,
      losses: 45,
      winRate: 55,
      rounds: 2200,
      estimatedHours: 64,
      kills: 1950,
      deaths: 1650,
      assists: 400,
      kd: 1.18,
      kr: 0.89,
      adr: 80.5,
      headshots: 1268,
      hsPercent: 65,
      mvps: 300,
      tripleKills: 80,
      quadroKills: 15,
      pentaKills: 2,
      hasAdrData: true,
    },
    maps: baseMaps,
    advancedStats: null,
    traits: baseTraits,
  });
  assert.equal(['b1t', 'twistzz', 'donk'].includes(hsPro.primary.id), true);
  assert.equal(hsPro.primary.matchPercent >= 65 && hsPro.primary.matchPercent <= 98, true);
  assert.equal(hsPro.runnersUp.length, 2);
  assert.equal(hsPro.primary.whyYouMatch.length >= 2, true);

  // Low HS% (32%) + high K/D (1.30) -> AWPer (m0NESY or sh1ro)
  const awpPro = matchProPlayer({
    overview: {
      matches: 100,
      wins: 56,
      losses: 44,
      winRate: 56,
      rounds: 2200,
      estimatedHours: 64,
      kills: 2050,
      deaths: 1575,
      assists: 330,
      kd: 1.3,
      kr: 0.93,
      adr: 82.0,
      headshots: 656,
      hsPercent: 32,
      mvps: 320,
      tripleKills: 85,
      quadroKills: 18,
      pentaKills: 3,
      hasAdrData: true,
    },
    maps: baseMaps,
    advancedStats: null,
    traits: baseTraits,
  });
  assert.equal(['monesy', 'sh1ro'].includes(awpPro.primary.id), true);

  // High assists (5.8/game) + modest K/D (0.90) -> IGL (apEX or karrigan)
  const iglPro = matchProPlayer({
    overview: {
      matches: 100,
      wins: 52,
      losses: 48,
      winRate: 52,
      rounds: 2200,
      estimatedHours: 64,
      kills: 1440,
      deaths: 1600,
      assists: 580,
      kd: 0.9,
      kr: 0.65,
      adr: 71.0,
      headshots: 662,
      hsPercent: 46,
      mvps: 190,
      tripleKills: 35,
      quadroKills: 5,
      pentaKills: 0,
      hasAdrData: true,
    },
    maps: baseMaps,
    advancedStats: null,
    traits: { ...baseTraits, consistency: 65 },
  });
  assert.equal(['apex', 'karrigan'].includes(iglPro.primary.id), true);
});
