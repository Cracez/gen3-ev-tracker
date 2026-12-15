import { useMemo, useState } from 'react';
import {
  Anchor,
  Compass,
  Footprints,
  Info,
  Mountain,
  Search,
  Sparkles,
  Swords,
  Waves,
  X,
} from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { SPECIES_BY_DEX, SPECIES_LIST, getSpotsByGameVersion } from '@/data/catalog';
import { getCombatMultiplier } from '@/domain/gen3/calculator';
import { STAT_META, STAT_ORDER } from '@/domain/gen3/constants';
import type { EncounterMethod, StatKey, TrainingPokemon } from '@/domain/gen3/types';
import { useTrackerStore } from '@/store/useTrackerStore';

interface EvYieldTableProps {
  activePokemon: TrainingPokemon;
  onInspectSpecies: (dexNumber: number, initialTab?: 'stats' | 'encounters') => void;
}

type TableViewMode = 'pokedex' | 'routes';

const METHOD_BADGE: Record<EncounterMethod, { label: string; Icon: typeof Footprints }> = {
  walk: { label: 'Hierba', Icon: Footprints },
  cave: { label: 'Cueva', Icon: Mountain },
  surf: { label: 'Surf', Icon: Waves },
  old_rod: { label: 'Caña Vieja', Icon: Anchor },
  good_rod: { label: 'Caña Buena', Icon: Anchor },
  super_rod: { label: 'Supercaña', Icon: Anchor },
  vs_seeker: { label: 'Buscapelea', Icon: Swords },
};

