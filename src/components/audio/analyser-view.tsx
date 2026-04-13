"use client";

import { useEffect, useRef } from "react";

type ViewMode = "waveform" | "spectrum";

const FFT_SIZE = 2048;

function cloneU8(src: Uint8Array): Uint8Array<ArrayBuffer> {
  const b = new ArrayBuffer(src.byteLength);
  const out = new Uint8Array(b);
  out.set(src);
  return out as Uint8Array<ArrayBuffer>;
}

function formatHz(f: number): string {
  if (f >= 1000) return `${(f / 1000).toFixed(f >= 10000 ? 0 : 1)}k`;
  return `${Math.round(f)}`;
}

/** 1–2–5 serija u Hz (20 Hz … Nyquist); na linearnoj osi blizu 0 se gusti — biramo podskup po razmaku u px. */
function hzTickCandidates(nyq: number): number[] {
  const out: number[] = [];
  for (let decade = 10; decade <= nyq * 10; decade *= 10) {
    for (const m of [1, 2, 5]) {
      const f = m * decade;
      if (f >= 20 && f <= nyq) out.push(f);
    }
  }
  if (nyq > 20 && !out.includes(nyq)) {
    out.push(nyq);
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

function pickNonOverlappingFreqTicks(
  nyq: number,
  padL: number,
  pw: number,
  minPxBetweenCenters: number,
): number[] {
  const candidates = hzTickCandidates(nyq);
  const withX = candidates.map((f) => ({
    f,
    x: padL + (f / nyq) * pw,
  }));
  withX.sort((a, b) => a.x - b.x);
  const chosen: number[] = [];
  let lastX = -Infinity;
  for (const { f, x } of withX) {
    if (x - lastX >= minPxBetweenCenters) {
      chosen.push(f);
      lastX = x;
    }
  }
  return chosen;
}

function drawWaveform(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: Uint8Array,
  stroke: string,
  sampleRate: number,
) {
  const padL = 44;
  const padB = 18;
  const padR = 10;
  const padT = 8;
  const pw = w - padL - padR;
  const ph = h - padB - padT;
  const mid = padT + ph / 2;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(9,9,11,0.35)";
  ctx.fillRect(0, 0, w, h);

  const step = pw / Math.max(1, data.length - 1);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  for (let i = 0; i < data.length; i++) {
    const v = (data[i] - 128) / 128;
    const y = mid - v * (ph / 2) * 0.92;
    const x = padL + i * step;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(63,63,70,0.5)";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(padL, mid);
  ctx.lineTo(padL + pw, mid);
  ctx.stroke();

  const yTicks = [-1, -0.5, 0, 0.5, 1];
  ctx.fillStyle = "rgba(161,161,170,0.95)";
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const yt of yTicks) {
    const yy = mid - yt * (ph / 2) * 0.92;
    ctx.strokeStyle = "rgba(63,63,70,0.35)";
    ctx.beginPath();
    ctx.moveTo(padL, yy);
    ctx.lineTo(padL + pw, yy);
    ctx.stroke();
    ctx.fillText(yt.toFixed(1), padL - 4, yy);
  }

  const winSec = FFT_SIZE / sampleRate;
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * winSec);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const xs of xTicks) {
    const xx = padL + (xs / winSec) * pw;
    ctx.strokeStyle = "rgba(63,63,70,0.35)";
    ctx.beginPath();
    ctx.moveTo(xx, padT);
    ctx.lineTo(xx, padT + ph);
    ctx.stroke();
    const ms = xs * 1000;
    ctx.fillText(`${ms.toFixed(0)} ms`, xx, padT + ph + 4);
  }
}

