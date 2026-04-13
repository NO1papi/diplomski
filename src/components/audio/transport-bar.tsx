"use client";

import type { ListenMode } from "@/hooks/use-audio-studio";

type Props = {
  fileName: string | null;
  loadError: string | null;
  exportError: string | null;
  durationSec: number | null;
  canPlay: boolean;
  playing: boolean;
  exporting: boolean;
  listenMode: ListenMode;
  onFile: (file: File) => void;
  onPlay: () => void;
  onStop: () => void;
  onExportWav: () => void;
  onListenModeChange: (mode: ListenMode) => void;
};

function formatClock(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function TransportBar({
  fileName,
  loadError,
  exportError,
  durationSec,
  canPlay,
  playing,
  exporting,
  listenMode,
  onFile,
  onPlay,
  onStop,
  onExportWav,
  onListenModeChange,
}: Props) {
  return (
    <header className="flex flex-col gap-4 border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-zinc-600 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/50 hover:bg-zinc-900">
          <span className="text-zinc-500">Učitaj</span>
          <span className="max-w-[10rem] truncate font-mono text-xs text-emerald-400/90">
            {fileName ?? ".wav / .mp3"}
          </span>
          <input
            type="file"
            accept="audio/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <div className="h-8 w-px bg-zinc-700/80" aria-hidden />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPlay}
            disabled={!canPlay || playing}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Pusti
          </button>
          <button
            type="button"
            onClick={onStop}
            disabled={!playing}
            className="rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Stop
          </button>
          <button
            type="button"
            onClick={onExportWav}
            disabled={!canPlay || exporting}
            className="rounded-lg border border-zinc-600 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 transition hover:border-emerald-500/40 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {exporting ? "Eksport…" : "Eksport WAV"}
          </button>
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-2 sm:items-end">
        {loadError ? (
          <p className="max-w-md text-right text-xs text-red-400">{loadError}</p>
        ) : null}
        {exportError ? (
          <p className="max-w-md text-right text-xs text-red-400">{exportError}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Slušanje
          </span>
          <div className="inline-flex rounded-lg border border-zinc-700 bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => onListenModeChange("original")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                listenMode === "original"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Original
            </button>
            <button
              type="button"
              onClick={() => onListenModeChange("processed")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                listenMode === "processed"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Obrađeno
            </button>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {durationSec != null ? formatClock(durationSec) : "—:—"}
          </span>
        </div>
      </div>
    </header>
  );
}
