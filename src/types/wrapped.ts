export type TimeRange = '50' | '100' | 'year' | 'all';

export interface NormalizedMatch {
  matchId: string;
  map: string;
  won: boolean;
  score: string;
  rounds: number;
  kills: number;
  deaths: number;
  assists: number;
  kd: number;
  kr: number;
  adr: number;
  headshots: number;
  hsPercent: number;
  mvps: number;
  tripleKills: number;
  quadroKills: number;
  pentaKills: number;
  finishedAt: number; // Unix timestamp in milliseconds
}

export interface AdvancedCombatStats {
  clutch1v1WinRate: number;
  clutch1v1Wins: number;
  clutch1v1Count: number;
  clutch1v2WinRate: number;
  clutch1v2Wins: number;
  clutch1v2Count: number;
  entrySuccessRate: number;
  entryRate: number;
  entryWins: number;
  entryCount: number;
  utilityDamagePerRound: number;
  utilitySuccessRate: number;
  enemiesFlashedPerRound: number;
  flashSuccessRate: number;
}

export interface BestMatchDetails extends NormalizedMatch {
  rating: number;
  entryWins?: number;
  entryCount?: number;
  clutch1v1Wins?: number;
  clutch1v1Count?: number;
  clutch1v2Wins?: number;
  clutch1v2Count?: number;
  utilityDamage?: number;
  enemiesFlashed?: number;
  flashSuccesses?: number;
  sniperKills?: number;
  pistolKills?: number;
  doubleKills?: number;
}

export interface PersonalBestRecord {
  value: number;
  map: string;
  score: string;
  won: boolean;
}

export interface PersonalBests {
  mostKills: PersonalBestRecord | null;
  highestAdr: PersonalBestRecord | null;
  highestRating: PersonalBestRecord | null;
  highestHs: PersonalBestRecord | null;
}

export interface TeammateRecord {
  playerId: string;
  nickname: string;
  avatar: string;
  matches: number;
  wins: number;
  losses?: number;
  winRate: number;
  elo?: number;
  skillLevel?: number;
  country?: string;
  sharePercent?: number;
  avgKdWith?: number;
  avgAdrWith?: number;
  winRateDelta?: number;
  topMap?: { map: string; matches: number; winRate: number } | null;
  recentForm?: ('W' | 'L')[];
}

export interface RivalRecord {
  playerId: string;
  nickname: string;
  avatar: string;
  matches: number;
  lossesAgainst: number;
  lossRate: number;
}

export interface PlayerProfile {
  playerId: string;
  nickname: string;
  avatar: string;
  country: string;
  elo: number;
  skillLevel: number; // 1-10
  region: string;
  activatedAt: string;
}

export interface MapSummary {
  map: string;
  matches: number;
  wins: number;
  losses: number;
  winRate: number;
  avgKd: number;
  avgAdr: number;
  avgHsPercent: number;
  accentColor: string;
  callout: string;
}

export interface TimeBucket {
  id: 'morning' | 'afternoon' | 'prime' | 'latenight';
  label: string;
  hoursLabel: string;
  matches: number;
  wins: number;
  winRate: number;
}

export interface ArchetypeTraits {
  firepower: number;   // 0-100
  precision: number;   // 0-100
  consistency: number; // 0-100
  impact: number;      // 0-100
  versatility: number; // 0-100
}

export interface ArchetypeResult {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accentColor: string;
  description: string;
  traits: ArchetypeTraits;
  highlights: string[];
}

export interface WrappedOverview {
  matches: number;
  wins: number;
  losses: number;
  winRate: number;
  rounds: number;
  estimatedHours: number;
  kills: number;
  deaths: number;
  assists: number;
  kd: number;
  kr: number;
  adr: number;
  headshots: number;
  hsPercent: number;
  mvps: number;
  tripleKills: number;
  quadroKills: number;
  pentaKills: number;
  hasAdrData: boolean;
}

export interface ProStatComparison {
  label: string;
  you: string;
  pro: string;
  youPct: number;
  proPct: number;
}

export interface ProRunnerUp {
  id: string;
  name: string;
  team: string;
  country: string;
  role: string;
  matchPercent: number;
}

export interface ProComparisonResult {
  primary: {
    id: string;
    name: string;
    team: string;
    country: string;
    role: string;
    accentColor: string;
    tagline: string;
    matchPercent: number;
    signatureMaps: string[];
    whyYouMatch: string[];
    statComparison: ProStatComparison[];
  };
  runnersUp: ProRunnerUp[];
}

export interface WrappedData {
  source: 'live' | 'demo';
  range: TimeRange;
  generatedAt: string;
  profile: PlayerProfile;
  overview: WrappedOverview;
  maps: {
    list: MapSummary[];
    mostPlayed: MapSummary | null;
    bestMap: MapSummary | null;
    worstMap: MapSummary | null;
  };
  streaks: {
    longestWin: number;
    longestLoss: number;
    current: { type: 'W' | 'L'; count: number } | null;
    recentForm: ('W' | 'L')[];
  };
  bestMatch: BestMatchDetails | null;
  personalBests: PersonalBests;
  advancedStats: AdvancedCombatStats | null;
  timeOfDay: {
    buckets: TimeBucket[];
    goldenHour: TimeBucket | null;
    dangerZone: TimeBucket | null;
  };
  social: {
    bestDuo: TeammateRecord | null;
    mostPlayedWith: TeammateRecord | null;
    topTeammates: TeammateRecord[];
    sampledLobbyCount: number;
    nemesis: RivalRecord | null;
    isSoloWarrior: boolean;
  };
  archetype: ArchetypeResult;
  proComparison: ProComparisonResult;
  matches: NormalizedMatch[];
}
