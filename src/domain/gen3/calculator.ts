import {
  BERRY_DELTA,
  MAX_STAT_EVS_HARD,
  MAX_STAT_EVS_OPTIMAL,
  MAX_TOTAL_EVS,
  MAX_VITAMIN_EVS,
  STAT_ORDER,
  VITAMIN_DELTA,
  createEmptySpread,
} from './constants';
import type {
  EvApplyResult,
  EvSpread,
  EvWarningCode,
  Nature,
  StatKey,
  StatProgress,
  StatProjection,
  TrainingPokemon,
} from './types';

export function getTotalEvs(evs: EvSpread): number {
  return STAT_ORDER.reduce((sum, stat) => sum + (evs[stat] ?? 0), 0);
}

export function getRemainingTotalEvs(evs: EvSpread): number {
  return Math.max(0, MAX_TOTAL_EVS - getTotalEvs(evs));
}

export function getStatCap(lockAt252: boolean): number {
  return lockAt252 ? MAX_STAT_EVS_OPTIMAL : MAX_STAT_EVS_HARD;
}

export function getCombatMultiplier(hasPokerus: boolean, hasMachoBrace: boolean): 1 | 2 | 4 {
  const pokerusMult = hasPokerus ? 2 : 1;
  const braceMult = hasMachoBrace ? 2 : 1;
  return (pokerusMult * braceMult) as 1 | 2 | 4;
}

export function canApplyVitamin(
  pokemon: TrainingPokemon,
  stat: StatKey
): { allowed: boolean; reason?: 'stat_at_100' | 'total_at_510' } {
  const current = pokemon.currentEvs[stat];
  const total = getTotalEvs(pokemon.currentEvs);

  if (total >= MAX_TOTAL_EVS) {
    return { allowed: false, reason: 'total_at_510' };
  }
  if (current >= MAX_VITAMIN_EVS) {
    return { allowed: false, reason: 'stat_at_100' };
  }
  return { allowed: true };
}

/**
 * Aplica una vitamina (+10 EVs) siguiendo estrictamente Gen 3:
 * - No se multiplica por Pokérus ni Vestidura.
 * - Tope estricto de 100 EVs por estadística vía vitaminas (94 -> 100).
 * - Respeta el límite total de 510 EVs.
 */
export function applyVitamin(pokemon: TrainingPokemon, stat: StatKey): EvApplyResult {
  const check = canApplyVitamin(pokemon, stat);
  const nextEvs = { ...pokemon.currentEvs };
  const appliedDelta = createEmptySpread();

  if (!check.allowed) {
    return {
      nextEvs,
      appliedDelta,
      totalApplied: 0,
      warnings: check.reason === 'stat_at_100' ? ['vitamin_limit_100'] : ['capped_510'],
      rejectedReason: check.reason === 'stat_at_100' ? 'vitamin_limit_100' : 'total_at_510',
    };
  }

  const current = nextEvs[stat];
  const remainingTotal = getRemainingTotalEvs(nextEvs);
  const maxAllowedForStat = Math.min(MAX_VITAMIN_EVS, getStatCap(pokemon.lockAt252));
  const roomInStat = Math.max(0, maxAllowedForStat - current);
  const added = Math.min(VITAMIN_DELTA, roomInStat, remainingTotal);

  if (added <= 0) {
    return {
      nextEvs,
      appliedDelta,
      totalApplied: 0,
      warnings: ['capped_510'],
      rejectedReason: 'total_at_510',
    };
  }

  nextEvs[stat] = current + added;
  appliedDelta[stat] = added;

  const warnings: EvWarningCode[] = [];
  if (nextEvs[stat] >= MAX_VITAMIN_EVS && added < VITAMIN_DELTA) {
    warnings.push('vitamin_limit_100');
  }
  if (getTotalEvs(nextEvs) >= MAX_TOTAL_EVS) {
    warnings.push('capped_510');
  }
  if (pokemon.targetEvs[stat] === 0) {
    warnings.push('stray_ev');
  }

  return {
    nextEvs,
    appliedDelta,
    totalApplied: added,
    warnings,
  };
}

/**
 * Baya reductora de Esmeralda (Gen 3): resta exactamente 10 EVs (clamp a 0),
 * sin importar si el stat tenía más de 100 EVs.
 */
export function applyBerry(pokemon: TrainingPokemon, stat: StatKey): EvApplyResult {
  const nextEvs = { ...pokemon.currentEvs };
  const appliedDelta = createEmptySpread();
  const current = nextEvs[stat];

  if (current <= 0) {
    return {
      nextEvs,
      appliedDelta,
      totalApplied: 0,
      warnings: ['berry_at_zero'],
      rejectedReason: 'berry_at_zero',
    };
  }

  const removed = Math.min(BERRY_DELTA, current);
  nextEvs[stat] = current - removed;
  appliedDelta[stat] = -removed;

  return {
    nextEvs,
    appliedDelta,
    totalApplied: -removed,
    warnings: [],
  };
}