function drawSpectrum(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  data: Uint8Array,
  fill: string,
  sampleRate: number,
) {
  const padL = 44;
  const padB = 18;
  const padR = 10;
  const padT = 8;
  const pw = w - padL - padR;
  const ph = h - padB - padT;
  const n = data.length;
  const nyq = sampleRate / 2;
  const barW = pw / n;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(9,9,11,0.35)";
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < n; i++) {
    const v = data[i] / 255;
    const bh = Math.max(1, v * ph * 0.95);
    const x = padL + i * barW;
    const y = padT + ph - bh;
    ctx.fillStyle = fill;
    ctx.fillRect(x + 0.15, y, Math.max(0.35, barW - 0.3), bh);
  }

  const yTicks = [0, 64, 128, 192, 255];
  ctx.fillStyle = "rgba(161,161,170,0.95)";
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const yv of yTicks) {
    const yy = padT + ph - (yv / 255) * ph;
    ctx.strokeStyle = "rgba(63,63,70,0.35)";
    ctx.beginPath();
    ctx.moveTo(padL, yy);
    ctx.lineTo(padL + pw, yy);
    ctx.stroke();
    ctx.fillText(String(yv), padL - 4, yy);
  }

  const minLabelGap =
    pw > 400 ? 48 : pw > 280 ? 44 : pw > 200 ? 40 : Math.max(32, pw / 12);
  const freqTicks = pickNonOverlappingFreqTicks(nyq, padL, pw, minLabelGap);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = "9px ui-monospace, monospace";
  for (const f of freqTicks) {
    const xx = padL + (f / nyq) * pw;
    ctx.strokeStyle = "rgba(63,63,70,0.45)";
    ctx.beginPath();
    ctx.moveTo(xx, padT);
    ctx.lineTo(xx, padT + ph);
    ctx.stroke();
    ctx.fillStyle = "rgba(161,161,170,0.95)";
    ctx.fillText(`${formatHz(f)} Hz`, xx, padT + ph + 4);
  }
}

function drawIdle(ctx: CanvasRenderingContext2D, w: number, h: number, msg: string) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(24,24,27,0.75)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(161,161,170,0.95)";
  ctx.font = "11px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(msg, w / 2, h / 2);
}

export function AnalyserView({
  analyser,
  mode,
  sampleRate,
  playing,
  fileKey,
  stroke,
  fill,
}: {
  analyser: AnalyserNode | null;
  mode: ViewMode;
  sampleRate: number;
  playing: boolean;
  fileKey: string;
  stroke: string;
  fill: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeBuf = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const freqBuf = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const frozenTime = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const frozenFreq = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const prevFileKey = useRef(fileKey);

  useEffect(() => {
    if (prevFileKey.current !== fileKey) {
      prevFileKey.current = fileKey;
      frozenTime.current = null;
      frozenFreq.current = null;
    }
  }, [fileKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const loop = () => {
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const bw = Math.floor(w * dpr);
      const bh = Math.floor(h * dpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const canLive = playing && analyser;

      if (canLive) {
        const fft = analyser.fftSize;
        if (!timeBuf.current || timeBuf.current.length !== fft) {
          timeBuf.current = new Uint8Array(new ArrayBuffer(fft));
        }
        const td = timeBuf.current;
        analyser.getByteTimeDomainData(td);
        frozenTime.current = cloneU8(td);

        const bins = analyser.frequencyBinCount;
        if (!freqBuf.current || freqBuf.current.length !== bins) {
          freqBuf.current = new Uint8Array(new ArrayBuffer(bins));
        }
        const fd = freqBuf.current;
        analyser.getByteFrequencyData(fd);
        frozenFreq.current = cloneU8(fd);

        if (mode === "waveform") {
          drawWaveform(ctx, w, h, td, stroke, sampleRate);
        } else {
          drawSpectrum(ctx, w, h, fd, fill, sampleRate);
        }
      } else if (!playing && mode === "waveform" && frozenTime.current) {
        drawWaveform(ctx, w, h, frozenTime.current, stroke, sampleRate);
      } else if (!playing && mode === "spectrum" && frozenFreq.current) {
        drawSpectrum(ctx, w, h, frozenFreq.current, fill, sampleRate);
      } else {
        drawIdle(
          ctx,
          w,
          h,
          playing && !analyser ? "Nema Analyser-a" : "Pusti reprodukciju za prikaz",
        );
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [analyser, mode, sampleRate, playing, stroke, fill, fileKey]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full min-h-[13rem] w-full flex-1 rounded-md bg-zinc-950/80"
    />
  );
}
