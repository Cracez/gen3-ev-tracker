import { SPECIES_BY_DEX } from '@/data/catalog';
import { createEmptySpread } from '@/domain/gen3/constants';
import type {
  EvSpread,
  GameEdition,
  GameVersionGroup,
  PokeApiEncounterLocation,
  PokeApiPokemonDetail,
  StatKey,
} from '@/domain/gen3/types';

export type PokeApiDataSource = 'live-api' | 'cache' | 'offline-catalog';

export interface PokeApiFetchResult {
  data: PokeApiPokemonDetail;
  source: PokeApiDataSource;
  fetchedAt: string;
  error?: string;
}

interface CacheEntry {
  data: PokeApiPokemonDetail;
  fetchedAt: string;
  expiresAt: number;
}

interface RawPokeApiStat {
  base_stat: number;
  effort: number;
  stat: { name: string };
}

interface RawPokeApiType {
  slot: number;
  type: { name: string };
}

interface RawPokeApiEncounter {
  location_area: { name: string };
  version_details: Array<{
    version: { name: string };
    max_chance: number;
    encounter_details: Array<{
      min_level: number;
      max_level: number;
      method: { name: string };
    }>;
  }>;
}

const POKEAPI_BASE = 'https://pokeapi.co/api/v2';
const CACHE_STORAGE_KEY = 'gen3_pokeapi_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

const memoryCache = new Map<string, CacheEntry>();

const STAT_MAP: Record<string, StatKey> = {
  hp: 'hp',
  attack: 'atk',
  defense: 'def',
  'special-attack': 'spa',
  'special-defense': 'spd',
  speed: 'spe',
};

const VERSION_MAP_BY_GROUP: Record<GameVersionGroup, Record<string, GameEdition>> = {
  FRLG: {
    firered: 'FR',
    leafgreen: 'LG',
  },
  RSE: {
    ruby: 'R',
    sapphire: 'S',
    emerald: 'E',
  },
};

const METHOD_LABELS_ES: Record<string, string> = {
  walk: 'Hierba / Cueva',
  surf: 'Surf',
  'old-rod': 'Caña Vieja',
  'good-rod': 'Caña Buena',
  'super-rod': 'Supercaña',
  'rock-smash': 'Golpe Roca',
  gift: 'Regalo',
  'gift-egg': 'Huevo regalo',
  'only-one': 'Encuentro único',
};

function getCacheKey(dexNumber: number, gameVersion: GameVersionGroup): string {
  return `${gameVersion}:${dexNumber}`;
}

