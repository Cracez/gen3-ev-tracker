import { create } from 'zustand';
import { SPECIES_BY_DEX } from '@/data/catalog';
import {
  applyBerry as calcApplyBerry,
  applyCombatKo as calcApplyCombatKo,
  applyManualDelta as calcApplyManualDelta,
  applyVitamin as calcApplyVitamin,
  setStatEvDirect as calcSetStatEvDirect,
  setTargetEv as calcSetTargetEv,
} from '@/domain/gen3/calculator';
import { STAT_META, STAT_ORDER, createEmptySpread } from '@/domain/gen3/constants';
import type {
  EvActionSnapshot,
  EvApplyResult,
  EvSpread,
  GameEdition,
  GameVersionGroup,
  StatKey,
  TrainingPokemon,
} from '@/domain/gen3/types';
import { localRepository } from '@/services/storage/repository';

export type EditionFilter = 'ALL' | 'FR' | 'LG';

export interface FeedbackMessage {
  id: number;
  message: string;
  tone: 'success' | 'warning' | 'info';
}

export interface CreatePokemonInput {
  dexNumber: number;
  nickname?: string;
  natureId: string;
  gameVersion: GameVersionGroup;
  edition?: GameEdition;
  hasPokerus: boolean;
  hasMachoBrace: boolean;
  lockAt252: boolean;
  targetEvs: EvSpread;
  currentEvs?: EvSpread;
}

export interface UpdatePokemonInput {
  dexNumber: number;
  nickname?: string;
  natureId: string;
  gameVersion: GameVersionGroup;
  edition?: GameEdition;
  lockAt252: boolean;
  targetEvs: EvSpread;
}

const MAX_UNDO_HISTORY = 25;

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function createInitialSeedPokemon(): TrainingPokemon {
  const now = new Date().toISOString();
  return {
    id: generateUuid(),
    gameVersion: 'FRLG',
    edition: 'FR',
    dexNumber: 4, // Charmander
    nickname: '',
    natureId: 'timid', // Miedosa (+Vel, -Atq)
    hasPokerus: false,
    hasMachoBrace: false,
    lockAt252: true,
    currentEvs: createEmptySpread(),
    targetEvs: { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 },
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
}

function loadInitialState(): { pokemonList: TrainingPokemon[]; activePokemonId: string | null } {
  const stored = localRepository.loadState();
  if (stored && stored.pokemonList.length > 0) {
    const visible = stored.pokemonList.filter((p) => !p.deletedAt);
    if (visible.length > 0) {
      const validActive = visible.some((p) => p.id === stored.activePokemonId)
        ? stored.activePokemonId
        : visible[0].id;
      return { pokemonList: visible, activePokemonId: validActive };
    }
  }
  const seed = createInitialSeedPokemon();
  localRepository.saveState({
    version: 1,
    activePokemonId: seed.id,
    pokemonList: [seed],
  });
  return { pokemonList: [seed], activePokemonId: seed.id };
}

function formatAppliedDelta(delta: EvSpread): string {
  const parts: string[] = [];
  for (const stat of STAT_ORDER) {
    const val = delta[stat];
    if (val > 0) parts.push(`+${val} ${STAT_META[stat].shortEs}`);
    else if (val < 0) parts.push(`${val} ${STAT_META[stat].shortEs}`);
  }
  return parts.join(', ');
}

function buildFeedbackFromResult(
  prefix: string,
  result: EvApplyResult
): { message: string; tone: 'success' | 'warning' | 'info' } {
  if (result.rejectedReason === 'vitamin_limit_100') {
    return {
      message: `${prefix}: tope de 100 EVs por vitaminas en Gen 3.`,
      tone: 'warning',
    };
  }
  if (result.rejectedReason === 'total_at_510') {
    return {
      message: `${prefix}: ya alcanzaste el máximo global de 510 EVs.`,
      tone: 'warning',
    };
  }
  if (result.rejectedReason === 'stat_capped') {
    return {
      message: `${prefix}: la estadística alcanzó su límite configurado.`,
      tone: 'warning',
    };
  }
  if (result.rejectedReason === 'berry_at_zero') {
    return {
      message: `${prefix}: la estadística ya está en 0 EVs.`,
      tone: 'info',
    };
  }

  const deltaText = formatAppliedDelta(result.appliedDelta);
  const warnNotes: string[] = [];
  if (result.warnings.includes('capped_252')) warnNotes.push('tope 252');
  if (result.warnings.includes('capped_510')) warnNotes.push('total 510');
  if (result.warnings.includes('vitamin_limit_100')) warnNotes.push('tope 100 vitamina');
  if (result.warnings.includes('stray_ev')) warnNotes.push('stat fuera de meta');

  const suffix = warnNotes.length > 0 ? ` (${warnNotes.join(' · ')})` : '';
  return {
    message: `${prefix}: ${deltaText}${suffix}`,
    tone: result.warnings.length > 0 ? 'warning' : 'success',
  };
}

interface TrackerState {
  pokemonList: TrainingPokemon[];
  activePokemonId: string | null;
  undoStack: Record<string, EvActionSnapshot[]>;
  editionFilter: EditionFilter;
  lastFeedback: FeedbackMessage | null;

  setActivePokemon: (id: string) => void;
  setEditionFilter: (filter: EditionFilter) => void;
  clearFeedback: () => void;

  createPokemon: (input: CreatePokemonInput) => string;
  updatePokemon: (id: string, input: UpdatePokemonInput) => void;
  duplicatePokemon: (id: string) => string | null;
  deletePokemon: (id: string) => void;

  togglePokerus: () => void;
  toggleMachoBrace: () => void;
  toggleLockAt252: () => void;

  registerKo: (enemyDexNumber: number) => void;
  applyVitamin: (stat: StatKey) => void;
  applyBerry: (stat: StatKey) => void;
  applyManualDelta: (stat: StatKey, delta: number, useMultiplier: boolean) => void;
  setStatEvDirect: (stat: StatKey, value: number) => void;
  setTargetEv: (stat: StatKey, value: number) => void;
  resetActiveEvs: () => void;
  undoLastAction: () => void;

  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; error?: string };
}

