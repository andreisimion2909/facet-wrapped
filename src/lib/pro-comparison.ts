import type {
  AdvancedCombatStats,
  ArchetypeTraits,
  ProComparisonResult,
  ProRunnerUp,
  ProStatComparison,
  WrappedData,
  WrappedOverview,
} from '@/types/wrapped';

interface ProProfile {
  id: string;
  name: string;
  team: string;
  country: string;
  role: string;
  accentColor: string;
  tagline: string;
  kd: number;
  adr: number;
  hsPercent: number;
  assistRate: number;
  clutch1v1: number;
  entryStyle: number; // 0-100 aggression index
  consistency: number; // 0-100
  signatureMaps: string[];
}

const PRO_ROSTER: ProProfile[] = [
  {
    id: 'donk',
    name: 'donk',
    team: 'Team Spirit',
    country: 'RU',
    role: 'Hyper-Aggro Entry',
    accentColor: '#FF5500',
    tagline: 'Pure W-key firepower—takes every opening fight and wins it with crisp first-bullet taps.',
    kd: 1.38,
    adr: 98.4,
    hsPercent: 60.5,
    assistRate: 4.1,
    clutch1v1: 54,
    entryStyle: 96,
    consistency: 82,
    signatureMaps: ['Mirage', 'Ancient', 'Dust II', 'Nuke'],
  },
  {
    id: 'zywoo',
    name: 'ZywOo',
    team: 'Vitality',
    country: 'FR',
    role: 'Hybrid Superstar',
    accentColor: '#FFB800',
    tagline: 'Zero wasted movement, effortless rifle-to-AWP swaps, and calm late-round conversions.',
    kd: 1.42,
    adr: 90.2,
    hsPercent: 43.0,
    assistRate: 4.4,
    clutch1v1: 66,
    entryStyle: 64,
    consistency: 93,
    signatureMaps: ['Inferno', 'Dust II', 'Mirage', 'Anubis'],
  },
  {
    id: 'monesy',
    name: 'm0NESY',
    team: 'G2 / Falcons',
    country: 'RU',
    role: 'Playmaking AWPer',
    accentColor: '#38BDF8',
    tagline: 'Lightning-fast AWP flicks paired with fearless mid-round re-peeks and clutch composure.',
    kd: 1.36,
    adr: 83.5,
    hsPercent: 32.5,
    assistRate: 3.4,
    clutch1v1: 63,
    entryStyle: 72,
    consistency: 86,
    signatureMaps: ['Ancient', 'Inferno', 'Mirage', 'Dust II'],
  },
  {
    id: 'niko',
    name: 'NiKo',
    team: 'G2 / Falcons',
    country: 'BA',
    role: 'Star Rifler',
    accentColor: '#FF5500',
    tagline: 'Heavy-impact Deagle and AK duels with relentless site-cracking damage output.',
    kd: 1.24,
    adr: 89.6,
    hsPercent: 52.5,
    assistRate: 4.3,
    clutch1v1: 52,
    entryStyle: 84,
    consistency: 80,
    signatureMaps: ['Mirage', 'Inferno', 'Nuke', 'Ancient'],
  },
  {
    id: 'ropz',
    name: 'ropz',
    team: 'FaZe / Vitality',
    country: 'EE',
    role: 'Clinical Lurker',
    accentColor: '#3FE08C',
    tagline: 'Textbook timings, disciplined crosshair placement, and ice-cold 1vX late-round reads.',
    kd: 1.24,
    adr: 81.2,
    hsPercent: 51.0,
    assistRate: 3.7,
    clutch1v1: 64,
    entryStyle: 42,
    consistency: 90,
    signatureMaps: ['Inferno', 'Mirage', 'Nuke', 'Overpass'],
  },
  {
    id: 'b1t',
    name: 'b1t',
    team: 'NAVI',
    country: 'UA',
    role: 'Headshot Machine',
    accentColor: '#B8FF3B',
    tagline: 'Surgical first-bullet precision—every spray feels like a clean one-tap highlight.',
    kd: 1.18,
    adr: 79.4,
    hsPercent: 66.5,
    assistRate: 3.9,
    clutch1v1: 55,
    entryStyle: 58,
    consistency: 84,
    signatureMaps: ['Mirage', 'Ancient', 'Inferno', 'Dust II'],
  },
  {
    id: 's1mple',
    name: 's1mple',
    team: 'NAVI Legend',
    country: 'UA',
    role: 'Aggressive Carry',
    accentColor: '#FFB800',
    tagline: 'High-ego peeks, big multi-kills, and total refusal to play safe when a round is on the line.',
    kd: 1.33,
    adr: 87.8,
    hsPercent: 40.5,
    assistRate: 3.6,
    clutch1v1: 60,
    entryStyle: 80,
    consistency: 74,
    signatureMaps: ['Mirage', 'Dust II', 'Nuke', 'Overpass'],
  },
  {
    id: 'sh1ro',
    name: 'sh1ro',
    team: 'Team Spirit',
    country: 'RU',
    role: 'Turret AWPer',
    accentColor: '#F5B841',
    tagline: 'Unbreakable angle holds, sky-high survival rate, and ruthless post-plant 1v1 closers.',
    kd: 1.32,
    adr: 76.5,
    hsPercent: 29.0,
    assistRate: 3.1,
    clutch1v1: 67,
    entryStyle: 34,
    consistency: 92,
    signatureMaps: ['Anubis', 'Dust II', 'Nuke', 'Mirage'],
  },
  {
    id: 'twistzz',
    name: 'Twistzz',
    team: 'Liquid',
    country: 'CA',
    role: 'Precision Rifler',
    accentColor: '#B8FF3B',
    tagline: 'Crisp micro-adjustments, high headshot percentage, and steady secondary-entry trade impact.',
    kd: 1.16,
    adr: 80.5,
    hsPercent: 63.0,
    assistRate: 4.5,
    clutch1v1: 56,
    entryStyle: 60,
    consistency: 83,
    signatureMaps: ['Nuke', 'Ancient', 'Inferno', 'Anubis'],
  },
  {
    id: 'flamez',
    name: 'flameZ',
    team: 'Vitality',
    country: 'IL',
    role: 'Fearless Entry',
    accentColor: '#FF5500',
    tagline: 'Dives through smokes first so your team can walk onto free sites and trade clean.',
    kd: 1.10,
    adr: 83.0,
    hsPercent: 52.0,
    assistRate: 4.8,
    clutch1v1: 48,
    entryStyle: 92,
    consistency: 72,
    signatureMaps: ['Anubis', 'Inferno', 'Mirage', 'Vertigo'],
  },
  {
    id: 'jl',
    name: 'jL',
    team: 'NAVI',
    country: 'LT',
    role: 'Momentum Playmaker',
    accentColor: '#FF8A33',
    tagline: 'Volatile swing rounds, huge multi-kill bursts on key rounds, and fearless confidence.',
    kd: 1.15,
    adr: 84.5,
    hsPercent: 50.5,
    assistRate: 4.4,
    clutch1v1: 52,
    entryStyle: 78,
    consistency: 65,
    signatureMaps: ['Ancient', 'Mirage', 'Anubis', 'Inferno'],
  },
  {
    id: 'xantares',
    name: 'XANTARES',
    team: 'Aurora / EF',
    country: 'TR',
    role: 'Turret Entry',
    accentColor: '#FF3B5C',
    tagline: 'Relentless peek mechanics, blistering ADR, and constant duel pressure on every lane.',
    kd: 1.24,
    adr: 93.8,
    hsPercent: 54.0,
    assistRate: 4.0,
    clutch1v1: 47,
    entryStyle: 94,
    consistency: 78,
    signatureMaps: ['Dust II', 'Anubis', 'Mirage', 'Vertigo'],
  },
  {
    id: 'frozen',
    name: 'frozen',
    team: 'FaZe',
    country: 'SK',
    role: 'All-Around Anchor',
    accentColor: '#3FE08C',
    tagline: 'Consistent fragging on every map with rock-solid site anchoring and reliable trades.',
    kd: 1.17,
    adr: 82.0,
    hsPercent: 50.0,
    assistRate: 4.6,
    clutch1v1: 57,
    entryStyle: 55,
    consistency: 88,
    signatureMaps: ['Nuke', 'Ancient', 'Mirage', 'Inferno'],
  },
  {
    id: 'jimpphat',
    name: 'Jimpphat',
    team: 'MOUZ',
    country: 'FI',
    role: 'Lockdown Anchor',
    accentColor: '#38BDF8',
    tagline: 'Quietly shuts down entire bombsites with smart utility, patience, and clutch precision.',
    kd: 1.14,
    adr: 75.8,
    hsPercent: 49.0,
    assistRate: 4.7,
    clutch1v1: 62,
    entryStyle: 38,
    consistency: 89,
    signatureMaps: ['Nuke', 'Mirage', 'Ancient', 'Vertigo'],
  },
  {
    id: 'apex',
    name: 'apEX',
    team: 'Vitality',
    country: 'FR',
    role: 'Aggressive IGL',
    accentColor: '#FF3B5C',
    tagline: 'Loud utility, selfless entry baiting, and high assist numbers setting up star teammates.',
    kd: 0.93,
    adr: 73.5,
    hsPercent: 47.0,
    assistRate: 5.9,
    clutch1v1: 43,
    entryStyle: 84,
    consistency: 64,
    signatureMaps: ['Inferno', 'Nuke', 'Dust II', 'Anubis'],
  },
  {
    id: 'karrigan',
    name: 'karrigan',
    team: 'FaZe',
    country: 'DK',
    role: 'Tactical IGL',
    accentColor: '#38BDF8',
    tagline: 'Sacrifices personal K/D for flash assists, space creation, and late-round mastermind calls.',
    kd: 0.87,
    adr: 68.5,
    hsPercent: 45.5,
    assistRate: 5.8,
    clutch1v1: 49,
    entryStyle: 70,
    consistency: 66,
    signatureMaps: ['Inferno', 'Nuke', 'Mirage', 'Ancient'],
  },
];

