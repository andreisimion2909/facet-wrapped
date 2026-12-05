export interface MapMeta {
  name: string;
  accentColor: string;
  callout: string;
}

const MAP_ALIASES: Record<string, string> = {
  de_mirage: 'Mirage',
  mirage: 'Mirage',
  de_dust2: 'Dust II',
  dust2: 'Dust II',
  'dust 2': 'Dust II',
  'dust ii': 'Dust II',
  de_inferno: 'Inferno',
  inferno: 'Inferno',
  de_ancient: 'Ancient',
  ancient: 'Ancient',
  de_anubis: 'Anubis',
  anubis: 'Anubis',
  de_nuke: 'Nuke',
  nuke: 'Nuke',
  de_vertigo: 'Vertigo',
  vertigo: 'Vertigo',
  de_overpass: 'Overpass',
  overpass: 'Overpass',
  de_train: 'Train',
  train: 'Train',
  de_cache: 'Cache',
  cache: 'Cache',
};

export const MAP_META: Record<string, MapMeta> = {
  Mirage: {
    name: 'Mirage',
    accentColor: '#FF8A33',
    callout: 'Mid Window & Connector',
  },
  'Dust II': {
    name: 'Dust II',
    accentColor: '#F5B841',
    callout: 'Long A Doors',
  },
  Inferno: {
    name: 'Inferno',
    accentColor: '#FF5500',
    callout: 'Banana Control',
  },
  Ancient: {
    name: 'Ancient',
    accentColor: '#3FE08C',
    callout: 'Mid & Donut',
  },
  Anubis: {
    name: 'Anubis',
    accentColor: '#38BDF8',
    callout: 'Canal & Mid Water',
  },
  Nuke: {
    name: 'Nuke',
    accentColor: '#60A5FA',
    callout: 'Outside Secret',
  },
  Vertigo: {
    name: 'Vertigo',
    accentColor: '#C084FC',
    callout: 'A Ramp',
  },
  Overpass: {
    name: 'Overpass',
    accentColor: '#B8FF3B',
    callout: 'Monster & Connector',
  },
  Train: {
    name: 'Train',
    accentColor: '#94A3B8',
    callout: 'Ivy & Popdog',
  },
  Cache: {
    name: 'Cache',
    accentColor: '#34D399',
    callout: 'Mid Garage',
  },
};

/**
 * Normalizes raw FACEIT map identifiers (e.g. `de_mirage`, `De_dust2`) into clean display names.
 */
export function normalizeMapName(raw: string | undefined | null): string {
  if (!raw || !raw.trim()) {
    return 'Unknown';
  }
  const cleaned = raw.trim().toLowerCase();
  if (MAP_ALIASES[cleaned]) {
    return MAP_ALIASES[cleaned];
  }
  const stripped = cleaned.replace(/^de_/, '').replace(/_/g, ' ');
  if (MAP_ALIASES[stripped]) {
    return MAP_ALIASES[stripped];
  }
  return stripped.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Returns visual metadata (accent color and signature callout) for a normalized map name.
 */
export function getMapMeta(mapName: string): MapMeta {
  return (
    MAP_META[mapName] ?? {
      name: mapName,
      accentColor: '#FF5500',
      callout: 'Active Duty',
    }
  );
}