/**
 * Aplica los EVs de derrotar un Pokémon salvaje o entrenador:
 * - Multiplica por Pokérus (x2) y/o Vestidura (x2) hasta x4.
 * - Respeta bloqueo 252 (o 255 si está desbloqueado) y tope global 510.
 */
export function applyCombatKo(
  pokemon: TrainingPokemon,
  enemyYield: EvSpread
): EvApplyResult {
  const multiplier = getCombatMultiplier(pokemon.hasPokerus, pokemon.hasMachoBrace);
  const statCap = getStatCap(pokemon.lockAt252);
  const nextEvs = { ...pokemon.currentEvs };
  const appliedDelta = createEmptySpread();
  const warnings = new Set<EvWarningCode>();

  let totalApplied = 0;

  for (const stat of STAT_ORDER) {
    const baseYield = enemyYield[stat] ?? 0;
    if (baseYield <= 0) continue;

    const rawGain = baseYield * multiplier;
    const current = nextEvs[stat];
    const remainingTotal = getRemainingTotalEvs(nextEvs);
    const roomInStat = Math.max(0, statCap - current);
    const actualGain = Math.min(rawGain, roomInStat, remainingTotal);

    if (actualGain < rawGain) {
      if (remainingTotal < rawGain && remainingTotal <= roomInStat) {
        warnings.add('capped_510');
      }
      if (roomInStat < rawGain) {
        warnings.add(pokemon.lockAt252 ? 'capped_252' : 'capped_255');
      }
    }

    if (actualGain > 0) {
      nextEvs[stat] = current + actualGain;
      appliedDelta[stat] = actualGain;
      totalApplied += actualGain;

      if (pokemon.targetEvs[stat] === 0) {
        warnings.add('stray_ev');
      }
    }
  }

  if (totalApplied === 0) {
    const remainingTotal = getRemainingTotalEvs(pokemon.currentEvs);
    const rejectedReason = remainingTotal <= 0 ? 'total_at_510' : 'stat_capped';
    return {
      nextEvs,
      appliedDelta,
      totalApplied: 0,
      warnings: Array.from(warnings),
      rejectedReason,
    };
  }

  return {
    nextEvs,
    appliedDelta,
    totalApplied,
    warnings: Array.from(warnings),
  };
}

/**
 * Modo Rápido: botones +1, +2, +3 o -1 en una estadística.
 * Los deltas positivos pueden aplicar el multiplicador activo si el usuario lo desea.
 * Los deltas negativos restan directamente (sin multiplicador), clampeados a 0.
 */
export function applyManualDelta(
  pokemon: TrainingPokemon,
  stat: StatKey,
  rawDelta: number,
  useCombatMultiplier: boolean
): EvApplyResult {
  const nextEvs = { ...pokemon.currentEvs };
  const appliedDelta = createEmptySpread();
  const warnings: EvWarningCode[] = [];

  if (rawDelta === 0) {
    return { nextEvs, appliedDelta, totalApplied: 0, warnings };
  }

  const current = nextEvs[stat];

  if (rawDelta < 0) {
    const remove = Math.min(Math.abs(rawDelta), current);
    nextEvs[stat] = current - remove;
    appliedDelta[stat] = -remove;
    return {
      nextEvs,
      appliedDelta,
      totalApplied: -remove,
      warnings,
    };
  }

  const multiplier = useCombatMultiplier
    ? getCombatMultiplier(pokemon.hasPokerus, pokemon.hasMachoBrace)
    : 1;
  const rawGain = rawDelta * multiplier;
  const statCap = getStatCap(pokemon.lockAt252);
  const roomInStat = Math.max(0, statCap - current);
  const remainingTotal = getRemainingTotalEvs(nextEvs);
  const actualGain = Math.min(rawGain, roomInStat, remainingTotal);

  if (actualGain < rawGain) {
    if (remainingTotal < rawGain && remainingTotal <= roomInStat) {
      warnings.push('capped_510');
    }
    if (roomInStat < rawGain) {
      warnings.push(pokemon.lockAt252 ? 'capped_252' : 'capped_255');
    }
  }

  if (actualGain <= 0) {
    return {
      nextEvs,
      appliedDelta,
      totalApplied: 0,
      warnings,
      rejectedReason: remainingTotal <= 0 ? 'total_at_510' : 'stat_capped',
    };
  }

  nextEvs[stat] = current + actualGain;
  appliedDelta[stat] = actualGain;

  if (pokemon.targetEvs[stat] === 0) {
    warnings.push('stray_ev');
  }

  return {
    nextEvs,
    appliedDelta,
    totalApplied: actualGain,
    warnings,
  };
}

/**
 * Edición directa de un valor actual de EV (ej. el usuario corrige un stat al inicio).
 */
