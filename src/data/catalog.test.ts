import { describe, expect, it } from 'vitest';
import { FRLG_SPOTS, NATURES, NATURES_BY_ID, SPECIES_BY_DEX, SPECIES_LIST } from './catalog';

describe('Gen 3 Static Catalogs', () => {
  it('contains all 25 natures with accurate ES/EN mappings', () => {
    expect(NATURES).toHaveLength(25);
    expect(NATURES_BY_ID['timid']).toMatchObject({
      nameEs: 'Miedosa',
      nameEn: 'Timid',
      increased: 'spe',
      decreased: 'atk',
      isNeutral: false,
    });
    expect(NATURES_BY_ID['bashful']).toMatchObject({
      nameEs: 'Tímida',
      nameEn: 'Bashful',
      isNeutral: true,
    });
  });

  it('contains all 151 Kanto species plus Dunsparce (#206) with valid baseStats and verified EV yields', () => {
    expect(SPECIES_LIST).toHaveLength(152);
    for (let dex = 1; dex <= 151; dex += 1) {
      const sp = SPECIES_BY_DEX[dex];
      expect(sp).toBeDefined();
      expect(sp.baseStats.hp).toBeGreaterThan(0);
      expect(sp.baseStats.spe).toBeGreaterThan(0);
    }
    expect(SPECIES_BY_DEX[206]).toBeDefined();
    expect(SPECIES_BY_DEX[206].evYield.hp).toBe(1);
    expect(SPECIES_BY_DEX[206].baseStats.hp).toBe(100);

    // Verified Starmie (#121) correction from PokéAPI v2
    expect(SPECIES_BY_DEX[121].evYield.spe).toBe(2);
    expect(SPECIES_BY_DEX[121].evYield.spa).toBe(0);
  });

  it('has valid species references in FRLG training spots', () => {
    expect(FRLG_SPOTS.length).toBeGreaterThan(15);
    for (const spot of FRLG_SPOTS) {
      expect(SPECIES_BY_DEX[spot.dexNumber]).toBeDefined();
      expect(spot.gameVersion).toBe('FRLG');
      expect(spot.editions.length).toBeGreaterThan(0);
    }
  });
});
