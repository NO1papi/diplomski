import type { ChainEffect } from "@/audio/types";

/** Ista logika kao u živom grafu: HP → LP → BP → Notch → Delay (samo uključeni). */
export async function renderProcessedBuffer(
  input: AudioBuffer,
  chain: ChainEffect[],
): Promise<AudioBuffer> {
  if (chain.length !== 5) {
    throw new Error("Lanac mora imati tačno 5 koraka.");
  }
  const ch = input.numberOfChannels;
  const rate = input.sampleRate;
  const len = input.length;
  const offline = new OfflineAudioContext(ch, len, rate);

  const src = offline.createBufferSource();
  src.buffer = input;

  const hp = offline.createBiquadFilter();
  const lp = offline.createBiquadFilter();
  const bp = offline.createBiquadFilter();
  const notch = offline.createBiquadFilter();
  const delay = offline.createDelay(1);
  const gain = offline.createGain();
  gain.gain.value = 0.85;

  const biquads = [hp, lp, bp, notch] as const;
  for (let i = 0; i < 4; i++) {
    const e = chain[i];
    if (e.kind === "delay") continue;
    biquads[i].type = e.kind;
    biquads[i].frequency.value = e.frequency;
    biquads[i].Q.value = e.q;
  }
  delay.delayTime.value = Math.min(1, Math.max(0, chain[4].delayTime));

  let last: AudioNode = src;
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
  last.connect(gain);
  gain.connect(offline.destination);

  src.start(0);
  return offline.startRendering();
}
