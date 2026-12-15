import naturesData from './natures.json';
import speciesData from './species.json';
import frlgSpotsData from './spots/frlg.json';
import type { GameVersionGroup, Nature, PokemonSpecies, TrainingSpot } from '@/domain/gen3/types';

export const NATURES: Nature[] = naturesData as Nature[];
export const SPECIES_LIST: PokemonSpecies[] = speciesData as PokemonSpecies[];
export const FRLG_SPOTS: TrainingSpot[] = frlgSpotsData as TrainingSpot[];

export const NATURES_BY_ID: Record<string, Nature> = Object.fromEntries(
  NATURES.map((n) => [n.id, n])
);

export const SPECIES_BY_DEX: Record<number, PokemonSpecies> = Object.fromEntries(
  SPECIES_LIST.map((s) => [s.dexNumber, s])
);

export function getSpotsByGameVersion(version: GameVersionGroup): TrainingSpot[] {
  if (version === 'FRLG') return FRLG_SPOTS;
  // Escalable para RSE cuando se agregue src/data/spots/rse.json
  return [];
}

/**
 * Sprite clásico de 3ª Gen (FireRed/LeafGreen) con caché automática del Service Worker.
 * Incluye fallback al sprite genérico si el específico no existe (ej. Dunsparce FRLG -> RSE/default).
 */
export function getSpriteUrl(dexNumber: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/firered-leafgreen/${dexNumber}.png`;
}

export function getFallbackSpriteUrl(dexNumber: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexNumber}.png`;
}