function clampPct(val: number): number {
  return Math.max(8, Math.min(100, Math.round(val)));
}

function buildReasons(
  pro: ProProfile,
  overview: WrappedOverview,
  maps: WrappedData['maps'],
  advancedStats: AdvancedCombatStats | null,
  assistRate: number
): string[] {
  const reasons: string[] = [];

  const hsDiff = Math.abs(overview.hsPercent - pro.hsPercent);
  if (hsDiff <= 6) {
    reasons.push(
      `Near-identical headshot profile: your ${overview.hsPercent}% HS rate closely mirrors ${pro.name}'s ${pro.hsPercent}%.`
    );
  } else if (overview.hsPercent <= 40 && pro.hsPercent <= 41) {
    reasons.push(
      `Body-shot & big-gun efficiency: ${overview.kd.toFixed(2)} K/D with ${overview.hsPercent}% HS matches ${pro.name}'s AWP-heavy impact.`
    );
  } else if (overview.hsPercent >= 56 && pro.hsPercent >= 56) {
    reasons.push(
      `Crisp first-bullet discipline: both you (${overview.hsPercent}%) and ${pro.name} (${pro.hsPercent}%) live above 55% HS.`
    );
  }

  if (overview.hasAdrData) {
    const adrDiff = Math.abs(overview.adr - pro.adr);
    if (adrDiff <= 8) {
      reasons.push(
        `Damage tempo aligns cleanly: ${overview.adr.toFixed(1)} ADR vs ${pro.name}'s ${pro.adr.toFixed(1)} ADR.`
      );
    } else if (overview.adr >= 88 && pro.adr >= 88) {
      reasons.push(
        `Relentless round pressure: ${overview.adr.toFixed(1)} ADR puts you in the same aggressive damage tier as ${pro.name}.`
      );
    }
  }

  if (advancedStats && advancedStats.clutch1v1WinRate > 0) {
    const clutchDiff = Math.abs(advancedStats.clutch1v1WinRate - pro.clutch1v1);
    if (clutchDiff <= 8) {
      reasons.push(
        `Clutch composure: your ${advancedStats.clutch1v1WinRate}% 1v1 win rate mirrors ${pro.name}'s ${pro.clutch1v1}%.`
      );
    }
  }

  if (assistRate >= 4.7 && pro.assistRate >= 4.7) {
    reasons.push(
      `Team-first setup play: averaging ${assistRate.toFixed(1)} assists/game matches ${pro.name}'s utility & trade-heavy style.`
    );
  }

  const sharedMap = [maps.bestMap?.map, maps.mostPlayed?.map].find(
    (m): m is string => Boolean(m && pro.signatureMaps.includes(m))
  );
  if (sharedMap && reasons.length < 3) {
    reasons.push(
      `Shared comfort pick: ${sharedMap} is one of both your top maps and ${pro.name}'s signature battlegrounds.`
    );
  }

  if (reasons.length < 2) {
    reasons.push(
      `Balanced duel profile (${overview.kd.toFixed(2)} K/D, ${overview.winRate}% WR) lines up with ${pro.name}'s ${pro.role.toLowerCase()} blueprint.`
    );
  }

  return reasons.slice(0, 3);
}

