import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Cloud,
  Database,
  MapPin,
  RefreshCw,
  Swords,
  WifiOff,
  X,
} from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { NATURES_BY_ID, SPECIES_BY_DEX } from '@/data/catalog';
import { calculateGen3StatsProjection } from '@/domain/gen3/calculator';
import { STAT_META, STAT_ORDER, createEmptySpread } from '@/domain/gen3/constants';
import type { TrainingPokemon } from '@/domain/gen3/types';
import {
  type PokeApiDataSource,
  type PokeApiFetchResult,
  fetchPokemonDetailFromApi,
} from '@/services/api/pokeApiService';
import { useTrackerStore } from '@/store/useTrackerStore';

interface PokemonApiInspectorModalProps {
  dexNumber: number;
  activePokemon: TrainingPokemon;
  isInspectingActive: boolean;
  initialTab?: 'stats' | 'encounters';
  onClose: () => void;
}

function SourceBadge({ source }: { source: PokeApiDataSource }) {
  if (source === 'live-api') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#52F1AA]/40 bg-[#52F1AA]/15 px-2 py-0.5 text-[11px] font-bold text-[#52F1AA]">
        <Cloud className="h-3 w-3" />
        En vivo · PokéAPI v2
      </span>
    );
  }
  if (source === 'cache') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#79D9E9]/40 bg-[#79D9E9]/15 px-2 py-0.5 text-[11px] font-bold text-[#79D9E9]">
        <Database className="h-3 w-3" />
        Caché PokéAPI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#F9DB51]/40 bg-[#F9DB51]/15 px-2 py-0.5 text-[11px] font-bold text-[#F9DB51]">
      <WifiOff className="h-3 w-3" />
      Catálogo Offline
    </span>
  );
}

