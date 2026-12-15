import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Search, X } from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { NATURES, NATURES_BY_ID, SPECIES_BY_DEX, SPECIES_LIST } from '@/data/catalog';
import { getTotalEvs, setTargetEv } from '@/domain/gen3/calculator';
import {
  COMPETITIVE_PRESETS,
  MAX_TOTAL_EVS,
  STAT_META,
  STAT_ORDER,
  createEmptySpread,
} from '@/domain/gen3/constants';
import type {
  EvSpread,
  GameEdition,
  GameVersionGroup,
  StatKey,
  TrainingPokemon,
} from '@/domain/gen3/types';
import { useTrackerStore } from '@/store/useTrackerStore';

interface PokemonFormModalProps {
  mode: 'create' | 'edit';
  initialPokemon?: TrainingPokemon;
  onClose: () => void;
}

export function PokemonFormModal({ mode, initialPokemon, onClose }: PokemonFormModalProps) {
  const createPokemon = useTrackerStore((s) => s.createPokemon);
  const updatePokemon = useTrackerStore((s) => s.updatePokemon);

  const [dexNumber, setDexNumber] = useState<number>(initialPokemon?.dexNumber ?? 4);
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [nickname, setNickname] = useState(initialPokemon?.nickname ?? '');
  const [natureId, setNatureId] = useState(initialPokemon?.natureId ?? 'timid');
  const [natureQuery, setNatureQuery] = useState('');
  const [gameVersion, setGameVersion] = useState<GameVersionGroup>(
    initialPokemon?.gameVersion ?? 'FRLG'
  );
  const [edition, setEdition] = useState<GameEdition>(initialPokemon?.edition ?? 'FR');
  const [lockAt252, setLockAt252] = useState(initialPokemon?.lockAt252 ?? true);
  const [hasPokerus, setHasPokerus] = useState(initialPokemon?.hasPokerus ?? false);
  const [hasMachoBrace, setHasMachoBrace] = useState(initialPokemon?.hasMachoBrace ?? false);
  const [targetEvs, setTargetEvs] = useState<EvSpread>(
    initialPokemon ? { ...initialPokemon.targetEvs } : { hp: 4, atk: 0, def: 0, spa: 252, spd: 0, spe: 252 }
  );

  const selectedSpecies = SPECIES_BY_DEX[dexNumber];
  const selectedNature = NATURES_BY_ID[natureId];
  const targetTotal = getTotalEvs(targetEvs);

  const filteredSpecies = useMemo(() => {
    const q = speciesQuery.trim().toLowerCase();
    if (!q) return SPECIES_LIST;
    return SPECIES_LIST.filter(
      (s) =>
        s.nameEs.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        String(s.dexNumber).includes(q)
    );
  }, [speciesQuery]);

  const filteredNatures = useMemo(() => {
    const q = natureQuery.trim().toLowerCase();
    if (!q) return NATURES;
    return NATURES.filter(
      (n) => n.nameEs.toLowerCase().includes(q) || n.nameEn.toLowerCase().includes(q)
    );
  }, [natureQuery]);

  const handleTargetChange = (stat: StatKey, valStr: string) => {
    const parsed = Number.parseInt(valStr, 10);
    const nextVal = Number.isNaN(parsed) ? 0 : parsed;
    setTargetEvs((prev) => setTargetEv(prev, stat, nextVal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'create') {
      createPokemon({
        dexNumber,
        nickname,
        natureId,
        gameVersion,
        edition,
        hasPokerus,
        hasMachoBrace,
        lockAt252,
        targetEvs,
        currentEvs: createEmptySpread(),
      });
    } else if (initialPokemon) {
      updatePokemon(initialPokemon.id, {
        dexNumber,
        nickname,
        natureId,
        gameVersion,
        edition,
        lockAt252,
        targetEvs,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#2F3542] bg-[#1A1D24] shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2F3542] bg-[#232730] px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-white">
              {mode === 'create' ? 'Nuevo Pokémon en Entrenamiento' : 'Editar Pokémon y Meta'}
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Pokédex de Kanto (151) + Dunsparce · Mecánicas Gen 3
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="rounded-lg p-1.5 text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {/* Preview seleccionado + Mote + Juego */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[auto_1fr]">
            <div className="flex items-center gap-3 rounded-2xl border border-[#2F3542] bg-[#232730] p-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1A1D24]">
                <PokemonSprite
                  dexNumber={dexNumber}
                  name={selectedSpecies?.nameEs ?? ''}
                  size={54}
                />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">
                  {selectedSpecies?.nameEs}
                </p>
                <p className="font-mono-tabular text-xs text-[#9CA3AF]">
                  #{String(dexNumber).padStart(3, '0')}
                </p>
                {selectedNature && (
                  <p className="mt-0.5 text-xs font-semibold text-[#79D9E9]">
                    {selectedNature.nameEs} ({selectedNature.nameEn})
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#D1D5DB]">
                  Mote (opcional)
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ej. Charizard Timid"
                  className="h-10 w-full rounded-xl border border-[#323846] bg-[#232730] px-3 text-sm text-white placeholder-[#6B7280] outline-none focus:border-[#52F1AA]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#D1D5DB]">
                  Juego / Edición
                </span>
                <select
                  value={`${gameVersion}:${edition}`}
                  onChange={(e) => {
                    const [gv, ed] = e.target.value.split(':') as [GameVersionGroup, GameEdition];
                    setGameVersion(gv);
                    setEdition(ed);
                  }}
                  className="h-10 w-full rounded-xl border border-[#323846] bg-[#232730] px-3 text-sm text-white outline-none focus:border-[#52F1AA]"
                >
                  <option value="FRLG:FR">Rojo Fuego (Switch)</option>
                  <option value="FRLG:LG">Verde Hoja (Switch)</option>
                  <option value="RSE:E">Esmeralda (Modo Bayas -10)</option>
                </select>
              </label>
            </div>
          </div>

          {/* Selector de Especie */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D1D5DB]">
                1. Elegir Especie
              </span>
              <div className="relative w-52">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={speciesQuery}
                  onChange={(e) => setSpeciesQuery(e.target.value)}
                  placeholder="Buscar especie o #..."
                  className="h-8 w-full rounded-lg border border-[#323846] bg-[#232730] pr-2.5 pl-8 text-xs text-white placeholder-[#6B7280] outline-none focus:border-[#52F1AA]"
                />
              </div>
            </div>

            <div className="custom-scrollbar grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-[#2F3542] bg-[#111318] p-2 sm:grid-cols-3">
              {filteredSpecies.map((sp) => {
                const active = sp.dexNumber === dexNumber;
                return (
                  <button
                    key={sp.dexNumber}
                    type="button"
                    onClick={() => setDexNumber(sp.dexNumber)}
                    className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
                      active
                        ? 'border-[#52F1AA] bg-[#52F1AA]/15 text-white'
                        : 'border-transparent bg-[#1A1D24] text-[#D1D5DB] hover:border-[#3A4150]'
                    }`}
                  >
                    <PokemonSprite dexNumber={sp.dexNumber} name={sp.nameEs} size={28} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold">{sp.nameEs}</p>
                      <p className="font-mono-tabular text-[10px] text-[#9CA3AF]">
                        #{String(sp.dexNumber).padStart(3, '0')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector de Naturaleza */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D1D5DB]">
                2. Naturaleza (+10% / -10%)
              </span>
              <div className="relative w-52">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={natureQuery}
                  onChange={(e) => setNatureQuery(e.target.value)}
                  placeholder="Ej. Miedosa, Timid, Firme..."
                  className="h-8 w-full rounded-lg border border-[#323846] bg-[#232730] pr-2.5 pl-8 text-xs text-white placeholder-[#6B7280] outline-none focus:border-[#52F1AA]"
                />
              </div>
            </div>

            <div className="custom-scrollbar grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-[#2F3542] bg-[#111318] p-2 sm:grid-cols-3">
              {filteredNatures.map((nat) => {
                const active = nat.id === natureId;
                return (
                  <button
                    key={nat.id}
                    type="button"
                    onClick={() => setNatureId(nat.id)}
                    className={`flex flex-col rounded-lg border px-2.5 py-1.5 text-left transition ${
                      active
                        ? 'border-[#52F1AA] bg-[#52F1AA]/15 text-white'
                        : 'border-transparent bg-[#1A1D24] text-[#D1D5DB] hover:border-[#3A4150]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold">{nat.nameEs}</span>
                      <span className="text-[10px] text-[#9CA3AF]">{nat.nameEn}</span>
                    </div>
                    {nat.isNeutral ? (
                      <span className="text-[10px] text-[#6B7280]">Neutra</span>
                    ) : (
                      <div className="mt-0.5 flex items-center gap-2 text-[10px] font-semibold">
                        <span className="inline-flex items-center text-[#52F1AA]">
                          <ArrowUp className="h-2.5 w-2.5" />
                          {nat.increased ? STAT_META[nat.increased].shortEs : ''}
                        </span>
                        <span className="inline-flex items-center text-rose-300">
                          <ArrowDown className="h-2.5 w-2.5" />
                          {nat.decreased ? STAT_META[nat.decreased].shortEs : ''}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spread Objetivo */}
          <div className="rounded-2xl border border-[#2F3542] bg-[#232730] p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#D1D5DB]">
                3. Spread Objetivo
              </span>
              <span
                className={`font-mono-tabular rounded-md px-2 py-0.5 text-xs font-bold ${
                  targetTotal === MAX_TOTAL_EVS
                    ? 'bg-[#52F1AA]/15 text-[#52F1AA]'
                    : 'bg-[#1A1D24] text-[#D1D5DB]'
                }`}
              >
                Total objetivo: {targetTotal} / {MAX_TOTAL_EVS}
              </span>
            </div>

            {/* Presets competitivos */}
            <div className="mb-3 flex flex-wrap gap-1.5">
              {COMPETITIVE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setTargetEvs({ ...preset.spread })}
                  className="rounded-lg border border-[#323846] bg-[#1A1D24] px-2.5 py-1 text-[11px] font-semibold text-[#D1D5DB] transition hover:border-[#52F1AA] hover:text-white"
                >
                  {preset.nameEs}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {STAT_ORDER.map((stat) => {
                const meta = STAT_META[stat];
                return (
                  <label
                    key={stat}
                    className="flex items-center justify-between rounded-xl border border-[#323846] bg-[#1A1D24] px-2.5 py-2"
                  >
                    <span
                      className="text-xs font-bold"
                      style={{ color: meta.hex }}
                    >
                      {meta.labelEs}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={255}
                      value={targetEvs[stat]}
                      onChange={(e) => handleTargetChange(stat, e.target.value)}
                      className="font-mono-tabular w-16 rounded-md border border-[#2F3542] bg-[#111318] px-1.5 py-1 text-right text-sm font-bold text-white outline-none focus:border-[#52F1AA]"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* Opciones iniciales */}
          {mode === 'create' && (
            <div className="flex flex-wrap gap-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#323846] bg-[#232730] px-3 py-2 text-[#D1D5DB]">
                <input
                  type="checkbox"
                  checked={hasPokerus}
                  onChange={(e) => setHasPokerus(e.target.checked)}
                  className="accent-[#E6ACF9]"
                />
                Pokérus (×2)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#323846] bg-[#232730] px-3 py-2 text-[#D1D5DB]">
                <input
                  type="checkbox"
                  checked={hasMachoBrace}
                  onChange={(e) => setHasMachoBrace(e.target.checked)}
                  className="accent-[#F9DB51]"
                />
                Vestidura (×2)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#323846] bg-[#232730] px-3 py-2 text-[#D1D5DB]">
                <input
                  type="checkbox"
                  checked={lockAt252}
                  onChange={(e) => setLockAt252(e.target.checked)}
                  className="accent-[#52F1AA]"
                />
                Bloquear cada stat en 252 EVs
              </label>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#2F3542] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#323846] bg-[#232730] px-4 py-2.5 text-xs font-bold text-[#D1D5DB] transition hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#52F1AA] px-5 py-2.5 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110"
            >
              <Check className="h-4 w-4" />
              {mode === 'create' ? 'Añadir a la Caja' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
