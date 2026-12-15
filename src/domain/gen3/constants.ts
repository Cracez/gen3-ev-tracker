import type { EvSpread, GameEdition, GameVersionGroup, StatKey } from './types';

export const MAX_TOTAL_EVS = 510;
export const MAX_STAT_EVS_HARD = 255;
export const MAX_STAT_EVS_OPTIMAL = 252;
export const MAX_VITAMIN_EVS = 100;
export const VITAMIN_DELTA = 10;
export const BERRY_DELTA = 10;

export const STAT_ORDER: readonly StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

/**
 * Orden visual 2x3 fiel al wireframe de Figma (`Slide 16:9 - 15`):
 * Fila 1: PS | Atq esp. | Ataque
 * Fila 2: Velocidad | Def esp. | Defensa
 */
export const CARD_GRID_ORDER: readonly StatKey[] = ['hp', 'spa', 'atk', 'spe', 'spd', 'def'];

export interface StatVisualMeta {
  key: StatKey;
  labelEs: string;
  shortEs: string;
  tableHeaderEs: string;
  vitaminEs: string;
  berryEs: string;
  hex: string;
}

export const STAT_META: Record<StatKey, StatVisualMeta> = {
  hp: {
    key: 'hp',
    labelEs: 'PS',
    shortEs: 'PS',
    tableHeaderEs: 'PS',
    vitaminEs: 'Más PS',
    berryEs: 'Baya Grana',
    hex: '#52F1AA',
  },
  atk: {
    key: 'atk',
    labelEs: 'Ataque',
    shortEs: 'Atq',
    tableHeaderEs: 'Ataque',
    vitaminEs: 'Proteína',
    berryEs: 'Baya Algama',
    hex: '#EE975D',
  },
  def: {
    key: 'def',
    labelEs: 'Defensa',
    shortEs: 'Def',
    tableHeaderEs: 'Defensa',
    vitaminEs: 'Hierro',
    berryEs: 'Baya Ispero',
    hex: '#79D9E9',
  },
  spa: {
    key: 'spa',
    labelEs: 'Atq esp.',
    shortEs: 'At. Esp',
    tableHeaderEs: 'Atq esp.',
    vitaminEs: 'Calcio',
    berryEs: 'Baya Meluce',
    hex: '#E6ACF9',
  },
  spd: {
    key: 'spd',
    labelEs: 'Def esp.',
    shortEs: 'Df. Esp',
    tableHeaderEs: 'Def esp.',
    vitaminEs: 'Zinc',
    berryEs: 'Baya Uvav',
    hex: '#F9DB51',
  },
  spe: {
    key: 'spe',
    labelEs: 'Velocidad',
    shortEs: 'Vel',
    tableHeaderEs: 'Vel.',
    vitaminEs: 'Carburante',
    berryEs: 'Baya Tamate',
    hex: '#7CE8C8',
  },
};

export interface GameRulesConfig {
  version: GameVersionGroup;
  labelEs: string;
  maxTotalEvs: number;
  maxStatEvsHard: number;
  maxVitaminEvs: number;
  supportsEvBerries: boolean;
}

export const GAME_RULES: Record<GameVersionGroup, GameRulesConfig> = {
  FRLG: {
    version: 'FRLG',
    labelEs: 'Rojo Fuego / Verde Hoja',
    maxTotalEvs: MAX_TOTAL_EVS,
    maxStatEvsHard: MAX_STAT_EVS_HARD,
    maxVitaminEvs: MAX_VITAMIN_EVS,
    supportsEvBerries: false,
  },
  RSE: {
    version: 'RSE',
    labelEs: 'Rubí / Zafiro / Esmeralda',
    maxTotalEvs: MAX_TOTAL_EVS,
    maxStatEvsHard: MAX_STAT_EVS_HARD,
    maxVitaminEvs: MAX_VITAMIN_EVS,
    supportsEvBerries: true,
  },
};

export function supportsEvBerries(version: GameVersionGroup, edition?: GameEdition): boolean {
  if (edition) {
    return edition === 'E';
  }
  return GAME_RULES[version].supportsEvBerries;
}

export function createEmptySpread(): EvSpread {
  return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

export interface CompetitivePreset {
  id: string;
  nameEs: string;
  descriptionEs: string;
  spread: EvSpread;
}

export const COMPETITIVE_PRESETS: CompetitivePreset[] = [
  {
    id: 'special-sweeper',
    nameEs: 'Sweeper Especial (252 / 252 / 4)',
    descriptionEs: '252 Atq esp. · 252 Vel · 4 PS',
    spread: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
  },
  {
    id: 'physical-sweeper',
    nameEs: 'Sweeper Físico (252 / 252 / 4)',
    descriptionEs: '252 Ataque · 252 Vel · 4 PS',
    spread: { hp: 4, atk: 252, def: 0, spa: 0, spd: 0, spe: 252 },
  },
  {
    id: 'mixed-wall',
    nameEs: 'Tanque Mixto (252 / 128 / 128)',
    descriptionEs: '252 PS · 128 Def · 128 Def esp.',
    spread: { hp: 252, atk: 0, def: 128, spa: 0, spd: 128, spe: 0 },
  },
  {
    id: 'bulky-special',
    nameEs: 'Bulky Especial (188 / 196 / 122 / 4)',
    descriptionEs: '188 PS · 196 Atq esp. · 122 Def · 4 Def esp.',
    spread: { hp: 188, atk: 0, def: 122, spa: 196, spd: 4, spe: 0 },
  },
  {
    id: 'physical-tank',
    nameEs: 'Muralla Física (252 / 252 / 4)',
    descriptionEs: '252 PS · 252 Defensa · 4 Def esp.',
    spread: { hp: 252, atk: 0, def: 252, spa: 0, spd: 4, spe: 0 },
  },
  {
    id: 'custom-zero',
    nameEs: 'Personalizado (desde 0)',
    descriptionEs: 'Configura cada estadística manualmente',
    spread: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  },
];
