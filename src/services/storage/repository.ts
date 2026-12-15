import type { TrainingPokemon } from '@/domain/gen3/types';

export interface TrackerStoragePayload {
  version: 1;
  activePokemonId: string | null;
  pokemonList: TrainingPokemon[];
}

/**
 * Contrato de persistencia agnóstico del backend.
 * Hoy opera 100% offline con LocalStorageRepository;
 * mañana se conecta SupabaseRepository usando el mismo shape y el UUID generado en cliente.
 */
export interface TrainingRepository {
  loadState(): TrackerStoragePayload | null;
  saveState(payload: TrackerStoragePayload): void;
  exportJson(payload: TrackerStoragePayload): string;
  importJson(raw: string): TrackerStoragePayload;
}

const STORAGE_KEY = 'gen3_ev_tracker_v1';

export class LocalStorageRepository implements TrainingRepository {
  loadState(): TrackerStoragePayload | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as TrackerStoragePayload;
      if (!parsed || !Array.isArray(parsed.pokemonList)) return null;
      return {
        version: 1,
        activePokemonId: parsed.activePokemonId ?? null,
        pokemonList: parsed.pokemonList,
      };
    } catch {
      return null;
    }
  }

  saveState(payload: TrackerStoragePayload): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Silencioso si el navegador bloquea storage en modo privado estricto
    }
  }

  exportJson(payload: TrackerStoragePayload): string {
    return JSON.stringify(
      {
        ...payload,
        exportedAt: new Date().toISOString(),
        app: 'gen3-ev-tracker',
      },
      null,
      2
    );
  }

  importJson(raw: string): TrackerStoragePayload {
    const parsed = JSON.parse(raw) as Partial<TrackerStoragePayload>;
    if (!parsed || !Array.isArray(parsed.pokemonList)) {
      throw new Error('El archivo JSON no contiene una Caja de Entrenamiento válida.');
    }
    return {
      version: 1,
      activePokemonId:
        typeof parsed.activePokemonId === 'string'
          ? parsed.activePokemonId
          : parsed.pokemonList[0]?.id ?? null,
      pokemonList: parsed.pokemonList,
    };
  }
}

export const localRepository = new LocalStorageRepository();

/*
 * TODO (Fase Cloud Sync con Supabase):
 * export class SupabaseTrainingRepository implements TrainingRepository {
 *   // 1. Al iniciar sesión: leer LocalStorageRepository -> hacer upsert a `training_pokemon` por `id` (UUID v4)
 *   // 2. Suscribirse o hacer pull ordenado por `updated_at` (Last-Write-Wins, respetando `deleted_at`)
 *   // 3. Mantener LocalStorageRepository como caché offline con cola de reintentos
 * }
 */
