"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { renderProcessedBuffer } from "@/audio/render-offline";
import { encodeAudioBufferToWav } from "@/audio/wav-encode";
import { type ChainEffect, defaultChain } from "@/audio/types";

export type ListenMode = "original" | "processed";

type GraphNodes = {
  pre: AnalyserNode;
  post: AnalyserNode;
  hp: BiquadFilterNode;
  lp: BiquadFilterNode;
  bp: BiquadFilterNode;
  notch: BiquadFilterNode;
  delay: DelayNode;
  dryGain: GainNode;
  wetGain: GainNode;
  mergeGain: GainNode;
  masterGain: GainNode;
};

const FFT_SIZE = 2048;

function applyBiquad(node: BiquadFilterNode, e: ChainEffect) {
  if (e.kind === "delay") return;
  node.type = e.kind;
  node.frequency.value = e.frequency;
  node.Q.value = e.q;
}

function applyEffectParams(nodes: GraphNodes, chain: ChainEffect[]) {
  applyBiquad(nodes.hp, chain[0]);
  applyBiquad(nodes.lp, chain[1]);
  applyBiquad(nodes.bp, chain[2]);
  applyBiquad(nodes.notch, chain[3]);
  nodes.delay.delayTime.value = Math.min(1, Math.max(0, chain[4].delayTime));
}

function connectChain(
  ctx: AudioContext,
  source: AudioBufferSourceNode,
  chain: ChainEffect[],
  nodes: GraphNodes,
  listenMode: ListenMode,
) {
  const { pre, post, hp, lp, bp, notch, delay, dryGain, wetGain, mergeGain, masterGain } =
    nodes;

  [
    source,
    pre,
    post,
    hp,
    lp,
    bp,
    notch,
    delay,
    dryGain,
    wetGain,
    mergeGain,
    masterGain,
  ].forEach((n) => {
    try {
      n.disconnect();
    } catch {
      /* */
    }
  });

  let last: AudioNode = pre;
  if (chain[0].enabled) {
    last.connect(hp);
    last = hp;
  }
  if (chain[1].enabled) {
    last.connect(lp);
    last = lp;
  }
  if (chain[2].enabled) {
    last.connect(bp);
    last = bp;
  }
  if (chain[3].enabled) {
    last.connect(notch);
    last = notch;
  }
  if (chain[4].enabled) {
    last.connect(delay);
    last = delay;
  }
  last.connect(post);

  post.connect(wetGain);
  wetGain.connect(mergeGain);

  pre.connect(dryGain);
  dryGain.connect(mergeGain);

  mergeGain.connect(masterGain);
  masterGain.connect(ctx.destination);

  source.connect(pre);

  dryGain.gain.value = listenMode === "original" ? 1 : 0;
  wetGain.gain.value = listenMode === "processed" ? 1 : 0;
}

