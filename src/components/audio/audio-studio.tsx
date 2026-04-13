"use client";

import { useState } from "react";
import { TransportBar } from "./transport-bar";
import { FilterChainPanel } from "./filter-chain-panel";
import { VisualizationStack } from "./visualization-stack";
import { ParameterRack } from "./parameter-rack";
import { useAudioStudio } from "@/hooks/use-audio-studio";

export function AudioStudio() {
  const [selectedId, setSelectedId] = useState<string | null>("1");

  const {
    buffer,
    fileName,
    loadError,
    exportError,
    exporting,
    playing,
    listenMode,
    setListenMode,
    chain,
    loadFile,
    play,
    stop,
    exportProcessedWav,
    setEnabled,
    updateParam,
    resetEffect,
    moveInChain,
    selectedEffect,
    canPlay,
    analyserPre,
    analyserPost,
    sampleRate,
  } = useAudioStudio();

  const effect = selectedEffect(selectedId);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      <TransportBar
        fileName={fileName}
        loadError={loadError}
        exportError={exportError}
        durationSec={buffer ? buffer.duration : null}
        canPlay={canPlay}
        playing={playing}
        exporting={exporting}
        listenMode={listenMode}
        onFile={loadFile}
        onPlay={play}
        onStop={stop}
        onExportWav={exportProcessedWav}
        onListenModeChange={setListenMode}
      />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-2 px-3 py-4 sm:px-4 lg:px-6">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-100 sm:text-xl">
              DSP radna stanica
            </h1>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-1.5 font-mono text-[10px] text-zinc-500">
            Web Audio · analiza + lanac
          </div>
        </div>

        <div className="grid min-h-[min(82vh,920px)] flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(260px,300px)_1fr_minmax(280px,320px)]">
          <FilterChainPanel
            items={chain}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onToggleEnabled={setEnabled}
            onMove={moveInChain}
          />
          <VisualizationStack
            analyserPre={analyserPre}
            analyserPost={analyserPost}
            sampleRate={sampleRate}
            playing={playing}
            fileKey={fileName ?? ""}
          />
          <ParameterRack
            effect={effect}
            onChange={(patch) => {
              if (selectedId) updateParam(selectedId, patch);
            }}
            onReset={() => {
              if (selectedId) resetEffect(selectedId);
            }}
          />
        </div>
      </div>

      <footer className="border-t border-zinc-800/80 px-4 py-3 text-center text-[11px] text-zinc-600 sm:px-6">
        Diplomski · obrada audio signala u realnom vremenu
      </footer>
    </div>
  );
}