export function setStatEvDirect(
  pokemon: TrainingPokemon,
  stat: StatKey,
  requestedValue: number
): EvApplyResult {
  const sanitized = Number.isFinite(requestedValue) ? Math.max(0, Math.floor(requestedValue)) : 0;
  const statCap = getStatCap(pokemon.lockAt252);
  const otherStatsTotal = getTotalEvs(pokemon.currentEvs) - pokemon.currentEvs[stat];
  const maxAllowed = Math.min(statCap, Math.max(0, MAX_TOTAL_EVS - otherStatsTotal));
  const clamped = Math.min(sanitized, maxAllowed);

  const nextEvs = { ...pokemon.currentEvs, [stat]: clamped };
  const appliedDelta = createEmptySpread();
  const diff = clamped - pokemon.currentEvs[stat];
  appliedDelta[stat] = diff;

  const warnings: EvWarningCode[] = [];
  if (sanitized > statCap) {
    warnings.push(pokemon.lockAt252 ? 'capped_252' : 'capped_255');
  }
  if (otherStatsTotal + Math.min(sanitized, statCap) > MAX_TOTAL_EVS) {
    warnings.push('capped_510');
  }

  return {
    nextEvs,
    appliedDelta,
    totalApplied: diff,
    warnings,
  };
}

/**
 * Ajusta el objetivo de una estadística asegurando que el spread objetivo total no supere 510
 * y cada estadística esté en 0..255.
 */
export function setTargetEv(
  targetEvs: EvSpread,
  stat: StatKey,
  requestedValue: number
): EvSpread {
  const sanitized = Number.isFinite(requestedValue) ? Math.max(0, Math.floor(requestedValue)) : 0;
  const otherTotal = getTotalEvs(targetEvs) - targetEvs[stat];
  const maxAllowed = Math.min(MAX_STAT_EVS_HARD, Math.max(0, MAX_TOTAL_EVS - otherTotal));
  return {
    ...targetEvs,
    [stat]: Math.min(sanitized, maxAllowed),
  };
}

export function getStatProgress(pokemon: TrainingPokemon, stat: StatKey): StatProgress {
  const current = pokemon.currentEvs[stat];
  const target = pokemon.targetEvs[stat];
  return {
    stat,
    current,
    target,
    remainingToTarget: Math.max(0, target - current),
    effectiveStatBonus: Math.floor(current / 4),
    wastedEvs: current % 4,
    isTargetMet: target > 0 && current >= target,
    isAtOptimalCap: current >= MAX_STAT_EVS_OPTIMAL,
    isAtHardCap: current >= MAX_STAT_EVS_HARD,
    isStray: target === 0 && current > 0,
  };
}

export function estimateKosNeeded(remainingEvs: number, baseYield: number, multiplier: 1 | 2 | 4): number {
  if (remainingEvs <= 0 || baseYield <= 0) return 0;
  return Math.ceil(remainingEvs / (baseYield * multiplier));
}

export function getNatureMultiplier(nature: Nature | undefined, stat: StatKey): 0.9 | 1 | 1.1 {
  if (!nature || nature.isNeutral || stat === 'hp') return 1;
  if (nature.increased === stat) return 1.1;
  if (nature.decreased === stat) return 0.9;
  return 1;
}

/**
 * Fórmula exacta de estadísticas de 3ª Generación.
 * Incluye regla especial de Shedinja (base HP === 1 => PS = 1) para compatibilidad con RSE.
 */
export function calculateGen3Stat(
  stat: StatKey,
  baseStat: number,
  ev: number,
  iv: number,
  level: number,
  nature?: Nature
): number {
  const safeBase = Math.max(1, Math.floor(baseStat));
  const safeEv = Math.max(0, Math.min(MAX_STAT_EVS_HARD, Math.floor(ev)));
  const safeIv = Math.max(0, Math.min(31, Math.floor(iv)));
  const safeLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const evBonus = Math.floor(safeEv / 4);

  if (stat === 'hp') {
    if (safeBase === 1) return 1;
    return Math.floor(((2 * safeBase + safeIv + evBonus) * safeLevel) / 100) + safeLevel + 10;
  }

  const raw = Math.floor(((2 * safeBase + safeIv + evBonus) * safeLevel) / 100) + 5;
  return Math.floor(raw * getNatureMultiplier(nature, stat));
}

export function calculateGen3StatsProjection(
  baseStats: EvSpread,
  currentEvs: EvSpread,
  targetEvs: EvSpread,
  nature: Nature | undefined,
  level: number,
  iv = 31
): StatProjection[] {
  return STAT_ORDER.map((stat) => {
    const base = baseStats[stat] ?? 0;
    const atZeroEv = calculateGen3Stat(stat, base, 0, iv, level, nature);
    const current = calculateGen3Stat(stat, base, currentEvs[stat] ?? 0, iv, level, nature);
    const target = calculateGen3Stat(stat, base, targetEvs[stat] ?? 0, iv, level, nature);

    return {
      stat,
      base,
      atZeroEv,
      current,
      target,
      evGainCurrent: current - atZeroEv,
      evGainTarget: target - atZeroEv,
      natureModifier: getNatureMultiplier(nature, stat),
    };
  });
}
