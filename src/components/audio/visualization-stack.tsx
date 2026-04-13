"use client";

import { useState } from "react";
import { AnalyserView } from "./analyser-view";

type ViewMode = "waveform" | "spectrum";

const yAxisLabel: Record<ViewMode, string> = {
  waveform: "a(t) amplituda",
  spectrum: "|X[k]| magnituda",
};

const xAxisLabel: Record<ViewMode, string> = {
  waveform: "Vreme t",
  spectrum: "Frekvencija f",
};

function VizPanel({
  mode,
  accent,
  analyser,
  sampleRate,
  playing,
  fileKey,
}: {
  mode: ViewMode;
  accent: "in" | "out";
  analyser: AnalyserNode | null;
  sampleRate: number;
  playing: boolean;
  fileKey: string;
}) {
  const isWave = mode === "waveform";
  const title = isWave
    ? accent === "in"
      ? "Talas — ulaz"
      : "Talas — izlaz"
    : accent === "in"
      ? "Spektar — ulaz"
      : "Spektar — izlaz";
  const yLabel = yAxisLabel[mode];
  const xLabel = xAxisLabel[mode];
  const stroke = accent === "in" ? "#34d399" : "#22d3ee";
  const fill = accent === "in" ? "rgba(52,211,153,0.75)" : "rgba(34,211,238,0.75)";

  return (
    <div className="flex min-h-[220px] flex-1 flex-col rounded-xl border border-zinc-800 bg-zinc-950/80">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-2 py-1.5">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</h3>
        </div>
        <span
          className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
            accent === "in"
              ? "bg-emerald-950/80 text-emerald-400/90"
              : "bg-cyan-950/80 text-cyan-400/90"
          }`}
        >
          {accent === "in" ? "PRE" : "POSLE"}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 gap-0 px-0.5 pb-0.5 pt-0.5 sm:px-1">
        <div
          className="flex w-4 shrink-0 flex-col justify-center pl-0 sm:w-5"
          aria-hidden
        >
          <span className="max-h-28 origin-center -translate-x-1 -rotate-90 self-center font-mono text-[9px] leading-tight tracking-tight text-zinc-500 sm:text-[10px]">
            {yLabel}
          </span>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col pb-0">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-zinc-800/60 bg-zinc-950/50">
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage: `
                  linear-gradient(to right, rgb(63 63 70) 1px, transparent 1px),
                  linear-gradient(to bottom, rgb(63 63 70) 1px, transparent 1px)
                `,
                backgroundSize: "24px 24px",
              }}
            />
            <div className="relative flex min-h-0 flex-1 flex-col p-0">
              <AnalyserView
                analyser={analyser}
                mode={isWave ? "waveform" : "spectrum"}
                sampleRate={sampleRate}
                playing={playing}
                fileKey={fileKey}
                stroke={stroke}
                fill={fill}
              />
            </div>
          </div>
          <p className="pt-0.5 text-center font-mono text-[10px] leading-tight text-zinc-500">
            {xLabel}
          </p>
        </div>
      </div>
    </div>
  );
}

export function VisualizationStack({
  analyserPre,
  analyserPost,
  sampleRate,
  playing,
  fileKey,
}: {
  analyserPre: AnalyserNode | null;
  analyserPost: AnalyserNode | null;
  sampleRate: number;
  playing: boolean;
  fileKey: string;
}) {
  const [mode, setMode] = useState<ViewMode>("waveform");

  return (
    <section className="flex min-h-0 flex-[1.4] flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/30 px-2 py-1.5">
        <span className="text-xs font-medium text-zinc-500">Prikaz</span>
        <div className="inline-flex rounded-lg border border-zinc-700 bg-zinc-950 p-0.5">
          <button
            type="button"
            onClick={() => setMode("waveform")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              mode === "waveform"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Talas
          </button>
          <button
            type="button"
            onClick={() => setMode("spectrum")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              mode === "spectrum"
                ? "bg-zinc-800 text-zinc-100"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            Spektar
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <VizPanel
          mode={mode}
          accent="in"
          analyser={analyserPre}
          sampleRate={sampleRate}
          playing={playing}
          fileKey={fileKey}
        />
        <VizPanel
          mode={mode}
          accent="out"
          analyser={analyserPost}
          sampleRate={sampleRate}
          playing={playing}
          fileKey={fileKey}
        />
      </div>
    </section>
  );
}
