import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Leaf,
  Menu,
  Pill,
  Zap,
} from 'lucide-react';
import { estimateKosNeeded, getCombatMultiplier, getStatProgress, getTotalEvs } from '@/domain/gen3/calculator';
import {
  CARD_GRID_ORDER,
  MAX_TOTAL_EVS,
  MAX_VITAMIN_EVS,
  STAT_META,
  supportsEvBerries,
} from '@/domain/gen3/constants';
import type { StatKey, TrainingPokemon } from '@/domain/gen3/types';
import { useTrackerStore } from '@/store/useTrackerStore';

interface StatCounterGridProps {
  pokemon: TrainingPokemon;
}

export function StatCounterGrid({ pokemon }: StatCounterGridProps) {
  const [applyMultiplierToQuick, setApplyMultiplierToQuick] = useState(true);
  const [openMenuStat, setOpenMenuStat] = useState<StatKey | null>(null);
  const [editingCurrentStat, setEditingCurrentStat] = useState<StatKey | null>(null);
  const [editingTargetStat, setEditingTargetStat] = useState<StatKey | null>(null);
  const [draftValue, setDraftValue] = useState('');

  const applyManualDelta = useTrackerStore((s) => s.applyManualDelta);
  const applyVitamin = useTrackerStore((s) => s.applyVitamin);
  const applyBerry = useTrackerStore((s) => s.applyBerry);
  const setStatEvDirect = useTrackerStore((s) => s.setStatEvDirect);
  const setTargetEv = useTrackerStore((s) => s.setTargetEv);

  const multiplier = getCombatMultiplier(pokemon.hasPokerus, pokemon.hasMachoBrace);
  const totalEvs = getTotalEvs(pokemon.currentEvs);
  const canUseBerries = supportsEvBerries(pokemon.gameVersion, pokemon.edition);

  const startEditingCurrent = (stat: StatKey) => {
    setEditingTargetStat(null);
    setEditingCurrentStat(stat);
    setDraftValue(String(pokemon.currentEvs[stat]));
  };

  const commitEditingCurrent = (stat: StatKey) => {
    const parsed = Number.parseInt(draftValue, 10);
    if (!Number.isNaN(parsed)) {
      setStatEvDirect(stat, parsed);
    }
    setEditingCurrentStat(null);
  };

  const startEditingTarget = (stat: StatKey) => {
    setEditingCurrentStat(null);
    setEditingTargetStat(stat);
    setDraftValue(String(pokemon.targetEvs[stat]));
  };

  const commitEditingTarget = (stat: StatKey) => {
    const parsed = Number.parseInt(draftValue, 10);
    if (!Number.isNaN(parsed)) {
      setTargetEv(stat, parsed);
    }
    setEditingTargetStat(null);
  };

  return (
    <section className="flex flex-col gap-3">
      {/* Cabecera Modo Rápido */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#F9DB51]" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D1D5DB]">
            Contadores por Estadística (Modo Rápido + Vitaminas)
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setApplyMultiplierToQuick((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
            applyMultiplierToQuick
              ? 'border-[#52F1AA]/40 bg-[#52F1AA]/10 text-[#52F1AA]'
              : 'border-[#2F3542] bg-[#1A1D24] text-[#9CA3AF]'
          }`}
        >
          <span>Botones +1/+2/+3:</span>
          <span className="font-mono-tabular font-bold">
            {applyMultiplierToQuick ? `con ×${multiplier}` : 'directo (×1)'}
          </span>
        </button>
      </div>

      {/* Grid 2x3 fiel al Figma Slide 16:9 - 15 */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {CARD_GRID_ORDER.map((stat) => {
          const meta = STAT_META[stat];
          const progress = getStatProgress(pokemon, stat);
          const barDenom = progress.target > 0 ? progress.target : pokemon.lockAt252 ? 252 : 255;
          const barPct = Math.min(100, (progress.current / Math.max(1, barDenom)) * 100);
          const vitaminDisabled =
            progress.current >= MAX_VITAMIN_EVS || totalEvs >= MAX_TOTAL_EVS;
          const isMenuOpen = openMenuStat === stat;
          const kosFor1Ev = estimateKosNeeded(progress.remainingToTarget, 1, multiplier);

          return (
            <div
              key={stat}
              className={`relative flex flex-col justify-between rounded-2xl border p-3.5 shadow-md transition ${
                progress.isStray
                  ? 'border-[#F9DB51]/50 bg-[#232730]'
                  : progress.isTargetMet
                    ? 'border-[#52F1AA]/45 bg-[#232730]'
                    : 'border-[#2F3542] bg-[#232730]'
              }`}
            >
              {/* Fila principal Figma: [ 000 ] / [ 252 ] [ Stat Label ] + icono ≡ */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {/* Valor actual (editable con un toque) */}
                  {editingCurrentStat === stat ? (
                    <input
                      type="number"
                      min={0}
                      max={255}
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onBlur={() => commitEditingCurrent(stat)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEditingCurrent(stat);
                        if (e.key === 'Escape') setEditingCurrentStat(null);
                      }}
                      className="font-mono-tabular h-10 w-16 rounded-lg border border-[#52F1AA] bg-[#111318] text-center text-base font-bold text-white outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditingCurrent(stat)}
                      title="Toca para editar EVs actuales manualmente"
                      className="font-mono-tabular flex h-10 w-16 items-center justify-center rounded-lg border border-[#323846] bg-[#1A1D24] text-base font-extrabold text-white transition hover:border-[#6B7280]"
                    >
                      {String(progress.current).padStart(3, '0')}
                    </button>
                  )}

                  <span className="text-sm font-bold text-[#6B7280]">/</span>

                  {/* Valor objetivo (editable con un toque) */}
                  {editingTargetStat === stat ? (
                    <input
                      type="number"
                      min={0}
                      max={255}
                      autoFocus
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      onBlur={() => commitEditingTarget(stat)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEditingTarget(stat);
                        if (e.key === 'Escape') setEditingTargetStat(null);
                      }}
                      className="font-mono-tabular h-10 w-16 rounded-lg border border-[#79D9E9] bg-[#111318] text-center text-base font-bold text-white outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditingTarget(stat)}
                      title="Toca para editar meta objetivo"
                      className="font-mono-tabular flex h-10 w-16 items-center justify-center rounded-lg border border-[#323846] bg-[#1A1D24] text-base font-bold text-[#9CA3AF] transition hover:border-[#6B7280] hover:text-white"
                    >
                      {String(progress.target).padStart(3, '0')}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: meta.hex, color: '#0B0F17' }}
                    className="rounded-lg px-2.5 py-2 text-xs font-extrabold tracking-tight shadow-sm"
                  >
                    {meta.labelEs}
                  </span>

                  <button
                    type="button"
                    onClick={() => setOpenMenuStat(isMenuOpen ? null : stat)}
                    aria-label={`Opciones de ${meta.labelEs}`}
                    className="flex h-8 w-7 items-center justify-center rounded-lg border border-transparent text-[#9CA3AF] transition hover:border-[#3A4150] hover:bg-[#1A1D24] hover:text-white"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Popover contextual ≡ */}
              {isMenuOpen && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3A4150] bg-[#171A21] p-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      startEditingCurrent(stat);
                      setOpenMenuStat(null);
                    }}
                    className="rounded-md bg-[#232730] px-2 py-1 font-medium text-[#D1D5DB] hover:text-white"
                  >
                    Editar actual
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      startEditingTarget(stat);
                      setOpenMenuStat(null);
                    }}
                    className="rounded-md bg-[#232730] px-2 py-1 font-medium text-[#D1D5DB] hover:text-white"
                  >
                    Editar meta
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatEvDirect(stat, 0);
                      setOpenMenuStat(null);
                    }}
                    className="rounded-md bg-rose-500/15 px-2 py-1 font-semibold text-rose-300 hover:bg-rose-500/25"
                  >
                    Poner a 0
                  </button>
                </div>
              )}

              {/* Barra de progreso coloreada + estado */}
              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#171A21]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${barPct}%`,
                      backgroundColor: progress.isStray ? '#F9DB51' : meta.hex,
                    }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5">
                    {progress.isTargetMet && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#52F1AA]/15 px-1.5 py-0.5 font-bold text-[#52F1AA]">
                        <Check className="h-3 w-3" /> Meta
                      </span>
                    )}
                    {progress.isAtOptimalCap && (
                      <span className="font-mono-tabular rounded bg-white/10 px-1.5 py-0.5 font-bold text-white">
                        {progress.current} MAX
                      </span>
                    )}
                    {progress.isStray && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#F9DB51]/15 px-1.5 py-0.5 font-bold text-[#F9DB51]">
                        <AlertTriangle className="h-3 w-3" /> EV extra
                      </span>
                    )}
                    {!progress.isTargetMet && progress.remainingToTarget > 0 && (
                      <span className="font-mono-tabular text-[#9CA3AF]">
                        Faltan <strong className="text-white">{progress.remainingToTarget}</strong>{' '}
                        ({kosFor1Ev} KO +1)
                      </span>
                    )}
                    {progress.target === 0 && progress.current === 0 && (
                      <span className="text-[#6B7280]">Sin meta asignada</span>
                    )}
                  </div>

                  <span className="font-mono-tabular text-[#9CA3AF]" title="Puntos reales a Nv. 100">
                    +{progress.effectiveStatBonus} stat
                  </span>
                </div>
              </div>

              {/* Botonera rápida de una mano: -1, +1, +2, +3 y Vitamina (+10) */}
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyManualDelta(stat, -1, false)}
                  disabled={progress.current <= 0}
                  className="font-mono-tabular flex h-9 items-center justify-center rounded-lg border border-[#323846] bg-[#1A1D24] text-xs font-bold text-[#D1D5DB] transition hover:border-rose-400/50 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  -1
                </button>

                {([1, 2, 3] as const).map((step) => {
                  const shownGain = applyMultiplierToQuick ? step * multiplier : step;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => applyManualDelta(stat, step, applyMultiplierToQuick)}
                      className="font-mono-tabular flex h-9 items-center justify-center rounded-lg border border-[#323846] bg-[#1A1D24] text-xs font-bold text-white transition hover:border-[#52F1AA]/60 hover:bg-[#2A2F3A] active:scale-95"
                      title={
                        applyMultiplierToQuick && multiplier > 1
                          ? `Suma +${shownGain} EVs (+${step} ×${multiplier})`
                          : `Suma +${step} EV`
                      }
                    >
                      +{shownGain}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => applyVitamin(stat)}
                  disabled={vitaminDisabled}
                  title={
                    progress.current >= MAX_VITAMIN_EVS
                      ? `${meta.vitaminEs} bloqueada: Gen 3 permite máximo 100 EVs vía vitaminas`
                      : `${meta.vitaminEs} (+10 EVs hasta 100)`
                  }
                  className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#323846] bg-[#1A1D24] px-1 text-[11px] font-bold text-[#79D9E9] transition hover:border-[#79D9E9]/60 hover:bg-[#79D9E9]/10 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Pill className="h-3.5 w-3.5 shrink-0" />
                  <span>10</span>
                </button>
              </div>

              {/* Espacio reservado/activo para Bayas Reductoras (Esmeralda) */}
              {canUseBerries && (
                <button
                  type="button"
                  onClick={() => applyBerry(stat)}
                  disabled={progress.current <= 0}
                  className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 py-1.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-40"
                >
                  <Leaf className="h-3 w-3" />
                  {meta.berryEs} (-10 EVs)
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
