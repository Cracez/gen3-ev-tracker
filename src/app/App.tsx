import { useState } from 'react';
import {
  Archive,
  BarChart3,
  Biohazard,
  Dumbbell,
  Plus,
  RotateCcw,
  Swords,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { ToastBanner } from '@/components/ToastBanner';
import { SPECIES_BY_DEX } from '@/data/catalog';
import { getCombatMultiplier, getTotalEvs } from '@/domain/gen3/calculator';
import { MAX_TOTAL_EVS } from '@/domain/gen3/constants';
import type { TrainingPokemon } from '@/domain/gen3/types';
import { BoxPanel } from '@/features/box/BoxDrawer';
import { PokemonSidebarCard } from '@/features/ev-counter/PokemonSidebarCard';
import { StatCounterGrid } from '@/features/ev-counter/StatCounterGrid';
import { PokemonApiInspectorModal } from '@/features/pokeapi/PokemonApiInspectorModal';
import { PokemonFormModal } from '@/features/pokemon-form/PokemonFormModal';
import { EvYieldTable } from '@/features/route-finder/EvYieldTable';
import { useTrackerStore } from '@/store/useTrackerStore';

type MobileView = 'trainer' | 'box';
type MobileSection = 'profile' | 'pokedex' | 'stats';

export function App() {
  const pokemonList = useTrackerStore((s) => s.pokemonList);
  const activePokemonId = useTrackerStore((s) => s.activePokemonId);
  const undoStack = useTrackerStore((s) => s.undoStack);
  const undoLastAction = useTrackerStore((s) => s.undoLastAction);
  const togglePokerus = useTrackerStore((s) => s.togglePokerus);
  const toggleMachoBrace = useTrackerStore((s) => s.toggleMachoBrace);

  const [mobileView, setMobileView] = useState<MobileView>('trainer');
  const [activeMobileSection, setActiveMobileSection] = useState<MobileSection>('profile');

  const jumpToMobileSection = (section: MobileSection) => {
    setMobileView('trainer');
    setActiveMobileSection(section);
    requestAnimationFrame(() => {
      const targetId =
        section === 'profile'
          ? 'mobile-profile'
          : section === 'pokedex'
            ? 'mobile-pokedex'
            : 'mobile-stats';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  const [isBoxDrawerOpen, setIsBoxDrawerOpen] = useState(false);
  const [modalState, setModalState] = useState<
    | { open: false }
    | { open: true; mode: 'create' }
    | { open: true; mode: 'edit'; pokemon: TrainingPokemon }
  >({ open: false });
  const [inspectorState, setInspectorState] = useState<{
    open: boolean;
    dexNumber: number;
    isInspectingActive: boolean;
    initialTab: 'stats' | 'encounters';
  }>({ open: false, dexNumber: 4, isInspectingActive: true, initialTab: 'stats' });

  const activePokemon =
    pokemonList.find((p) => p.id === activePokemonId) ?? pokemonList[0];

  if (!activePokemon) return null;

  const activeSpecies = SPECIES_BY_DEX[activePokemon.dexNumber];
  const activeTotal = getTotalEvs(activePokemon.currentEvs);
  const multiplier = getCombatMultiplier(activePokemon.hasPokerus, activePokemon.hasMachoBrace);
  const undoCount = undoStack[activePokemon.id]?.length ?? 0;

  return (
    <div className="min-h-screen bg-[#111318] pb-20 text-[#F3F4F6] lg:pb-8">
      {/* Barra superior (Desktop título estilo Figma + controles rápidos) */}
      <header className="sticky top-0 z-30 border-b border-[#2F3542] bg-[#111318]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#323846] bg-[#1A1D24]">
              <PokemonSprite
                dexNumber={activePokemon.dexNumber}
                name={activeSpecies?.nameEs ?? ''}
                size={30}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-lg">
                  CONTADOR DE EVS · ROJO FUEGO / VERDE HOJA
                </h1>
                <span className="hidden rounded-md border border-[#323846] bg-[#1A1D24] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#79D9E9] sm:inline-block">
                  Switch · Gen 3
                </span>
              </div>
              {/* Sub-barra compacta visible en móvil */}
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF] lg:hidden">
                <span className="truncate font-semibold text-white">
                  {activePokemon.nickname?.trim() || activeSpecies?.nameEs}
                </span>
                <span>·</span>
                <span className="font-mono-tabular font-bold text-[#52F1AA]">
                  {activeTotal}/{MAX_TOTAL_EVS}
                </span>
                <span>·</span>
                <span className="font-mono-tabular font-bold text-[#F9DB51]">×{multiplier}</span>
              </div>
            </div>
          </div>

          {/* Controles globales */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-xl border border-[#2F3542] bg-[#1A1D24] px-2.5 py-1.5 text-[11px] font-semibold text-[#9CA3AF] xl:inline-flex">
              <WifiOff className="h-3.5 w-3.5 text-[#52F1AA]" />
              Offline-First
            </span>

            {/* Toggles rápidos en móvil para una mano */}
            <button
              type="button"
              onClick={togglePokerus}
              title="Alternar Pokérus (×2)"
              className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2 text-xs font-bold transition lg:hidden ${
                activePokemon.hasPokerus
                  ? 'border-[#E6ACF9]/60 bg-[#E6ACF9]/15 text-[#E6ACF9]'
                  : 'border-[#2F3542] bg-[#1A1D24] text-[#9CA3AF]'
              }`}
            >
              <Biohazard className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleMachoBrace}
              title="Alternar Vestidura (×2)"
              className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2 text-xs font-bold transition lg:hidden ${
                activePokemon.hasMachoBrace
                  ? 'border-[#F9DB51]/60 bg-[#F9DB51]/15 text-[#F9DB51]'
                  : 'border-[#2F3542] bg-[#1A1D24] text-[#9CA3AF]'
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={undoLastAction}
              disabled={undoCount === 0}
              title="Deshacer última acción"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#2F3542] bg-[#1A1D24] px-3 text-xs font-bold text-[#D1D5DB] transition hover:border-[#52F1AA] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Deshacer</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBoxDrawerOpen(true)}
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-[#2F3542] bg-[#1A1D24] px-3 text-xs font-bold text-[#D1D5DB] transition hover:border-[#79D9E9] hover:text-white lg:inline-flex"
            >
              <Archive className="h-3.5 w-3.5 text-[#79D9E9]" />
              <span>Caja ({pokemonList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setModalState({ open: true, mode: 'create' })}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#52F1AA] px-3 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nuevo Pokémon</span>
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor Principal estilo Figma Slide 16:9 - 15 */}
      <main className="mx-auto mt-4 max-w-[1440px] px-3 sm:px-6">
        <div className="rounded-3xl border border-[#2F3542] bg-[#1A1D24] p-3 shadow-2xl sm:p-5">
          {/* Desktop Layout (lg+): Sidebar izquierdo + Columna derecha (Tabla arriba + Grid 2x3 abajo) */}
          <div className="hidden gap-5 lg:grid lg:grid-cols-[290px_minmax(0,1fr)]">
            <PokemonSidebarCard
              pokemon={activePokemon}
              onEditPokemon={() =>
                setModalState({ open: true, mode: 'edit', pokemon: activePokemon })
              }
              onCreatePokemon={() => setModalState({ open: true, mode: 'create' })}
              onInspectActive={() =>
                setInspectorState({
                  open: true,
                  dexNumber: activePokemon.dexNumber,
                  isInspectingActive: true,
                  initialTab: 'stats',
                })
              }
            />

            <div className="flex min-w-0 flex-col gap-5">
              <EvYieldTable
                activePokemon={activePokemon}
                onInspectSpecies={(dexNumber, initialTab = 'encounters') =>
                  setInspectorState({
                    open: true,
                    dexNumber,
                    isInspectingActive: false,
                    initialTab,
                  })
                }
              />
              <StatCounterGrid pokemon={activePokemon} />
            </div>
          </div>

          {/* Mobile Layout (< lg): Landing vertical Perfil -> Pokédex/EVs -> Stats, y vista Mi Caja */}
          <div className="lg:hidden">
            {mobileView === 'trainer' ? (
              <div className="flex flex-col gap-4">
                <div id="mobile-profile" className="scroll-mt-20">
                  <PokemonSidebarCard
                    compactMobile
                    pokemon={activePokemon}
                    onEditPokemon={() =>
                      setModalState({ open: true, mode: 'edit', pokemon: activePokemon })
                    }
                    onCreatePokemon={() => setModalState({ open: true, mode: 'create' })}
                    onInspectActive={() =>
                      setInspectorState({
                        open: true,
                        dexNumber: activePokemon.dexNumber,
                        isInspectingActive: true,
                        initialTab: 'stats',
                      })
                    }
                  />
                </div>

                <div id="mobile-pokedex" className="scroll-mt-20">
                  <EvYieldTable
                    activePokemon={activePokemon}
                    onInspectSpecies={(dexNumber, initialTab = 'encounters') =>
                      setInspectorState({
                        open: true,
                        dexNumber,
                        isInspectingActive: false,
                        initialTab,
                      })
                    }
                  />
                </div>

                <div id="mobile-stats" className="scroll-mt-20">
                  <StatCounterGrid pokemon={activePokemon} />
                </div>
              </div>
            ) : (
              <BoxPanel
                onCreatePokemon={() => setModalState({ open: true, mode: 'create' })}
                onEditPokemon={(mon) =>
                  setModalState({ open: true, mode: 'edit', pokemon: mon })
                }
                onSelectPokemon={() => jumpToMobileSection('profile')}
              />
            )}
          </div>
        </div>
      </main>

      {/* Navegación Inferior Móvil (< lg) */}
      <nav
        aria-label="Navegación principal móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#2F3542] bg-[#111318]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-4">
          <button
            type="button"
            onClick={() => jumpToMobileSection('profile')}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
              mobileView === 'trainer' && activeMobileSection === 'profile'
                ? 'text-[#52F1AA]'
                : 'text-[#9CA3AF]'
            }`}
          >
            <UserRound className="h-5 w-5" />
            <span>Perfil</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToMobileSection('pokedex')}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
              mobileView === 'trainer' && activeMobileSection === 'pokedex'
                ? 'text-[#52F1AA]'
                : 'text-[#9CA3AF]'
            }`}
          >
            <Swords className="h-5 w-5" />
            <span>Pokédex</span>
          </button>

          <button
            type="button"
            onClick={() => jumpToMobileSection('stats')}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
              mobileView === 'trainer' && activeMobileSection === 'stats'
                ? 'text-[#52F1AA]'
                : 'text-[#9CA3AF]'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileView('box')}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${
              mobileView === 'box' ? 'text-[#52F1AA]' : 'text-[#9CA3AF]'
            }`}
          >
            <Archive className="h-5 w-5" />
            <span>Mi Caja ({pokemonList.length})</span>
          </button>
        </div>
      </nav>

      {/* Drawer Caja de Entrenamiento (Desktop) */}
      {isBoxDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-[#2F3542] bg-[#111318] p-5 shadow-2xl"
            role="dialog"
            aria-label="Caja de Entrenamiento"
          >
            <BoxPanel
              isDrawer
              onCloseDrawer={() => setIsBoxDrawerOpen(false)}
              onCreatePokemon={() => {
                setIsBoxDrawerOpen(false);
                setModalState({ open: true, mode: 'create' });
              }}
              onEditPokemon={(mon) => {
                setIsBoxDrawerOpen(false);
                setModalState({ open: true, mode: 'edit', pokemon: mon });
              }}
            />
          </div>
          <button
            type="button"
            aria-label="Cerrar fondo"
            onClick={() => setIsBoxDrawerOpen(false)}
            className="fixed top-4 left-4 hidden rounded-full bg-[#1A1D24] p-2 text-white/70 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Modal Crear / Editar Pokémon */}
      {modalState.open && (
        <PokemonFormModal
          mode={modalState.mode}
          initialPokemon={modalState.mode === 'edit' ? modalState.pokemon : undefined}
          onClose={() => setModalState({ open: false })}
        />
      )}

      {/* Modal Inspector en vivo PokéAPI (Stats Nv.50/100 + Zonas FRLG) */}
      {inspectorState.open && (
        <PokemonApiInspectorModal
          dexNumber={inspectorState.dexNumber}
          activePokemon={activePokemon}
          isInspectingActive={inspectorState.isInspectingActive}
          initialTab={inspectorState.initialTab}
          onClose={() => setInspectorState((prev) => ({ ...prev, open: false }))}
        />
      )}

      <ToastBanner />
    </div>
  );
}

export default App;