const initial = loadInitialState();

function persist(pokemonList: TrainingPokemon[], activePokemonId: string | null) {
  localRepository.saveState({
    version: 1,
    activePokemonId,
    pokemonList,
  });
}

export const useTrackerStore = create<TrackerState>((set, get) => {
  const pushFeedback = (message: string, tone: 'success' | 'warning' | 'info') => {
    set({ lastFeedback: { id: Date.now() + Math.random(), message, tone } });
  };

  const updateActiveWithEvResult = (
    actionLabel: string,
    compute: (active: TrainingPokemon) => EvApplyResult
  ) => {
    const state = get();
    const active = state.pokemonList.find((p) => p.id === state.activePokemonId);
    if (!active) return;

    const result = compute(active);
    const feedback = buildFeedbackFromResult(actionLabel, result);

    if (result.totalApplied === 0 && result.rejectedReason) {
      pushFeedback(feedback.message, feedback.tone);
      return;
    }

    const prevHistory = state.undoStack[active.id] ?? [];
    const nextHistory: EvActionSnapshot[] = [
      ...prevHistory.slice(-(MAX_UNDO_HISTORY - 1)),
      {
        previousEvs: { ...active.currentEvs },
        label: actionLabel,
        timestamp: Date.now(),
      },
    ];

    const updatedPokemon: TrainingPokemon = {
      ...active,
      currentEvs: result.nextEvs,
      updatedAt: new Date().toISOString(),
    };

    const nextList = state.pokemonList.map((p) => (p.id === active.id ? updatedPokemon : p));
    persist(nextList, state.activePokemonId);

    set({
      pokemonList: nextList,
      undoStack: { ...state.undoStack, [active.id]: nextHistory },
      lastFeedback: { id: Date.now() + Math.random(), ...feedback },
    });
  };

  return {
    pokemonList: initial.pokemonList,
    activePokemonId: initial.activePokemonId,
    undoStack: {},
    editionFilter: 'ALL',
    lastFeedback: null,

    setActivePokemon: (id) => {
      const state = get();
      if (!state.pokemonList.some((p) => p.id === id)) return;
      persist(state.pokemonList, id);
      set({ activePokemonId: id });
    },

    setEditionFilter: (editionFilter) => set({ editionFilter }),

    clearFeedback: () => set({ lastFeedback: null }),

    createPokemon: (input) => {
      const state = get();
      const now = new Date().toISOString();
      const newMon: TrainingPokemon = {
        id: generateUuid(),
        gameVersion: input.gameVersion,
        edition: input.edition,
        dexNumber: input.dexNumber,
        nickname: input.nickname?.trim() ?? '',
        natureId: input.natureId,
        hasPokerus: input.hasPokerus,
        hasMachoBrace: input.hasMachoBrace,
        lockAt252: input.lockAt252,
        currentEvs: input.currentEvs ? { ...input.currentEvs } : createEmptySpread(),
        targetEvs: { ...input.targetEvs },
        sortOrder: state.pokemonList.length,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      const nextList = [...state.pokemonList, newMon];
      persist(nextList, newMon.id);
      const species = SPECIES_BY_DEX[newMon.dexNumber];
      set({
        pokemonList: nextList,
        activePokemonId: newMon.id,
        lastFeedback: {
          id: Date.now(),
          message: `${newMon.nickname || species?.nameEs || 'Pokémon'} añadido a la Caja.`,
          tone: 'success',
        },
      });
      return newMon.id;
    },

    updatePokemon: (id, input) => {
      const state = get();
      const nextList = state.pokemonList.map((p) =>
        p.id === id
          ? {
              ...p,
              dexNumber: input.dexNumber,
              nickname: input.nickname?.trim() ?? '',
              natureId: input.natureId,
              gameVersion: input.gameVersion,
              edition: input.edition,
              lockAt252: input.lockAt252,
              targetEvs: { ...input.targetEvs },
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      persist(nextList, state.activePokemonId);
      set({
        pokemonList: nextList,
        lastFeedback: { id: Date.now(), message: 'Datos del Pokémon actualizados.', tone: 'info' },
      });
    },

    duplicatePokemon: (id) => {
      const state = get();
      const source = state.pokemonList.find((p) => p.id === id);
      if (!source) return null;
      const now = new Date().toISOString();
      const copy: TrainingPokemon = {
        ...source,
        id: generateUuid(),
        nickname: source.nickname ? `${source.nickname} (Copia)` : '',
        currentEvs: createEmptySpread(),
        sortOrder: state.pokemonList.length,
        createdAt: now,
        updatedAt: now,
      };
      const nextList = [...state.pokemonList, copy];
      persist(nextList, copy.id);
      set({
        pokemonList: nextList,
        activePokemonId: copy.id,
        lastFeedback: { id: Date.now(), message: 'Build duplicado en la Caja.', tone: 'info' },
      });
      return copy.id;
    },

    deletePokemon: (id) => {
      const state = get();
      const remaining = state.pokemonList.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const seed = createInitialSeedPokemon();
        persist([seed], seed.id);
        set({
          pokemonList: [seed],
          activePokemonId: seed.id,
          lastFeedback: {
            id: Date.now(),
            message: 'Pokémon eliminado. Se creó uno nuevo por defecto.',
            tone: 'info',
          },
        });
        return;
      }
      const nextActive =
        state.activePokemonId === id ? remaining[0].id : state.activePokemonId;
      persist(remaining, nextActive);
      set({
        pokemonList: remaining,
        activePokemonId: nextActive,
        lastFeedback: { id: Date.now(), message: 'Pokémon eliminado de la Caja.', tone: 'info' },
      });
    },

    togglePokerus: () => {
      const state = get();
      const nextList = state.pokemonList.map((p) =>
        p.id === state.activePokemonId
          ? { ...p, hasPokerus: !p.hasPokerus, updatedAt: new Date().toISOString() }
          : p
      );
      persist(nextList, state.activePokemonId);
      set({ pokemonList: nextList });
    },

    toggleMachoBrace: () => {
      const state = get();
      const nextList = state.pokemonList.map((p) =>
        p.id === state.activePokemonId
          ? { ...p, hasMachoBrace: !p.hasMachoBrace, updatedAt: new Date().toISOString() }
          : p
      );
      persist(nextList, state.activePokemonId);
      set({ pokemonList: nextList });
    },

    toggleLockAt252: () => {
      const state = get();
      const active = state.pokemonList.find((p) => p.id === state.activePokemonId);
      if (!active) return;
      const nextLock = !active.lockAt252;
      const nextList = state.pokemonList.map((p) =>
        p.id === active.id
          ? { ...p, lockAt252: nextLock, updatedAt: new Date().toISOString() }
          : p
      );
      persist(nextList, state.activePokemonId);
      set({
        pokemonList: nextList,
        lastFeedback: {
          id: Date.now(),
          message: nextLock
            ? 'Bloqueo competitivo activo en 252 EVs.'
            : 'Tope desbloqueado hasta 255 EVs (límite técnico).',
          tone: 'info',
        },
      });
    },

    registerKo: (enemyDexNumber) => {
      const species = SPECIES_BY_DEX[enemyDexNumber];
      if (!species) return;
      updateActiveWithEvResult(`KO a ${species.nameEs}`, (active) =>
        calcApplyCombatKo(active, species.evYield)
      );
    },

    applyVitamin: (stat) => {
      updateActiveWithEvResult(STAT_META[stat].vitaminEs, (active) =>
        calcApplyVitamin(active, stat)
      );
    },

    applyBerry: (stat) => {
      updateActiveWithEvResult(STAT_META[stat].berryEs, (active) =>
        calcApplyBerry(active, stat)
      );
    },

    applyManualDelta: (stat, delta, useMultiplier) => {
      const label = delta > 0 ? `Ajuste +${delta} ${STAT_META[stat].shortEs}` : `Resta ${delta} ${STAT_META[stat].shortEs}`;
      updateActiveWithEvResult(label, (active) =>
        calcApplyManualDelta(active, stat, delta, useMultiplier)
      );
    },

    setStatEvDirect: (stat, value) => {
      updateActiveWithEvResult(`Edición ${STAT_META[stat].shortEs}`, (active) =>
        calcSetStatEvDirect(active, stat, value)
      );
    },

    setTargetEv: (stat, value) => {
      const state = get();
      const nextList = state.pokemonList.map((p) =>
        p.id === state.activePokemonId
          ? {
              ...p,
              targetEvs: calcSetTargetEv(p.targetEvs, stat, value),
              updatedAt: new Date().toISOString(),
            }
          : p
      );
      persist(nextList, state.activePokemonId);
      set({ pokemonList: nextList });
    },

    resetActiveEvs: () => {
      updateActiveWithEvResult('Reiniciar EVs', () => ({
        nextEvs: createEmptySpread(),
        appliedDelta: createEmptySpread(),
        totalApplied: 0,
        warnings: [],
      }));
    },

    undoLastAction: () => {
      const state = get();
      const active = state.pokemonList.find((p) => p.id === state.activePokemonId);
      if (!active) return;

      const history = state.undoStack[active.id] ?? [];
      if (history.length === 0) {
        pushFeedback('No hay acciones recientes para deshacer.', 'info');
        return;
      }

      const lastSnapshot = history[history.length - 1];
      const nextHistory = history.slice(0, -1);

      const updated: TrainingPokemon = {
        ...active,
        currentEvs: { ...lastSnapshot.previousEvs },
        updatedAt: new Date().toISOString(),
      };
      const nextList = state.pokemonList.map((p) => (p.id === active.id ? updated : p));
      persist(nextList, state.activePokemonId);

      set({
        pokemonList: nextList,
        undoStack: { ...state.undoStack, [active.id]: nextHistory },
        lastFeedback: {
          id: Date.now(),
          message: `Deshecho: ${lastSnapshot.label}`,
          tone: 'info',
        },
      });
    },

    exportBackupJson: () => {
      const state = get();
      return localRepository.exportJson({
        version: 1,
        activePokemonId: state.activePokemonId,
        pokemonList: state.pokemonList,
      });
    },

    importBackupJson: (raw) => {
      try {
        const imported = localRepository.importJson(raw);
        if (imported.pokemonList.length === 0) {
          return { ok: false, error: 'El respaldo no tiene Pokémon.' };
        }
        persist(imported.pokemonList, imported.activePokemonId);
        set({
          pokemonList: imported.pokemonList,
          activePokemonId: imported.activePokemonId,
          undoStack: {},
          lastFeedback: {
            id: Date.now(),
            message: `Respaldo importado (${imported.pokemonList.length} Pokémon).`,
            tone: 'success',
          },
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'JSON inválido.',
        };
      }
    },
  };
});
