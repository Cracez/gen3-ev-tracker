import { useRef, useState } from 'react';
import {
  Cloud,
  Copy,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PokemonSprite } from '@/components/PokemonSprite';
import { NATURES_BY_ID, SPECIES_BY_DEX } from '@/data/catalog';
import { getTotalEvs } from '@/domain/gen3/calculator';
import { MAX_TOTAL_EVS, STAT_META, STAT_ORDER } from '@/domain/gen3/constants';
import type { TrainingPokemon } from '@/domain/gen3/types';
import { useTrackerStore } from '@/store/useTrackerStore';

interface BoxPanelProps {
  onCreatePokemon: () => void;
  onEditPokemon: (pokemon: TrainingPokemon) => void;
  onSelectPokemon?: () => void;
  onCloseDrawer?: () => void;
  isDrawer?: boolean;
}

export function BoxPanel({
  onCreatePokemon,
  onEditPokemon,
  onSelectPokemon,
  onCloseDrawer,
  isDrawer = false,
}: BoxPanelProps) {
  const pokemonList = useTrackerStore((s) => s.pokemonList);
  const activePokemonId = useTrackerStore((s) => s.activePokemonId);
  const setActivePokemon = useTrackerStore((s) => s.setActivePokemon);
  const duplicatePokemon = useTrackerStore((s) => s.duplicatePokemon);
  const deletePokemon = useTrackerStore((s) => s.deletePokemon);
  const resetActiveEvs = useTrackerStore((s) => s.resetActiveEvs);
  const exportBackupJson = useTrackerStore((s) => s.exportBackupJson);
  const importBackupJson = useTrackerStore((s) => s.importBackupJson);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gen3-ev-tracker-caja-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text);
    if (!res.ok) {
      setImportError(res.error ?? 'Error al importar respaldo.');
    }
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-white">Caja de Entrenamiento</h2>
          <p className="text-xs text-[#9CA3AF]">
            {pokemonList.length} Pokémon guardados en este dispositivo
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCreatePokemon}
            className="inline-flex items-center gap-1 rounded-xl bg-[#52F1AA] px-3 py-2 text-xs font-extrabold text-[#0B0F17] transition hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" />
            Nuevo
          </button>
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Cerrar caja"
              className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Lista de Pokémon */}
      <div className="custom-scrollbar flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
        {pokemonList.map((mon) => {
          const sp = SPECIES_BY_DEX[mon.dexNumber];
          const nat = NATURES_BY_ID[mon.natureId];
          const isActive = mon.id === activePokemonId;
          const totalEvs = getTotalEvs(mon.currentEvs);

          return (
            <div
              key={mon.id}
              className={`rounded-2xl border p-3 transition ${
                isActive
                  ? 'border-[#52F1AA]/65 bg-[#232730] shadow-md'
                  : 'border-[#2F3542] bg-[#1A1D24] hover:border-[#4B5563]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActivePokemon(mon.id);
                    onSelectPokemon?.();
                    onCloseDrawer?.();
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#323846] bg-[#111318]">
                    <PokemonSprite dexNumber={mon.dexNumber} name={sp?.nameEs ?? ''} size={40} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-white">
                        {mon.nickname?.trim() || sp?.nameEs}
                      </p>
                      {isActive && (
                        <span className="rounded bg-[#52F1AA]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#52F1AA]">
                          Activo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9CA3AF]">
                      {sp?.nameEs} · {nat?.nameEs} ({nat?.nameEn})
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {STAT_ORDER.filter((s) => mon.targetEvs[s] > 0 || mon.currentEvs[s] > 0).map(
                        (stat) => (
                          <span
                            key={stat}
                            className="font-mono-tabular rounded bg-[#111318] px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{ color: STAT_META[stat].hex }}
                          >
                            {STAT_META[stat].shortEs} {mon.currentEvs[stat]}/{mon.targetEvs[stat]}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </button>

                <span className="font-mono-tabular shrink-0 text-xs font-bold text-white">
                  {totalEvs}/{MAX_TOTAL_EVS}
                </span>
              </div>

              {/* Acciones */}
              <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-[#2F3542]/70 pt-2">
                <button
                  type="button"
                  onClick={() => onEditPokemon(mon)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-2 py-1 text-[11px] font-semibold text-[#D1D5DB] hover:text-white"
                >
                  <Edit3 className="h-3 w-3" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => duplicatePokemon(mon.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-2 py-1 text-[11px] font-semibold text-[#D1D5DB] hover:text-white"
                >
                  <Copy className="h-3 w-3" /> Duplicar
                </button>
                {isActive && totalEvs > 0 && (
                  <button
                    type="button"
                    onClick={resetActiveEvs}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-2 py-1 text-[11px] font-semibold text-[#F9DB51] hover:bg-[#F9DB51]/10"
                  >
                    <RotateCcw className="h-3 w-3" /> Reiniciar EVs
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => deletePokemon(mon.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3 w-3" /> Borrar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Respaldo Local + Seam Nube */}
      <div className="space-y-2.5 rounded-2xl border border-[#2F3542] bg-[#232730] p-3.5">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <Cloud className="h-4 w-4 text-[#79D9E9]" />
          <span>Modo Offline Local · Preparado para Supabase</span>
        </div>
        <p className="text-[11px] leading-relaxed text-[#9CA3AF]">
          Tus Pokémon se guardan al instante en este navegador con UUID propios. Puedes exportar o
          restaurar un respaldo JSON entre móvil y PC mientras conectamos tu cuenta en la nube.
        </p>

        {importError && <p className="text-xs font-semibold text-rose-400">{importError}</p>}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#323846] bg-[#1A1D24] px-3 py-2 text-xs font-bold text-[#D1D5DB] transition hover:border-[#79D9E9] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#323846] bg-[#1A1D24] px-3 py-2 text-xs font-bold text-[#D1D5DB] transition hover:border-[#52F1AA] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
