import { describe, expect, it } from 'vitest';
import {
  applyBerry,
  applyCombatKo,
  applyManualDelta,
  applyVitamin,
  calculateGen3Stat,
  calculateGen3StatsProjection,
  canApplyVitamin,
  estimateKosNeeded,
  getCombatMultiplier,
  getStatProgress,
  getTotalEvs,
  setStatEvDirect,
  setTargetEv,
} from './calculator';
import { createEmptySpread } from './constants';
import type { Nature, TrainingPokemon } from './types';

function makePokemon(overrides: Partial<TrainingPokemon> = {}): TrainingPokemon {
  return {
    id: 'test-1',
    gameVersion: 'FRLG',
    edition: 'FR',
    dexNumber: 4,
    natureId: 'timid',
    hasPokerus: false,
    hasMachoBrace: false,
    lockAt252: true,
    currentEvs: createEmptySpread(),
    targetEvs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
    sortOrder: 0,
    createdAt: '2026-12-15T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
    ...overrides,
  };
}

describe('Gen 3 EV Calculator', () => {
  it('computes combat multipliers accurately (x1, x2, x4)', () => {
    expect(getCombatMultiplier(false, false)).toBe(1);
    expect(getCombatMultiplier(true, false)).toBe(2);
    expect(getCombatMultiplier(false, true)).toBe(2);
    expect(getCombatMultiplier(true, true)).toBe(4);
  });

  it('applies combat KO with x4 (Pokérus + Macho Brace) and multi-stat yields', () => {
    const mon = makePokemon({ hasPokerus: true, hasMachoBrace: true });
    // Parasect yields +2 Atk, +1 Def -> with x4 becomes +8 Atk, +4 Def
    const res = applyCombatKo(mon, { hp: 0, atk: 2, def: 1, spa: 0, spd: 0, spe: 0 });
    expect(res.nextEvs.atk).toBe(8);
    expect(res.nextEvs.def).toBe(4);
    expect(res.totalApplied).toBe(12);
    // Both atk and def have target 0, so stray_ev warning should be emitted
    expect(res.warnings).toContain('stray_ev');
  });

  it('enforces 252 soft-lock by default and allows 255 when unlocked', () => {
    const locked = makePokemon({
      hasPokerus: true,
      hasMachoBrace: true,
      lockAt252: true,
      currentEvs: { hp: 0, atk: 0, def: 0, spa: 250, spd: 0, spe: 0 },
    });
    const resLocked = applyCombatKo(locked, { hp: 0, atk: 0, def: 0, spa: 1, spd: 0, spe: 0 });
    expect(resLocked.nextEvs.spa).toBe(252);
    expect(resLocked.appliedDelta.spa).toBe(2);
    expect(resLocked.warnings).toContain('capped_252');

    const unlocked = makePokemon({
      hasPokerus: true,
      hasMachoBrace: true,
      lockAt252: false,
      currentEvs: { hp: 0, atk: 0, def: 0, spa: 250, spd: 0, spe: 0 },
    });
    const resUnlocked = applyCombatKo(unlocked, { hp: 0, atk: 0, def: 0, spa: 1, spd: 0, spe: 0 });
    expect(resUnlocked.nextEvs.spa).toBe(254);
    expect(resUnlocked.appliedDelta.spa).toBe(4);
  });

  it('clamps combat KO strictly at 510 total EVs', () => {
    const mon = makePokemon({
      hasPokerus: true,
      hasMachoBrace: true,
      currentEvs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 251 },
    });
    const res = applyCombatKo(mon, { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 2 });
    expect(res.nextEvs.spe).toBe(252);
    expect(getTotalEvs(res.nextEvs)).toBe(508);

    const monAlmostFull = makePokemon({
      hasPokerus: true,
      hasMachoBrace: true,
      currentEvs: { hp: 6, atk: 0, def: 0, spa: 252, spd: 0, spe: 250 }, // total 508
    });
    const res510 = applyCombatKo(monAlmostFull, { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 2 });
    expect(res510.nextEvs.spe).toBe(252);
    expect(getTotalEvs(res510.nextEvs)).toBe(510);
    expect(res510.warnings).toContain('capped_510');
  });

  it('enforces Gen 3 vitamin rules: no multipliers, strict 100 cap, respects 510 total', () => {
    const mon = makePokemon({
      hasPokerus: true,
      hasMachoBrace: true,
      currentEvs: { hp: 0, atk: 0, def: 0, spa: 94, spd: 0, spe: 0 },
    });

    // Should add only +6 to reach 100, ignoring x4 multiplier
    const res = applyVitamin(mon, 'spa');
    expect(res.nextEvs.spa).toBe(100);
    expect(res.appliedDelta.spa).toBe(6);
    expect(res.warnings).toContain('vitamin_limit_100');

    // At 100, further vitamins must be rejected
    const at100 = makePokemon({ currentEvs: res.nextEvs });
    expect(canApplyVitamin(at100, 'spa')).toEqual({ allowed: false, reason: 'stat_at_100' });
    const rejected = applyVitamin(at100, 'spa');
    expect(rejected.totalApplied).toBe(0);
    expect(rejected.rejectedReason).toBe('vitamin_limit_100');

    // Near 510 total (506), vitamin on stat with 0 EVs adds +4 only
    const nearCap = makePokemon({
      currentEvs: { hp: 2, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }, // total 506
    });
    const resCap = applyVitamin(nearCap, 'hp');
    expect(resCap.nextEvs.hp).toBe(6);
    expect(resCap.appliedDelta.hp).toBe(4);
    expect(getTotalEvs(resCap.nextEvs)).toBe(510);
  });

  it('applies Emerald EV-reducing berries (-10 even above 100, clamped at 0)', () => {
    const mon = makePokemon({
      gameVersion: 'RSE',
      edition: 'E',
      currentEvs: { hp: 6, atk: 0, def: 0, spa: 252, spd: 0, spe: 0 },
    });

    const from252 = applyBerry(mon, 'spa');
    expect(from252.nextEvs.spa).toBe(242);

    const from6 = applyBerry(mon, 'hp');
    expect(from6.nextEvs.hp).toBe(0);
  });

  it('handles quick manual deltas (+1/+2/+3/-1) and direct edits safely', () => {
    const mon = makePokemon({ hasPokerus: true });
    const plus1Multiplied = applyManualDelta(mon, 'spe', 1, true);
    expect(plus1Multiplied.nextEvs.spe).toBe(2);

    const minus1 = applyManualDelta({ ...mon, currentEvs: plus1Multiplied.nextEvs }, 'spe', -1, true);
    expect(minus1.nextEvs.spe).toBe(1);

    const direct = setStatEvDirect(mon, 'spa', 300);
    expect(direct.nextEvs.spa).toBe(252);
    expect(direct.warnings).toContain('capped_252');
  });

  it('clamps target spreads to 510 and calculates progress metrics accurately', () => {
    const baseTarget = { hp: 0, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }; // 504
    const nextTarget = setTargetEv(baseTarget, 'hp', 10);
    expect(nextTarget.hp).toBe(6);
    expect(getTotalEvs(nextTarget)).toBe(510);

    const mon = makePokemon({
      currentEvs: { hp: 0, atk: 1, def: 0, spa: 226, spd: 0, spe: 252 },
      targetEvs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
    });
    const atkProg = getStatProgress(mon, 'atk');
    expect(atkProg.isStray).toBe(true);

    const spaProg = getStatProgress(mon, 'spa');
    expect(spaProg.remainingToTarget).toBe(26);
    expect(spaProg.effectiveStatBonus).toBe(56);
    expect(spaProg.wastedEvs).toBe(2);
    expect(estimateKosNeeded(spaProg.remainingToTarget, 1, 2)).toBe(13);
  });

  it('computes exact Gen 3 stats at Lv. 50 and Lv. 100 including nature and Shedinja HP', () => {
    const modest: Nature = {
      id: 'modest',
      nameEs: 'Modesta',
      nameEn: 'Modest',
      increased: 'spa',
      decreased: 'atk',
      isNeutral: false,
    };
    const timid: Nature = {
      id: 'timid',
      nameEs: 'Miedosa',
      nameEn: 'Timid',
      increased: 'spe',
      decreased: 'atk',
      isNeutral: false,
    };

    // Modest Charizard (base SpA 109) at Lv. 100 with 252 EVs & 31 IVs = 348
    expect(calculateGen3Stat('spa', 109, 252, 31, 100, modest)).toBe(348);

    // Snorlax (base HP 160) at Lv. 50 with 252 EVs & 31 IVs = 267
    expect(calculateGen3Stat('hp', 160, 252, 31, 50)).toBe(267);

    // Timid Jolteon (base Spe 130) at Lv. 50 with 252 EVs & 31 IVs = 200
    expect(calculateGen3Stat('spe', 130, 252, 31, 50, timid)).toBe(200);

    // Shedinja HP rule (base HP 1 => always 1)
    expect(calculateGen3Stat('hp', 1, 252, 31, 100)).toBe(1);

    const projection = calculateGen3StatsProjection(
      { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 },
      { hp: 4, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
      modest,
      100,
      31
    );
    const spaProj = projection.find((p) => p.stat === 'spa');
    expect(spaProj?.current).toBe(279);
    expect(spaProj?.target).toBe(348);
    expect(spaProj?.evGainTarget).toBe(69);
    expect(spaProj?.natureModifier).toBe(1.1);
  });
});
