import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react';
import { useTrackerStore } from '@/store/useTrackerStore';

export function ToastBanner() {
  const lastFeedback = useTrackerStore((s) => s.lastFeedback);
  const clearFeedback = useTrackerStore((s) => s.clearFeedback);
  const undoLastAction = useTrackerStore((s) => s.undoLastAction);
  const activePokemonId = useTrackerStore((s) => s.activePokemonId);
  const undoCount = useTrackerStore((s) =>
    activePokemonId ? (s.undoStack[activePokemonId]?.length ?? 0) : 0
  );

  useEffect(() => {
    if (!lastFeedback) return;
    const timer = window.setTimeout(() => {
      clearFeedback();
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [lastFeedback, clearFeedback]);

  if (!lastFeedback) return null;

  const toneStyles =
    lastFeedback.tone === 'success'
      ? 'border-[#52F1AA]/40 bg-[#1A1D24]/95 text-[#F3F4F6]'
      : lastFeedback.tone === 'warning'
        ? 'border-[#F9DB51]/50 bg-[#1A1D24]/95 text-[#FEF3C7]'
        : 'border-[#79D9E9]/40 bg-[#1A1D24]/95 text-[#F3F4F6]';

  const Icon =
    lastFeedback.tone === 'success'
      ? CheckCircle2
      : lastFeedback.tone === 'warning'
        ? AlertTriangle
        : Info;

  const iconColor =
    lastFeedback.tone === 'success'
      ? 'text-[#52F1AA]'
      : lastFeedback.tone === 'warning'
        ? 'text-[#F9DB51]'
        : 'text-[#79D9E9]';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 lg:bottom-6">
      <div
        role="status"
        className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md ${toneStyles}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
        <span className="text-xs font-medium sm:text-sm">{lastFeedback.message}</span>
        {undoCount > 0 && lastFeedback.tone !== 'info' && (
          <button
            type="button"
            onClick={undoLastAction}
            className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#3A4150] bg-[#232730] px-2 py-1 text-[11px] font-semibold text-[#F3F4F6] transition hover:border-[#52F1AA] hover:text-[#52F1AA]"
          >
            <RotateCcw className="h-3 w-3" />
            Deshacer
          </button>
        )}
        <button
          type="button"
          onClick={clearFeedback}
          aria-label="Cerrar aviso"
          className="ml-0.5 rounded-md p-1 text-[#9CA3AF] transition hover:bg-white/5 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
