import {
  Activity,
  ArrowDown,
  ArrowUp,
  Biohazard,
  Dumbbell,
  Edit3,
  Lock,
  Plus,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { NATURES_BY_ID, SPECIES_BY_DEX } from '@/data/catalog';
import { getCombatMultiplier, getRemainingTotalEvs, getTotalEvs } from '@/domain/gen3/calculator';
import { MAX_TOTAL_EVS, STAT_META } from '@/domain/gen3/constants';
import type { TrainingPokemon } from '@/domain/gen3/types';
import { useTrackerStore } from '@/store/useTrackerStore';

interface PokemonSidebarCardProps {
  pokemon: TrainingPokemon;
  onEditPokemon: () => void;
  onCreatePokemon: () => void;
  onInspectActive: () => void;
  compactMobile?: boolean;
}

export function PokemonSidebarCard({
  pokemon,
  onEditPokemon,
  onCreatePokemon,
  onInspectActive,
  compactMobile = false,
}: PokemonSidebarCardProps) {
  const pokemonList = useTrackerStore((s) => s.pokemonList);
  const setActivePokemon = useTrackerStore((s) => s.setActivePokemon);
  const togglePokerus = useTrackerStore((s) => s.togglePokerus);
  const toggleMachoBrace = useTrackerStore((s) => s.toggleMachoBrace);
  const toggleLockAt252 = useTrackerStore((s) => s.toggleLockAt252);

  const species = SPECIES_BY_DEX[pokemon.dexNumber];
  const nature = NATURES_BY_ID[pokemon.natureId];
  const totalEvs = getTotalEvs(pokemon.currentEvs);
  const remainingEvs = getRemainingTotalEvs(pokemon.currentEvs);
  const totalPct = Math.min(100, (totalEvs / MAX_TOTAL_EVS) * 100);
  const multiplier = getCombatMultiplier(pokemon.hasPokerus, pokemon.hasMachoBrace);
  const displayName = pokemon.nickname?.trim() ? pokemon.nickname : (species?.nameEs ?? 'Pokémon');

  return (
    <aside className="flex flex-col gap-3 rounded-2xl border border-[#2F3542] bg-[#232730] p-3.5 shadow-lg sm:p-4">
      {/* Perfil: horizontal compacto en mobile landing, vertical en desktop */}
      {compactMobile ? (
        <div className="flex items-center gap-3">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-[#3A4150] bg-gradient-to-b from-[#2A2F3A] to-[#1A1D24] shadow-inner">
            <PokemonSprite
              dexNumber={pokemon.dexNumber}
              name={species?.nameEs ?? 'Pokémon'}
              size={64}
            />
            <button
              type="button"
              onClick={onEditPokemon}
              title="Editar Pokémon y Spread Objetivo"
              aria-label="Editar Pokémon"
              className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border border-[#3A4150] bg-[#1A1D24] text-[#D1D5DB] shadow transition hover:border-[#52F1AA] hover:text-[#52F1AA]"
            >
              <Edit3 className="h-3 w-3" />
            </button>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-base font-extrabold tracking-tight text-white">
                {displayName}
              </p>
              <span className="font-mono-tabular shrink-0 text-[11px] font-semibold text-[#9CA3AF]">
                #{String(pokemon.dexNumber).padStart(3, '0')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-lg border border-[#323846] bg-[#1A1D24] px-2 py-1 text-xs font-bold text-white">
                {nature?.nameEs ?? pokemon.natureId}
                <span className="ml-1 text-[10px] font-normal text-[#9CA3AF]">
                  ({nature?.nameEn})
                </span>
              </span>

              {nature?.isNeutral ? (
                <span className="rounded-lg bg-[#1A1D24] px-2 py-1 text-[11px] font-medium text-[#9CA3AF]">
                  Neutra ±0%
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-0.5 rounded-lg border border-[#52F1AA]/30 bg-[#52F1AA]/10 px-2 py-1 text-[11px] font-bold text-[#52F1AA]">
                    <ArrowUp className="h-3 w-3" />
                    {nature?.increased ? STAT_META[nature.increased].shortEs : '-'}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[11px] font-bold text-rose-300">
                    <ArrowDown className="h-3 w-3" />
                    {nature?.decreased ? STAT_META[nature.decreased].shortEs : '-'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 pt-1">
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#3A4150] bg-gradient-to-b from-[#2A2F3A] to-[#1A1D24] shadow-inner">
            <PokemonSprite
              dexNumber={pokemon.dexNumber}
              name={species?.nameEs ?? 'Pokémon'}
              size={84}
            />
            <button
              type="button"
              onClick={onEditPokemon}
              title="Editar Pokémon y Spread Objetivo"
              aria-label="Editar Pokémon"
              className="absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border border-[#3A4150] bg-[#1A1D24] text-[#D1D5DB] shadow transition hover:border-[#52F1AA] hover:text-[#52F1AA]"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Nombre / Especie */}
          <div className="w-full space-y-1.5 text-center">
            <div className="rounded-xl border border-[#323846] bg-[#1A1D24] px-3 py-2">
              <p className="truncate text-base font-bold tracking-tight text-white">{displayName}</p>
              {pokemon.nickname?.trim() && species && (
                <p className="text-xs font-medium text-[#9CA3AF]">
                  {species.nameEs} · #{String(species.dexNumber).padStart(3, '0')}
                </p>
              )}
            </div>

            {/* Naturaleza + +10% / -10% */}
            <div className="rounded-xl border border-[#323846] bg-[#1A1D24] px-3 py-2">
              <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                <span>Naturaleza</span>
                <span className="font-mono-tabular text-[11px] uppercase text-[#6B7280]">
                  {nature?.nameEn}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-bold text-white">
                {nature?.nameEs ?? pokemon.natureId}
              </p>
              {nature?.isNeutral ? (
                <div className="mt-2 rounded-lg bg-[#232730] px-2.5 py-1 text-xs font-medium text-[#9CA3AF]">
                  Neutra (sin cambios ±10%)
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-semibold">
                  <div className="flex items-center justify-center gap-1 rounded-lg border border-[#52F1AA]/30 bg-[#52F1AA]/10 px-2 py-1 text-[#52F1AA]">
                    <ArrowUp className="h-3 w-3" />
                    <span>{nature?.increased ? STAT_META[nature.increased].shortEs : '-'}</span>
                  </div>
                  <div className="flex items-center justify-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-rose-300">
                    <ArrowDown className="h-3 w-3" />
                    <span>{nature?.decreased ? STAT_META[nature.decreased].shortEs : '-'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Progreso Total 510 */}
      <div className="rounded-xl border border-[#323846] bg-[#1A1D24] p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            EVs Totales
          </span>
          <span className="font-mono-tabular text-sm font-bold text-white">
            {totalEvs}{' '}
            <span className="text-xs font-normal text-[#9CA3AF]">/ {MAX_TOTAL_EVS}</span>
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#2A2F3A]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              totalEvs >= MAX_TOTAL_EVS
                ? 'bg-[#52F1AA]'
                : 'bg-gradient-to-r from-[#52F1AA] via-[#79D9E9] to-[#E6ACF9]'
            }`}
            style={{ width: `${totalPct}%` }}
          />
        </div>
        <p className="mt-1.5 text-right font-mono-tabular text-[11px] text-[#9CA3AF]">
          {remainingEvs === 0 ? 'Entrenamiento completo (510)' : `Restantes: ${remainingEvs} EVs`}
        </p>

        <button
          type="button"
          onClick={onInspectActive}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2F3542] bg-[#232730] px-2.5 py-2 text-xs font-bold text-[#79D9E9] transition hover:border-[#79D9E9]/60 hover:bg-[#79D9E9]/10"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Stats Nv.50/100 · PokéAPI</span>
        </button>
      </div>

      {/* Multiplicadores Gen 3: Pokérus & Vestidura */}
      <div className="rounded-xl border border-[#323846] bg-[#1A1D24] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Multiplicador Combate
          </span>
          <span
            className={`font-mono-tabular rounded-md px-2 py-0.5 text-xs font-bold ${
              multiplier === 4
                ? 'bg-[#E6ACF9]/20 text-[#E6ACF9]'
                : multiplier === 2
                  ? 'bg-[#F9DB51]/20 text-[#F9DB51]'
                  : 'bg-[#2A2F3A] text-[#9CA3AF]'
            }`}
          >
            ×{multiplier}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={togglePokerus}
            aria-pressed={pokemon.hasPokerus}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
              pokemon.hasPokerus
                ? 'border-[#E6ACF9]/60 bg-[#E6ACF9]/15 text-[#E6ACF9] shadow-sm'
                : 'border-[#2F3542] bg-[#232730] text-[#9CA3AF] hover:border-[#4B5563] hover:text-white'
            }`}
          >
            <Biohazard className="h-4 w-4" />
            <span>Pokérus ×2</span>
          </button>

          <button
            type="button"
            onClick={toggleMachoBrace}
            aria-pressed={pokemon.hasMachoBrace}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
              pokemon.hasMachoBrace
                ? 'border-[#F9DB51]/60 bg-[#F9DB51]/15 text-[#F9DB51] shadow-sm'
                : 'border-[#2F3542] bg-[#232730] text-[#9CA3AF] hover:border-[#4B5563] hover:text-white'
            }`}
          >
            <Dumbbell className="h-4 w-4" />
            <span>Vestidura ×2</span>
          </button>
        </div>

        {/* Toggle 252 vs 255 */}
        <button
          type="button"
          onClick={toggleLockAt252}
          className="mt-2.5 flex w-full items-center justify-between rounded-lg border border-[#2F3542] bg-[#232730] px-2.5 py-2 text-xs transition hover:border-[#4B5563]"
        >
          <span className="flex items-center gap-1.5 font-medium text-[#D1D5DB]">
            {pokemon.lockAt252 ? (
              <Lock className="h-3.5 w-3.5 text-[#52F1AA]" />
            ) : (
              <Unlock className="h-3.5 w-3.5 text-[#F9DB51]" />
            )}
            Tope por stat
          </span>
          <span
            className={`font-mono-tabular rounded px-1.5 py-0.5 text-[11px] font-bold ${
              pokemon.lockAt252
                ? 'bg-[#52F1AA]/15 text-[#52F1AA]'
                : 'bg-[#F9DB51]/15 text-[#F9DB51]'
            }`}
          >
            {pokemon.lockAt252 ? '252 (Óptimo)' : '255 (Técnico)'}
          </span>
        </button>
      </div>

      {/* Cambio rápido de Caja (las 4 líneas inferiores del panel izquierdo en Figma) */}
      {!compactMobile && (
        <div className="rounded-xl border border-[#323846] bg-[#1A1D24] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
              <Sparkles className="h-3.5 w-3.5 text-[#79D9E9]" />
              Caja ({pokemonList.length})
            </span>
            <button
              type="button"
              onClick={onCreatePokemon}
              className="inline-flex items-center gap-1 rounded-md bg-[#52F1AA]/15 px-2 py-1 text-[11px] font-bold text-[#52F1AA] transition hover:bg-[#52F1AA]/25"
            >
              <Plus className="h-3 w-3" />
              Nuevo
            </button>
          </div>

          <div className="custom-scrollbar flex max-h-36 flex-col gap-1.5 overflow-y-auto pr-0.5">
            {pokemonList.map((item) => {
              const sp = SPECIES_BY_DEX[item.dexNumber];
              const isActive = item.id === pokemon.id;
              const evSum = getTotalEvs(item.currentEvs);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePokemon(item.id)}
                  className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-left transition ${
                    isActive
                      ? 'border-[#52F1AA]/60 bg-[#52F1AA]/10 text-white'
                      : 'border-transparent bg-[#232730] text-[#D1D5DB] hover:border-[#3A4150]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <PokemonSprite
                      dexNumber={item.dexNumber}
                      name={sp?.nameEs ?? ''}
                      size={26}
                    />
                    <span className="truncate text-xs font-semibold">
                      {item.nickname?.trim() || sp?.nameEs || `#${item.dexNumber}`}
                    </span>
                  </div>
                  <span className="font-mono-tabular ml-2 shrink-0 text-[11px] text-[#9CA3AF]">
                    {evSum}/510
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
