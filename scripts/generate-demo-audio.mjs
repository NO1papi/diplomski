/**
 * Generiše nekoliko mono 16-bit WAV (44.1 kHz) u public/samples/
 * Bez fade-in/out (oštri prelazi na granicama fajla mogu dati klik pri loop-u).
 * Pokretanje: node scripts/generate-demo-audio.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "public", "samples");

const SAMPLE_RATE = 44100;
/** Trajanje demo snimaka (~sekundi) */
const DURATION = 10;

function writeWav(filePath, samples) {
  const numChannels = 1;
  const bitsPerSample = 16;
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = samples.length * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  let o = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    const v = s < 0 ? s * 0x8000 : s * 0x7fff;
    buf.writeInt16LE(v | 0, o);
    o += 2;
  }

  fs.writeFileSync(filePath, buf);
}

function sineTone(durationSec, freqHz, amp = 0.45) {
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    out[i] = amp * Math.sin(2 * Math.PI * freqHz * t);
  }
  return out;
}

function chordMajor(durationSec, rootHz, amp = 0.22) {
  const thirds = [1, 5 / 4, 3 / 2];
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let k = 0; k < thirds.length; k++) {
    const f = rootHz * thirds[k];
    for (let i = 0; i < n; i++) {
      out[i] += amp * Math.sin(2 * Math.PI * f * (i / SAMPLE_RATE));
    }
  }
  return out;
}

function whiteNoise(durationSec, amp = 0.35) {
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = amp * (Math.random() * 2 - 1);
  }
  return out;
}

/** Eksponencijalni sweep f0→f1 (dobar za test filtera) */
function exponentialSweep(durationSec, f0, f1, amp = 0.4) {
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  let phase = 0;
  const T = durationSec;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const f = f0 * Math.pow(f1 / f0, t / T);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    out[i] = amp * Math.sin(phase);
  }
  return out;
}

/** Niz kratkih „klikova“ (percussive) */
function clickTrain(durationSec, bpm, amp = 0.55) {
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  const spb = (60 / bpm) * SAMPLE_RATE;
  const clickLen = Math.floor(0.004 * SAMPLE_RATE);
  for (let pos = 0; pos < n; pos += spb) {
    for (let j = 0; j < clickLen && pos + j < n; j++) {
      const env = Math.exp(-j / (clickLen * 0.35));
      out[pos + j] += amp * env * (Math.random() * 2 - 1) * 0.5;
    }
  }
  return out;
}

/** Bass + šum + visoki ton — „puniji“ miks */
function mixedBed(durationSec, amp = 0.35) {
  const n = Math.floor(durationSec * SAMPLE_RATE);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const bass = 0.35 * Math.sin(2 * Math.PI * 82 * t);
    const mid = 0.2 * Math.sin(2 * Math.PI * 330 * t);
    const hiss = 0.12 * (Math.random() * 2 - 1);
    out[i] = amp * (bass + mid + hiss);
  }
  return out;
}

fs.mkdirSync(outDir, { recursive: true });

const demos = [
  {
    file: "01-sine-440hz.wav",
    samples: sineTone(DURATION, 440, 0.45),
    note: "Čist ton A4 (440 Hz), bez fade-a",
  },
  {
    file: "02-chord-a-major.wav",
    samples: chordMajor(DURATION, 440, 0.22),
    note: "Akord (A dur, tri tona)",
  },
  {
    file: "03-white-noise.wav",
    samples: whiteNoise(DURATION, 0.32),
    note: "Beli šum (vidi spektar)",
  },
  {
    file: "04-sweep-100-8000hz.wav",
    samples: exponentialSweep(DURATION, 100, 8000, 0.38),
    note: "Sweep 100 Hz → 8 kHz (filter demo)",
  },
  {
    file: "05-click-train-120bpm.wav",
    samples: clickTrain(DURATION, 120, 0.5),
    note: "Klikovi ~120 BPM",
  },
  {
    file: "06-mixed-bass-mid-noise.wav",
    samples: mixedBed(DURATION, 0.32),
    note: "Bas + srednji ton + šum",
  },
];

for (const d of demos) {
  const p = path.join(outDir, d.file);
  writeWav(p, d.samples);
  console.log("OK", d.file, "—", d.note);
}

console.log("\nSačuvano u:", outDir);