export function EvYieldTable({ activePokemon, onInspectSpecies }: EvYieldTableProps) {
  const [viewMode, setViewMode] = useState<TableViewMode>('pokedex');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStat, setSelectedStat] = useState<StatKey | null>(null);

  const registerKo = useTrackerStore((s) => s.registerKo);
  const editionFilter = useTrackerStore((s) => s.editionFilter);
  const setEditionFilter = useTrackerStore((s) => s.setEditionFilter);

  const multiplier = getCombatMultiplier(activePokemon.hasPokerus, activePokemon.hasMachoBrace);

  const toggleStatFilter = (stat: StatKey) => {
    setSelectedStat((prev) => (prev === stat ? null : stat));
  };

  const filteredSpecies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SPECIES_LIST.filter((sp) => {
      if (selectedStat && sp.evYield[selectedStat] <= 0) return false;
      if (!q) return true;
      return (
        sp.nameEs.toLowerCase().includes(q) ||
        sp.nameEn.toLowerCase().includes(q) ||
        String(sp.dexNumber).includes(q)
      );
    });

    if (!selectedStat) return list;

    return [...list].sort((a, b) => {
      const diff = b.evYield[selectedStat] - a.evYield[selectedStat];
      if (diff !== 0) return diff;
      // Priorizar Pokémon que dan solo ese stat (evitar manchar otros EVs)
      const totalYieldA = STAT_ORDER.reduce((acc, s) => acc + a.evYield[s], 0);
      const totalYieldB = STAT_ORDER.reduce((acc, s) => acc + b.evYield[s], 0);
      if (totalYieldA !== totalYieldB) return totalYieldA - totalYieldB;
      return a.dexNumber - b.dexNumber;
    });
  }, [searchQuery, selectedStat]);

  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const spots = getSpotsByGameVersion(activePokemon.gameVersion);

    return spots
      .filter((spot) => {
        if (selectedStat && spot.primaryStat !== selectedStat) return false;
        if (editionFilter !== 'ALL' && !spot.editions.includes(editionFilter)) return false;
        if (!q) return true;
        const sp = SPECIES_BY_DEX[spot.dexNumber];
        return (
          spot.locationEs.toLowerCase().includes(q) ||
          spot.notesEs.toLowerCase().includes(q) ||
          (sp?.nameEs.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (a.isRecommended !== b.isRecommended) return a.isRecommended ? -1 : 1;
        if (a.isPureSpot !== b.isPureSpot) return a.isPureSpot ? -1 : 1;
        return b.encounterRatePct - a.encounterRatePct;
      });
  }, [activePokemon.gameVersion, editionFilter, searchQuery, selectedStat]);

  return (
    <section className="flex flex-col rounded-2xl border border-[#2F3542] bg-[#232730] p-3 sm:p-4 shadow-lg">
      {/* Barra superior de modo + filtro de edición + badge multiplicador */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[#2F3542] bg-[#1A1D24] p-1">
          <button
            type="button"
            onClick={() => setViewMode('pokedex')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'pokedex'
                ? 'bg-[#2A2F3A] text-white shadow-sm'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Swords className="h-3.5 w-3.5 text-[#52F1AA]" />
            Pokédex ({filteredSpecies.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('routes')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'routes'
                ? 'bg-[#2A2F3A] text-white shadow-sm'
                : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-[#79D9E9]" />
            Mejores Rutas FRLG ({filteredSpots.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'routes' && (
            <div className="inline-flex rounded-lg border border-[#2F3542] bg-[#1A1D24] p-0.5 text-[11px] font-semibold">
              {(['ALL', 'FR', 'LG'] as const).map((ed) => (
                <button
                  key={ed}
                  type="button"
                  onClick={() => setEditionFilter(ed)}
                  className={`rounded-md px-2 py-1 transition ${
                    editionFilter === ed
                      ? 'bg-[#2A2F3A] text-white'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {ed === 'ALL' ? 'FR + VH' : ed === 'FR' ? 'Rojo Fuego' : 'Verde Hoja'}
                </button>
              ))}
            </div>
          )}

          <span className="font-mono-tabular rounded-lg border border-[#2F3542] bg-[#1A1D24] px-2.5 py-1 text-xs font-semibold text-[#D1D5DB]">
            KO aplica <span className="text-[#52F1AA]">×{multiplier}</span>
          </span>
        </div>
      </div>

      {/* Vista Móvil sin scroll horizontal (< md) */}
      <div className="space-y-3 md:hidden">
        {/* Buscador full-width */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={viewMode === 'pokedex' ? 'Buscar Pokémon o #...' : 'Buscar ruta o Pokémon...'}
            className="h-10 w-full rounded-xl border border-[#323846] bg-[#1A1D24] pr-9 pl-9 text-sm font-medium text-white placeholder-[#6B7280] outline-none transition focus:border-[#52F1AA]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 rounded p-1 text-[#9CA3AF] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filtros de stat en cuadrícula 3x2 */}
        <div className="grid grid-cols-3 gap-1.5">
          {STAT_ORDER.map((stat) => {
            const meta = STAT_META[stat];
            const isSelected = selectedStat === stat;
            return (
              <button
                key={stat}
                type="button"
                onClick={() => toggleStatFilter(stat)}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                  isSelected
                    ? 'border-white/75 bg-[#2E3440] text-white shadow'
                    : 'border-[#323846] bg-[#1A1D24] text-[#D1D5DB]'
                }`}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: meta.hex }} />
                <span>{meta.tableHeaderEs}</span>
              </button>
            );
          })}
        </div>

        {/* Lista vertical compacta sin desbordamiento horizontal */}
        <div className="custom-scrollbar flex max-h-[380px] flex-col gap-2 overflow-y-auto pr-0.5">
          {viewMode === 'pokedex' ? (
            filteredSpecies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#323846] bg-[#1A1D24]/60 py-8 text-center text-sm text-[#9CA3AF]">
                No hay Pokémon que coincidan con tu búsqueda.
              </div>
            ) : (
              filteredSpecies.map((sp) => {
                const yieldStats = STAT_ORDER.filter((s) => sp.evYield[s] > 0);
                return (
                  <div
                    key={sp.dexNumber}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#2F3542] bg-[#1A1D24] p-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#232730]">
                        <PokemonSprite dexNumber={sp.dexNumber} name={sp.nameEs} size={38} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-white">{sp.nameEs}</p>
                          <span className="font-mono-tabular shrink-0 text-[10px] text-[#9CA3AF]">
                            #{String(sp.dexNumber).padStart(3, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => onInspectSpecies(sp.dexNumber, 'encounters')}
                            aria-label={`Inspeccionar ${sp.nameEs} en PokéAPI`}
                            className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#232730] hover:text-[#79D9E9]"
                          >
                            <Info className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-1 flex flex-wrap gap-1">
                          {yieldStats.map((stat) => {
                            const meta = STAT_META[stat];
                            const baseVal = sp.evYield[stat];
                            const effectiveVal = baseVal * multiplier;
                            return (
                              <span
                                key={stat}
                                style={{ backgroundColor: meta.hex, color: '#0B0F17' }}
                                className="font-mono-tabular rounded-md px-2 py-0.5 text-[11px] font-extrabold"
                              >
                                +{baseVal} {meta.shortEs}
                                {multiplier > 1 ? ` → +${effectiveVal}` : ''}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => registerKo(sp.dexNumber)}
                      className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#52F1AA] px-3.5 text-xs font-extrabold text-[#0B0F17] transition active:scale-95"
                    >
                      + KO
                    </button>
                  </div>
                );
              })
            )
          ) : filteredSpots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#323846] bg-[#1A1D24]/60 py-8 text-center text-sm text-[#9CA3AF]">
              No hay rutas registradas para este filtro.
            </div>
          ) : (
            filteredSpots.map((spot) => {
              const sp = SPECIES_BY_DEX[spot.dexNumber];
              if (!sp) return null;
              const methodInfo = METHOD_BADGE[spot.method];
              const MethodIcon = methodInfo.Icon;
              const statMeta = STAT_META[spot.primaryStat];
              const baseYield = sp.evYield[spot.primaryStat];

              return (
                <div
                  key={spot.id}
                  className="flex flex-col gap-2 rounded-xl border border-[#2F3542] bg-[#1A1D24] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#232730]">
                        <PokemonSprite dexNumber={sp.dexNumber} name={sp.nameEs} size={38} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white">{sp.nameEs}</span>
                          <span
                            style={{ backgroundColor: statMeta.hex, color: '#0B0F17' }}
                            className="font-mono-tabular rounded px-1.5 py-0.5 text-[11px] font-extrabold"
                          >
                            +{baseYield * multiplier} {statMeta.shortEs}
                          </span>
                          {spot.isPureSpot && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#52F1AA]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#52F1AA]">
                              <Sparkles className="h-2.5 w-2.5" />
                              100% Puro
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-[#D1D5DB]">
                          {spot.locationEs}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => registerKo(sp.dexNumber)}
                      className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#52F1AA] px-3 text-xs font-extrabold text-[#0B0F17] active:scale-95"
                    >
                      + KO
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#9CA3AF]">
                    <span className="inline-flex items-center gap-1">
                      <MethodIcon className="h-3 w-3" />
                      {methodInfo.label} · {spot.encounterRatePct}% · Nv.{spot.levelRange[0]}–
                      {spot.levelRange[1]}
                    </span>
                    <span className="font-mono-tabular rounded bg-[#232730] px-1.5 py-0.5 text-[10px] font-semibold text-[#D1D5DB]">
                      {spot.editions.join('/')}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF]">{spot.notesEs}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Buscador + Encabezados clicables por stat (réplica exacta de la tabla del Figma en tablet/desktop) */}
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[660px]">
          <div className="grid grid-cols-[minmax(195px,1.5fr)_repeat(6,minmax(62px,1fr))_88px] items-center gap-2 pb-2">
            {/* Buscador Pokémon */}
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={viewMode === 'pokedex' ? 'Pokémon o #...' : 'Ruta o Pokémon...'}
                className="h-9 w-full rounded-lg border border-[#323846] bg-[#1A1D24] pr-7 pl-8 text-xs font-medium text-white placeholder-[#6B7280] outline-none transition focus:border-[#52F1AA]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 rounded p-0.5 text-[#9CA3AF] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* 6 Columnas de Stat clicables para filtrar/ordenar */}
            {STAT_ORDER.map((stat) => {
              const meta = STAT_META[stat];
              const isSelected = selectedStat === stat;
              return (
                <button
                  key={stat}
                  type="button"
                  onClick={() => toggleStatFilter(stat)}
                  title={`Filtrar por ${meta.labelEs}`}
                  className={`flex h-9 items-center justify-center gap-1 rounded-lg border text-xs font-bold transition ${
                    isSelected
                      ? 'border-white/70 bg-[#2E3440] text-white shadow'
                      : 'border-[#323846] bg-[#1A1D24] text-[#D1D5DB] hover:border-[#4B5563] hover:text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: meta.hex }}
                  />
                  <span>{meta.tableHeaderEs}</span>
                </button>
              );
            })}

            <div className="flex h-9 items-center justify-center rounded-lg border border-[#323846] bg-[#1A1D24] text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
              Acción
            </div>
          </div>

          {/* Cuerpo scrollable */}
          <div className="custom-scrollbar flex max-h-[296px] flex-col gap-2 overflow-y-auto pr-1">
            {viewMode === 'pokedex' ? (
              filteredSpecies.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#323846] bg-[#1A1D24]/60 py-8 text-center text-sm text-[#9CA3AF]">
                  No hay Pokémon que coincidan con tu búsqueda.
                </div>
              ) : (
                filteredSpecies.map((sp) => {
                  const totalBase = STAT_ORDER.reduce((acc, s) => acc + sp.evYield[s], 0);
                  return (
                    <div
                      key={sp.dexNumber}
                      className="grid grid-cols-[minmax(195px,1.5fr)_repeat(6,minmax(62px,1fr))_88px] items-center gap-2 rounded-xl border border-[#2F3542] bg-[#1A1D24] p-1.5 transition hover:border-[#4B5563]"
                    >
                      {/* Celda Pokémon */}
                      <div className="flex min-w-0 items-center justify-between gap-1.5 rounded-lg bg-[#232730] px-2 py-1.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <PokemonSprite dexNumber={sp.dexNumber} name={sp.nameEs} size={36} />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-white sm:text-sm">
                              {sp.nameEs}
                            </p>
                            <p className="font-mono-tabular text-[10px] text-[#9CA3AF]">
                              #{String(sp.dexNumber).padStart(3, '0')} · +{totalBase * multiplier} EVs
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectSpecies(sp.dexNumber, 'encounters')}
                          title={`Ver zonas y stats en PokéAPI de ${sp.nameEs}`}
                          aria-label={`Inspeccionar ${sp.nameEs} en PokéAPI`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#9CA3AF] transition hover:bg-[#1A1D24] hover:text-[#79D9E9]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* 6 Celdas de Color Figma */}
                      {STAT_ORDER.map((stat) => {
                        const baseVal = sp.evYield[stat];
                        const meta = STAT_META[stat];
                        const effectiveVal = baseVal * multiplier;
                        return (
                          <div
                            key={stat}
                            style={{
                              backgroundColor: baseVal > 0 ? meta.hex : `${meta.hex}24`,
                              color: baseVal > 0 ? '#0B0F17' : '#9CA3AF',
                            }}
                            className={`font-mono-tabular flex h-12 flex-col items-center justify-center rounded-lg text-center transition ${
                              baseVal > 0 ? 'font-extrabold shadow-sm' : 'font-medium opacity-75'
                            }`}
                          >
                            <span className="text-base leading-none">{baseVal}</span>
                            {baseVal > 0 && multiplier > 1 && (
                              <span className="mt-0.5 text-[10px] font-bold opacity-80">
                                (+{effectiveVal})
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {/* Botón Registrar KO */}
                      <button
                        type="button"
                        onClick={() => registerKo(sp.dexNumber)}
                        className="flex h-12 items-center justify-center gap-1 rounded-lg bg-[#52F1AA] px-2 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110 active:scale-95"
                      >
                        <span>+ KO</span>
                      </button>
                    </div>
                  );
                })
              )
            ) : filteredSpots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#323846] bg-[#1A1D24]/60 py-8 text-center text-sm text-[#9CA3AF]">
                No hay rutas registradas para este filtro.
              </div>
            ) : (
              filteredSpots.map((spot) => {
                const sp = SPECIES_BY_DEX[spot.dexNumber];
                if (!sp) return null;
                const methodInfo = METHOD_BADGE[spot.method];
                const MethodIcon = methodInfo.Icon;
                const statMeta = STAT_META[spot.primaryStat];
                const baseYield = sp.evYield[spot.primaryStat];

                return (
                  <div
                    key={spot.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#2F3542] bg-[#1A1D24] p-2.5 transition hover:border-[#4B5563]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#232730]">
                        <PokemonSprite dexNumber={sp.dexNumber} name={sp.nameEs} size={40} />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-white">{sp.nameEs}</span>
                          <span
                            style={{ backgroundColor: statMeta.hex, color: '#0B0F17' }}
                            className="font-mono-tabular rounded px-1.5 py-0.5 text-[11px] font-extrabold"
                          >
                            +{baseYield * multiplier} {statMeta.shortEs}
                          </span>
                          {spot.isPureSpot && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#52F1AA]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#52F1AA]">
                              <Sparkles className="h-2.5 w-2.5" />
                              100% Puro
                            </span>
                          )}
                          <span className="font-mono-tabular rounded bg-[#232730] px-1.5 py-0.5 text-[10px] font-semibold text-[#D1D5DB]">
                            {spot.editions.join('/')}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#D1D5DB]">
                          <span className="font-semibold text-white">{spot.locationEs}</span>
                          <span className="inline-flex items-center gap-1 text-[#9CA3AF]">
                            <MethodIcon className="h-3 w-3" />
                            {methodInfo.label} · {spot.encounterRatePct}% · Nv.{spot.levelRange[0]}–
                            {spot.levelRange[1]}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{spot.notesEs}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => registerKo(sp.dexNumber)}
                      className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#52F1AA] px-3.5 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110 active:scale-95"
                    >
                      Registrar KO
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