export function useAudioStudio() {
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [listenMode, setListenMode] = useState<ListenMode>("processed");
  const [chain, setChain] = useState<ChainEffect[]>(defaultChain);
  const [sampleRate, setSampleRate] = useState(44100);
  const [viz, setViz] = useState<{
    pre: AnalyserNode | null;
    post: AnalyserNode | null;
  }>({ pre: null, post: null });

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const nodesRef = useRef<GraphNodes | null>(null);

  const ensureContext = useCallback(() => {
    if (typeof window === "undefined") {
      throw new Error("AudioContext nije dostupan.");
    }
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      setSampleRate(ctxRef.current.sampleRate);
    }
    return ctxRef.current;
  }, []);

  const ensureGraphNodes = useCallback((ctx: AudioContext): GraphNodes => {
    if (!nodesRef.current) {
      const pre = ctx.createAnalyser();
      const post = ctx.createAnalyser();
      pre.fftSize = FFT_SIZE;
      post.fftSize = FFT_SIZE;
      pre.smoothingTimeConstant = 0.65;
      post.smoothingTimeConstant = 0.65;
      const hp = ctx.createBiquadFilter();
      const lp = ctx.createBiquadFilter();
      const bp = ctx.createBiquadFilter();
      const notch = ctx.createBiquadFilter();
      const delay = ctx.createDelay(1);
      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const mergeGain = ctx.createGain();
      const masterGain = ctx.createGain();
      mergeGain.gain.value = 1;
      masterGain.gain.value = 0.85;
      nodesRef.current = {
        pre,
        post,
        hp,
        lp,
        bp,
        notch,
        delay,
        dryGain,
        wetGain,
        mergeGain,
        masterGain,
      };
    }
    return nodesRef.current;
  }, []);

  const stopPlayback = useCallback(() => {
    try {
      sourceRef.current?.stop();
    } catch {
      /* */
    }
    sourceRef.current = null;
    setPlaying(false);
  }, []);

  const rebuildGraph = useCallback(() => {
    const ctx = ctxRef.current;
    const source = sourceRef.current;
    if (!ctx || !source || !nodesRef.current) return;
    applyEffectParams(nodesRef.current, chain);
    connectChain(ctx, source, chain, nodesRef.current, listenMode);
    const { pre, post } = nodesRef.current;
    setViz({ pre, post });
    setSampleRate(ctx.sampleRate);
  }, [chain, listenMode]);

  const skipReconnectRef = useRef(false);

  useEffect(() => {
    if (!playing || !sourceRef.current || !nodesRef.current) return;
    if (skipReconnectRef.current) {
      skipReconnectRef.current = false;
      return;
    }
    rebuildGraph();
  }, [playing, chain, listenMode, rebuildGraph]);

  const loadFile = useCallback(
    async (file: File) => {
      setLoadError(null);
      try {
        const ctx = ensureContext();
        await ctx.resume();
        const ab = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(ab.slice(0));
        stopPlayback();
        setBuffer(decoded);
        setFileName(file.name);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Učitavanje nije uspelo.");
        setBuffer(null);
        setFileName(null);
      }
    },
    [ensureContext, stopPlayback],
  );

  const play = useCallback(async () => {
    if (!buffer) return;
    const ctx = ensureContext();
    await ctx.resume();
    stopPlayback();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.onended = () => {
      sourceRef.current = null;
      setPlaying(false);
    };

    const nodes = ensureGraphNodes(ctx);
    sourceRef.current = source;
    applyEffectParams(nodes, chain);
    connectChain(ctx, source, chain, nodes, listenMode);

    const { pre, post } = nodes;
    setViz({ pre, post });
    setSampleRate(ctx.sampleRate);

    skipReconnectRef.current = true;
    source.start(0);
    setPlaying(true);
  }, [
    buffer,
    chain,
    ensureContext,
    ensureGraphNodes,
    listenMode,
    stopPlayback,
  ]);

  const stop = useCallback(() => {
    stopPlayback();
  }, [stopPlayback]);

  const exportProcessedWav = useCallback(async () => {
    if (!buffer || chain.length !== 5) return;
    setExportError(null);
    setExporting(true);
    try {
      const rendered = await renderProcessedBuffer(buffer, chain);
      const wav = encodeAudioBufferToWav(rendered);
      const blob = new Blob([wav], { type: "audio/wav" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const base = (fileName ?? "audio").replace(/\.[^/.]+$/, "");
      a.href = url;
      a.download = `${base}-obradjeno.wav`;
      a.rel = "noopener";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Eksport nije uspeo.");
    } finally {
      setExporting(false);
    }
  }, [buffer, chain, fileName]);

  const setEnabled = useCallback((id: string, enabled: boolean) => {
    setChain((prev) =>
      prev.map((e) => (e.id === id ? { ...e, enabled } : e)),
    );
  }, []);

  const updateParam = useCallback(
    (id: string, patch: Partial<Pick<ChainEffect, "frequency" | "q" | "delayTime">>) => {
      setChain((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      );
    },
    [],
  );

  const resetEffect = useCallback((id: string) => {
    const defaults = defaultChain().find((e) => e.id === id);
    if (!defaults) return;
    setChain((prev) =>
      prev.map((e) =>
        e.id === id ? { ...defaults, id: e.id, enabled: e.enabled } : e,
      ),
    );
  }, []);

  /** Samo prva četiri koraka (filteri); Delay uvek ostaje poslednji — usklađeno sa eksportom. */
  const moveInChain = useCallback((id: string, dir: "up" | "down") => {
    setChain((prev) => {
      const i = prev.findIndex((e) => e.id === id);
      if (i < 0 || i > 3) return prev;
      const j = dir === "up" ? i - 1 : i + 1;
      if (j < 0 || j > 3) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      nodesRef.current = null;
    };
  }, [stopPlayback]);

  const selectedEffect = (id: string | null) =>
    id ? chain.find((e) => e.id === id) ?? null : null;

  return {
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
    canPlay: Boolean(buffer),
    analyserPre: viz.pre,
    analyserPost: viz.post,
    sampleRate,
  };
}