function readPersistentCache(): Record<string, CacheEntry> {
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CacheEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePersistentCache(key: string, entry: CacheEntry): void {
  try {
    const all = readPersistentCache();
    all[key] = entry;
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Silencioso si el almacenamiento local está lleno o restringido
  }
}

export function clearPokeApiMemoryCache(): void {
  memoryCache.clear();
}

export function formatLocationAreaName(slug: string): string {
  return slug
    .replace(/-area$/i, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function translateMethod(methodSlug: string): string {
  return METHOD_LABELS_ES[methodSlug] ?? methodSlug.replace(/-/g, ' ');
}

function normalizeEncounters(
  rawEncounters: RawPokeApiEncounter[],
  gameVersion: GameVersionGroup
): PokeApiEncounterLocation[] {
  const allowedVersions = VERSION_MAP_BY_GROUP[gameVersion];
  const normalized: PokeApiEncounterLocation[] = [];

  for (const area of rawEncounters) {
    const matchingDetails = (area.version_details ?? []).filter(
      (vd) => vd.version?.name in allowedVersions
    );
    if (matchingDetails.length === 0) continue;

    const editionSet = new Set<GameEdition>();
    const methodSet = new Set<string>();
    let minLevel = Number.POSITIVE_INFINITY;
    let maxLevel = 0;
    let maxChance = 0;

    for (const vd of matchingDetails) {
      const edition = allowedVersions[vd.version.name];
      if (edition) editionSet.add(edition);
      if (vd.max_chance > maxChance) maxChance = vd.max_chance;

      for (const ed of vd.encounter_details ?? []) {
        if (ed.method?.name) methodSet.add(translateMethod(ed.method.name));
        if (ed.min_level < minLevel) minLevel = ed.min_level;
        if (ed.max_level > maxLevel) maxLevel = ed.max_level;
      }
    }

    normalized.push({
      locationArea: area.location_area.name,
      locationLabel: formatLocationAreaName(area.location_area.name),
      editions: Array.from(editionSet),
      methods: Array.from(methodSet),
      minLevel: Number.isFinite(minLevel) ? minLevel : 1,
      maxLevel: maxLevel > 0 ? maxLevel : 1,
      maxChance,
    });
  }

  return normalized.sort((a, b) => b.maxChance - a.maxChance);
}

function buildOfflineFallback(
  dexNumber: number,
  errorMsg?: string
): PokeApiFetchResult {
  const local = SPECIES_BY_DEX[dexNumber];
  return {
    data: {
      dexNumber,
      slug: local?.slug ?? `pokemon-${dexNumber}`,
      nameEs: local?.nameEs ?? `Pokémon #${dexNumber}`,
      nameEn: local?.nameEn ?? `Pokemon #${dexNumber}`,
      types: local?.types ?? [],
      evYield: local?.evYield ?? createEmptySpread(),
      baseStats: local?.baseStats ?? createEmptySpread(),
      encounters: [],
    },
    source: 'offline-catalog',
    fetchedAt: new Date().toISOString(),
    error: errorMsg,
  };
}

/**
 * Consulta PokéAPI v2 (/pokemon/{id} y /pokemon/{id}/encounters) con caché híbrida
 * (Memoria + localStorage, TTL 7 días) y fallback automático al catálogo local si no hay red.
 */
export async function fetchPokemonDetailFromApi(
  dexNumber: number,
  gameVersion: GameVersionGroup = 'FRLG',
  options: { forceRefresh?: boolean; signal?: AbortSignal } = {}
): Promise<PokeApiFetchResult> {
  const key = getCacheKey(dexNumber, gameVersion);
  const now = Date.now();

  if (!options.forceRefresh) {
    const memHit = memoryCache.get(key);
    if (memHit && memHit.expiresAt > now) {
      return { data: memHit.data, source: 'cache', fetchedAt: memHit.fetchedAt };
    }

    const diskCache = readPersistentCache();
    const diskHit = diskCache[key];
    if (diskHit && diskHit.expiresAt > now) {
      memoryCache.set(key, diskHit);
      return { data: diskHit.data, source: 'cache', fetchedAt: diskHit.fetchedAt };
    }
  }

  try {
    const [pokemonRes, encountersRes] = await Promise.all([
      fetch(`${POKEAPI_BASE}/pokemon/${dexNumber}`, { signal: options.signal }),
      fetch(`${POKEAPI_BASE}/pokemon/${dexNumber}/encounters`, { signal: options.signal }),
    ]);

    if (!pokemonRes.ok) {
      throw new Error(`PokéAPI respondió HTTP ${pokemonRes.status}`);
    }

    const rawPokemon = (await pokemonRes.json()) as {
      name: string;
      stats: RawPokeApiStat[];
      types: RawPokeApiType[];
    };

    const rawEncounters: RawPokeApiEncounter[] = encountersRes.ok
      ? ((await encountersRes.json()) as RawPokeApiEncounter[])
      : [];

    const evYield: EvSpread = createEmptySpread();
    const baseStats: EvSpread = createEmptySpread();

    for (const s of rawPokemon.stats ?? []) {
      const statKey = STAT_MAP[s.stat?.name];
      if (!statKey) continue;
      evYield[statKey] = Number(s.effort ?? 0);
      baseStats[statKey] = Number(s.base_stat ?? 0);
    }

    const local = SPECIES_BY_DEX[dexNumber];
    const detail: PokeApiPokemonDetail = {
      dexNumber,
      slug: rawPokemon.name ?? local?.slug ?? `pokemon-${dexNumber}`,
      nameEs: local?.nameEs ?? rawPokemon.name,
      nameEn: local?.nameEn ?? rawPokemon.name,
      types: (rawPokemon.types ?? [])
        .slice()
        .sort((a, b) => a.slot - b.slot)
        .map((t) => t.type?.name)
        .filter(Boolean),
      evYield,
      baseStats,
      encounters: normalizeEncounters(rawEncounters, gameVersion),
    };

    const fetchedAt = new Date().toISOString();
    const entry: CacheEntry = {
      data: detail,
      fetchedAt,
      expiresAt: now + CACHE_TTL_MS,
    };
    memoryCache.set(key, entry);
    writePersistentCache(key, entry);

    return { data: detail, source: 'live-api', fetchedAt };
  } catch (err) {
    // Si falló el refresh forzado pero existe en caché previa, devolvemos caché antes que offline puro
    const diskHit = readPersistentCache()[key];
    if (diskHit) {
      return {
        data: diskHit.data,
        source: 'cache',
        fetchedAt: diskHit.fetchedAt,
        error: err instanceof Error ? err.message : 'Sin conexión; usando caché guardada.',
      };
    }

    return buildOfflineFallback(
      dexNumber,
      err instanceof Error ? err.message : 'Sin conexión a PokéAPI; usando catálogo local.'
    );
  }
}
