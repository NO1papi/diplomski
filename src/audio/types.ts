export type EffectKind =
  | "highpass"
  | "lowpass"
  | "bandpass"
  | "notch"
  | "delay";

export type ChainEffect = {
  id: string;
  label: string;
  kind: EffectKind;
  enabled: boolean;
  /** Biquad: cutoff / centar (Hz) */
  frequency: number;
  /** Biquad Q */
  q: number;
  /** Delay: sekunde */
  delayTime: number;
};

export const defaultChain = (): ChainEffect[] => [
  {
    id: "1",
    label: "High-pass",
    kind: "highpass",
    enabled: true,
    frequency: 80,
    q: 1,
    delayTime: 0,
  },
  {
    id: "2",
    label: "Low-pass",
    kind: "lowpass",
    enabled: true,
    frequency: 12000,
    q: 1,
    delayTime: 0,
  },
  {
    id: "3",
    label: "Band-pass",
    kind: "bandpass",
    enabled: false,
    frequency: 1000,
    q: 2,
    delayTime: 0,
  },
  {
    id: "4",
    label: "Notch",
    kind: "notch",
    enabled: false,
    frequency: 50,
    q: 10,
    delayTime: 0,
  },
  {
    id: "5",
    label: "Delay",
    kind: "delay",
    enabled: false,
    frequency: 1000,
    q: 1,
    delayTime: 0.25,
  },
];
