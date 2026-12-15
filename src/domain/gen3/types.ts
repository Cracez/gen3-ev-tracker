export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

export type GameVersionGroup = 'FRLG' | 'RSE';

export type GameEdition = 'FR' | 'LG' | 'R' | 'S' | 'E';

export type EncounterMethod =
  | 'walk'
  | 'cave'
  | 'surf'
  | 'old_rod'
  | 'good_rod'
  | 'super_rod'
  | 'vs_seeker';

export type EvSpread = Record<StatKey, number>;

export interface Nature {
  id: string;
  nameEs: string;
  nameEn: string;
  increased: StatKey | null;
  decreased: StatKey | null;
  isNeutral: boolean;
}

export interface PokemonSpecies {
  dexNumber: number;
  slug: string;
  nameEs: string;
  nameEn: string;
  types: string[];
  evYield: EvSpread;
  baseStats: EvSpread;
}

export interface StatProjection {
  stat: StatKey;
  base: number;
  atZeroEv: number;
  current: number;
  target: number;
  evGainCurrent: number;
  evGainTarget: number;
  natureModifier: 0.9 | 1 | 1.1;
}

export interface PokeApiEncounterLocation {
  locationArea: string;
  locationLabel: string;
  editions: GameEdition[];
  methods: string[];
  minLevel: number;
  maxLevel: number;
  maxChance: number;
}

export interface PokeApiPokemonDetail {
  dexNumber: number;
  slug: string;
  nameEs: string;
  nameEn: string;
  types: string[];
  evYield: EvSpread;
  baseStats: EvSpread;
  encounters: PokeApiEncounterLocation[];
}

export interface TrainingSpot {
  id: string;
  gameVersion: GameVersionGroup;
  editions: GameEdition[];
  dexNumber: number;
  locationEs: string;
  locationEn: string;
  method: EncounterMethod;
  encounterRatePct: number;
  levelRange: [number, number];
  primaryStat: StatKey;
  isPureSpot: boolean;
  isRecommended: boolean;
  notesEs: string;
}

export interface TrainingPokemon {
  id: string;
  gameVersion: GameVersionGroup;
  edition?: GameEdition;
  dexNumber: number;
  nickname?: string;
  natureId: string;
  hasPokerus: boolean;
  hasMachoBrace: boolean;
  lockAt252: boolean;
  currentEvs: EvSpread;
  targetEvs: EvSpread;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface EvActionSnapshot {
  previousEvs: EvSpread;
  label: string;
  timestamp: number;
}

export type EvWarningCode =
  | 'capped_252'
  | 'capped_255'
  | 'capped_510'
  | 'vitamin_limit_100'
  | 'stray_ev'
  | 'berry_at_zero';

export interface EvApplyResult {
  nextEvs: EvSpread;
  appliedDelta: EvSpread;
  totalApplied: number;
  warnings: EvWarningCode[];
  rejectedReason?: 'vitamin_limit_100' | 'total_at_510' | 'stat_capped' | 'berry_at_zero';
}

export interface StatProgress {
  stat: StatKey;
  current: number;
  target: number;
  remainingToTarget: number;
  effectiveStatBonus: number;
  wastedEvs: number;
  isTargetMet: boolean;
  isAtOptimalCap: boolean;
  isAtHardCap: boolean;
  isStray: boolean;
}
