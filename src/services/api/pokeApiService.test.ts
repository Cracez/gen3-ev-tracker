import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearPokeApiMemoryCache,
  fetchPokemonDetailFromApi,
  formatLocationAreaName,
} from './pokeApiService';

describe('pokeApiService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearPokeApiMemoryCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches live PokéAPI data, filters FRLG encounters, and caches subsequent calls', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/pokemon/121')) {
        return new Response(
          JSON.stringify({
            name: 'starmie',
            types: [
              { slot: 1, type: { name: 'water' } },
              { slot: 2, type: { name: 'psychic' } },
            ],
            stats: [
              { base_stat: 60, effort: 0, stat: { name: 'hp' } },
              { base_stat: 75, effort: 0, stat: { name: 'attack' } },
              { base_stat: 85, effort: 0, stat: { name: 'defense' } },
              { base_stat: 100, effort: 0, stat: { name: 'special-attack' } },
              { base_stat: 85, effort: 0, stat: { name: 'special-defense' } },
              { base_stat: 115, effort: 2, stat: { name: 'speed' } },
            ],
          }),
          { status: 200 }
        );
      }

      return new Response(
        JSON.stringify([
          {
            location_area: { name: 'cerulean-city-area' },
            version_details: [
              {
                version: { name: 'leafgreen' },
                max_chance: 40,
                encounter_details: [
                  { min_level: 15, max_level: 25, method: { name: 'super-rod' } },
                ],
              },
              {
                version: { name: 'emerald' },
                max_chance: 50,
                encounter_details: [
                  { min_level: 20, max_level: 30, method: { name: 'surf' } },
                ],
              },
            ],
          },
        ]),
        { status: 200 }
      );
    });

    const first = await fetchPokemonDetailFromApi(121, 'FRLG');
    expect(first.source).toBe('live-api');
    expect(first.data.evYield.spe).toBe(2);
    expect(first.data.baseStats.spa).toBe(100);
    expect(first.data.encounters).toHaveLength(1);
    expect(first.data.encounters[0]).toMatchObject({
      locationLabel: 'Cerulean City',
      editions: ['LG'],
      methods: ['Supercaña'],
      maxChance: 40,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Second call should read from memory/localStorage cache without invoking fetch
    const second = await fetchPokemonDetailFromApi(121, 'FRLG');
    expect(second.source).toBe('cache');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('falls back gracefully to offline-catalog when network fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    const res = await fetchPokemonDetailFromApi(6, 'FRLG');
    expect(res.source).toBe('offline-catalog');
    expect(res.data.nameEs).toBe('Charizard');
    expect(res.data.baseStats.spa).toBe(109);
    expect(res.data.evYield.spa).toBe(3);
    expect(res.error).toContain('Network offline');
  });

  it('formats PokéAPI location area slugs cleanly', () => {
    expect(formatLocationAreaName('digletts-cave-area')).toBe('Digletts Cave');
  });
});