export function PokemonApiInspectorModal({
  dexNumber,
  activePokemon,
  isInspectingActive,
  initialTab = 'stats',
  onClose,
}: PokemonApiInspectorModalProps) {
  const registerKo = useTrackerStore((s) => s.registerKo);

  const [tab, setTab] = useState<'stats' | 'encounters'>(initialTab);
  const [level, setLevel] = useState<50 | 100>(50);
  const [iv, setIv] = useState<31 | 15 | 0>(31);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<PokeApiFetchResult | null>(null);

  const loadData = async (forceRefresh = false, signal?: AbortSignal) => {
    setLoading(true);
    const res = await fetchPokemonDetailFromApi(dexNumber, activePokemon.gameVersion, {
      forceRefresh,
      signal,
    });
    if (!signal?.aborted) {
      setResult(res);
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadData(false, controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dexNumber, activePokemon.gameVersion]);

  const localSpecies = SPECIES_BY_DEX[dexNumber];
  const detail = result?.data;
  const nature = isInspectingActive ? NATURES_BY_ID[activePokemon.natureId] : undefined;

  const baseStats = detail?.baseStats ?? localSpecies?.baseStats ?? createEmptySpread();
  const evYield = detail?.evYield ?? localSpecies?.evYield ?? createEmptySpread();
  const currentEvs = isInspectingActive ? activePokemon.currentEvs : createEmptySpread();
  const targetEvs = isInspectingActive ? activePokemon.targetEvs : createEmptySpread();

  const projections = calculateGen3StatsProjection(
    baseStats,
    currentEvs,
    targetEvs,
    nature,
    level,
    iv
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-label="Ficha PokéAPI Gen 3"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#2F3542] bg-[#1A1D24] shadow-2xl sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2F3542] bg-[#232730] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#323846] bg-[#111318]">
              <PokemonSprite
                dexNumber={dexNumber}
                name={localSpecies?.nameEs ?? ''}
                size={48}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-white">
                  {isInspectingActive && activePokemon.nickname?.trim()
                    ? `${activePokemon.nickname} (${localSpecies?.nameEs})`
                    : (detail?.nameEs ?? localSpecies?.nameEs)}
                </h2>
                <span className="font-mono-tabular text-xs font-bold text-[#9CA3AF]">
                  #{String(dexNumber).padStart(3, '0')}
                </span>
                {result && <SourceBadge source={result.source} />}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {STAT_ORDER.filter((s) => evYield[s] > 0).map((s) => (
                  <span
                    key={s}
                    style={{ backgroundColor: STAT_META[s].hex, color: '#0B0F17' }}
                    className="font-mono-tabular rounded px-1.5 py-0.5 text-[11px] font-extrabold"
                  >
                    Da +{evYield[s]} {STAT_META[s].shortEs}
                  </span>
                ))}
                {isInspectingActive && nature && (
                  <span className="rounded bg-[#111318] px-2 py-0.5 text-[11px] font-semibold text-[#D1D5DB]">
                    Naturaleza: {nature.nameEs}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={loading}
              title="Actualizar datos desde PokéAPI"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#323846] bg-[#1A1D24] px-2.5 text-xs font-semibold text-[#D1D5DB] transition hover:border-[#79D9E9] hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refrescar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ficha"
              className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between border-b border-[#2F3542] bg-[#171A21] px-5 py-2.5">
          <div className="inline-flex rounded-xl border border-[#2F3542] bg-[#111318] p-1">
            <button
              type="button"
              onClick={() => setTab('stats')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'stats' ? 'bg-[#232730] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5 text-[#52F1AA]" />
              Stats Gen 3 (Nv.{level})
            </button>
            <button
              type="button"
              onClick={() => setTab('encounters')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'encounters' ? 'bg-[#232730] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-[#79D9E9]" />
              Zonas {activePokemon.gameVersion} ({detail?.encounters.length ?? 0})
            </button>
          </div>

          {tab === 'stats' && (
            <div className="flex items-center gap-1.5 text-xs">
              <div className="inline-flex rounded-lg border border-[#2F3542] bg-[#111318] p-0.5">
                {([50, 100] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setLevel(lv)}
                    className={`font-mono-tabular rounded px-2 py-1 text-[11px] font-bold ${
                      level === lv ? 'bg-[#2A2F3A] text-white' : 'text-[#9CA3AF]'
                    }`}
                  >
                    Nv.{lv}
                  </button>
                ))}
              </div>
              <select
                value={iv}
                onChange={(e) => setIv(Number(e.target.value) as 31 | 15 | 0)}
                aria-label="IVs asumidos"
                className="font-mono-tabular h-7 rounded-lg border border-[#2F3542] bg-[#111318] px-2 text-[11px] font-bold text-[#D1D5DB] outline-none"
              >
                <option value={31}>31 IVs</option>
                <option value={15}>15 IVs</option>
                <option value={0}>0 IVs</option>
              </select>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          {result?.error && (
            <div className="rounded-xl border border-[#F9DB51]/40 bg-[#F9DB51]/10 px-3 py-2 text-xs text-[#FEF3C7]">
              Aviso de red: {result.error}
            </div>
          )}

          {loading && !result ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 animate-pulse rounded-xl border border-[#2F3542] bg-[#232730]"
                />
              ))}
            </div>
          ) : tab === 'stats' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-[115px_56px_1fr_74px_74px] items-center gap-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                <span>Stat</span>
                <span className="text-center">Base</span>
                <span>Barra Base</span>
                <span className="text-right">{isInspectingActive ? 'Actual' : `Nv.${level}`}</span>
                <span className="text-right">{isInspectingActive ? 'Meta' : 'Max 252'}</span>
              </div>

              {projections.map((row) => {
                const meta = STAT_META[row.stat];
                const basePct = Math.min(100, (row.base / 180) * 100);
                const max252ForSpecies = calculateGen3StatsProjection(
                  baseStats,
                  currentEvs,
                  { ...createEmptySpread(), [row.stat]: 252 },
                  nature,
                  level,
                  iv
                ).find((r) => r.stat === row.stat)?.target ?? row.target;

                return (
                  <div
                    key={row.stat}
                    className="grid grid-cols-[115px_56px_1fr_74px_74px] items-center gap-2 rounded-xl border border-[#2F3542] bg-[#232730] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span className="text-xs font-bold text-white">{meta.labelEs}</span>
                      {row.natureModifier === 1.1 && (
                        <ArrowUp className="h-3 w-3 text-[#52F1AA]" />
                      )}
                      {row.natureModifier === 0.9 && (
                        <ArrowDown className="h-3 w-3 text-rose-400" />
                      )}
                    </div>

                    <span className="font-mono-tabular text-center text-sm font-bold text-[#D1D5DB]">
                      {row.base}
                    </span>

                    <div className="h-2 overflow-hidden rounded-full bg-[#111318]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${basePct}%`, backgroundColor: meta.hex }}
                      />
                    </div>

                    <div className="text-right">
                      <span className="font-mono-tabular text-sm font-extrabold text-white">
                        {row.current}
                      </span>
                      {isInspectingActive && row.evGainCurrent > 0 && (
                        <span className="font-mono-tabular block text-[10px] text-[#52F1AA]">
                          +{row.evGainCurrent}
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      <span className="font-mono-tabular text-sm font-extrabold text-[#79D9E9]">
                        {isInspectingActive ? row.target : max252ForSpecies}
                      </span>
                      {isInspectingActive && row.evGainTarget > 0 && (
                        <span className="font-mono-tabular block text-[10px] text-[#9CA3AF]">
                          +{row.evGainTarget}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              <p className="pt-1 text-[11px] text-[#9CA3AF]">
                Cálculo exacto de 3ª Generación con {iv} IVs{nature ? ` y naturaleza ${nature.nameEs}` : ' y naturaleza neutra'}.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {detail && detail.encounters.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#323846] bg-[#232730]/70 p-6 text-center">
                  <p className="text-sm font-bold text-white">
                    Sin encuentros salvajes en {activePokemon.gameVersion}
                  </p>
                  <p className="mt-1 text-xs text-[#9CA3AF]">
                    Esta especie solo se obtiene por evolución, regalo, evento o intercambio en esta
                    edición.
                  </p>
                </div>
              ) : (
                detail?.encounters.map((enc) => (
                  <div
                    key={enc.locationArea}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#2F3542] bg-[#232730] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{enc.locationLabel}</p>
                      <p className="mt-0.5 text-xs text-[#9CA3AF]">
                        {enc.methods.join(' · ')} · Nv.{enc.minLevel}–{enc.maxLevel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular rounded-lg bg-[#1A1D24] px-2 py-1 text-xs font-bold text-[#52F1AA]">
                        {enc.maxChance}%
                      </span>
                      <div className="flex gap-1">
                        {enc.editions.map((ed) => (
                          <span
                            key={ed}
                            className="font-mono-tabular rounded bg-[#111318] px-1.5 py-0.5 text-[10px] font-bold text-[#D1D5DB]"
                          >
                            {ed === 'LG' ? 'VH' : ed}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#2F3542] bg-[#232730] px-5 py-3">
          <span className="text-[11px] text-[#9CA3AF]">
            Fuente: PokéAPI v2 + caché offline 7 días
          </span>
          <div className="flex items-center gap-2">
            {!isInspectingActive && (
              <button
                type="button"
                onClick={() => {
                  registerKo(dexNumber);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#52F1AA] px-3.5 py-2 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110"
              >
                <Swords className="h-3.5 w-3.5" />
                Registrar KO
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#323846] bg-[#1A1D24] px-4 py-2 text-xs font-bold text-[#D1D5DB] hover:text-white"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