/**
 * Matches a player's CS2 stats and playstyle fingerprint to the closest CS2 pro player.
 */
export function matchProPlayer(input: {
  overview: WrappedOverview;
  maps: WrappedData['maps'];
  advancedStats: AdvancedCombatStats | null;
  traits: ArchetypeTraits;
}): ProComparisonResult {
  const { overview, maps, advancedStats, traits } = input;
  const safeMatches = Math.max(1, overview.matches);
  const assistRate = overview.assists > 0 ? overview.assists / safeMatches : 4.2;
  const userAdr = overview.hasAdrData ? overview.adr : Math.min(105, Math.max(62, overview.kd * 72));
  const userClutch = advancedStats?.clutch1v1WinRate && advancedStats.clutch1v1WinRate > 0
    ? advancedStats.clutch1v1WinRate
    : 50;
  const userEntry =
    advancedStats?.entryRate && advancedStats.entryRate > 0
      ? Math.min(100, advancedStats.entryRate * 3.4)
      : Math.min(100, Math.max(25, (userAdr - 60) * 1.8 + 30));

  const scored = PRO_ROSTER.map((pro) => {
    const hsDist = Math.abs(overview.hsPercent - pro.hsPercent) / 30;
    const adrDist = Math.abs(userAdr - pro.adr) / 28;
    const kdDist = Math.abs(overview.kd - pro.kd) / 0.55;
    const assistDist = Math.abs(assistRate - pro.assistRate) / 2.5;
    const clutchDist = Math.abs(userClutch - pro.clutch1v1) / 25;
    const entryDist = Math.abs(userEntry - pro.entryStyle) / 55;
    const consDist = Math.abs(traits.consistency - pro.consistency) / 45;

    let mapBonus = 0;
    if (maps.bestMap && pro.signatureMaps.includes(maps.bestMap.map)) mapBonus += 0.05;
    if (maps.mostPlayed && pro.signatureMaps.includes(maps.mostPlayed.map)) mapBonus += 0.05;

    const totalDist =
      hsDist * 0.28 +
      adrDist * 0.20 +
      kdDist * 0.16 +
      assistDist * 0.12 +
      clutchDist * 0.10 +
      entryDist * 0.08 +
      consDist * 0.06 -
      mapBonus;

    const rawPct = Math.round(98 - totalDist * 28);
    const matchPercent = Math.min(97, Math.max(68, rawPct));

    return { pro, matchPercent, dist: totalDist };
  });

  scored.sort((a, b) => a.dist - b.dist || b.matchPercent - a.matchPercent);

  const top = scored[0];
  const runnersUp: ProRunnerUp[] = scored.slice(1, 3).map(({ pro, matchPercent }) => ({
    id: pro.id,
    name: pro.name,
    team: pro.team,
    country: pro.country,
    role: pro.role,
    matchPercent,
  }));

  const statComparison: ProStatComparison[] = [
    {
      label: 'K/D Ratio',
      you: overview.kd.toFixed(2),
      pro: top.pro.kd.toFixed(2),
      youPct: clampPct((overview.kd / 1.55) * 100),
      proPct: clampPct((top.pro.kd / 1.55) * 100),
    },
    {
      label: 'Avg ADR',
      you: overview.hasAdrData ? overview.adr.toFixed(1) : `~${userAdr.toFixed(1)}`,
      pro: top.pro.adr.toFixed(1),
      youPct: clampPct((userAdr / 105) * 100),
      proPct: clampPct((top.pro.adr / 105) * 100),
    },
    {
      label: 'Headshot %',
      you: `${overview.hsPercent}%`,
      pro: `${top.pro.hsPercent}%`,
      youPct: clampPct((overview.hsPercent / 72) * 100),
      proPct: clampPct((top.pro.hsPercent / 72) * 100),
    },
    advancedStats && advancedStats.clutch1v1WinRate > 0
      ? {
          label: '1v1 Clutch %',
          you: `${advancedStats.clutch1v1WinRate}%`,
          pro: `${top.pro.clutch1v1}%`,
          youPct: clampPct((advancedStats.clutch1v1WinRate / 75) * 100),
          proPct: clampPct((top.pro.clutch1v1 / 75) * 100),
        }
      : {
          label: 'Assists / Game',
          you: assistRate.toFixed(1),
          pro: top.pro.assistRate.toFixed(1),
          youPct: clampPct((assistRate / 7) * 100),
          proPct: clampPct((top.pro.assistRate / 7) * 100),
        },
  ];

  return {
    primary: {
      id: top.pro.id,
      name: top.pro.name,
      team: top.pro.team,
      country: top.pro.country,
      role: top.pro.role,
      accentColor: top.pro.accentColor,
      tagline: top.pro.tagline,
      matchPercent: top.matchPercent,
      signatureMaps: top.pro.signatureMaps,
      whyYouMatch: buildReasons(top.pro, overview, maps, advancedStats, assistRate),
      statComparison,
    },
    runnersUp,
  };
}
