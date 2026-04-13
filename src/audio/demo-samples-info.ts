/** Opis generisanih fajlova u public/samples/ (generišu se sa npm run samples) */
export const DEMO_SAMPLES = [
  {
    file: "01-sine-440hz.wav",
    title: "Sinus 440 Hz",
    hz: ["~440 Hz (čist ton)"],
  },
  {
    file: "02-chord-a-major.wav",
    title: "Akord (A dur)",
    hz: ["~440 Hz", "~550 Hz", "~660 Hz"],
  },
  {
    file: "03-white-noise.wav",
    title: "Beli šum",
    hz: ["Ravno po frekvencijama (nema jednog vrha)"],
  },
  {
    file: "04-sweep-100-8000hz.wav",
    title: "Sweep",
    hz: ["~100 Hz → ~8000 Hz tokom snimka"],
  },
  {
    file: "05-click-train-120bpm.wav",
    title: "Klikovi",
    hz: ["Impulsi (širok spektar), ~120 BPM"],
  },
  {
    file: "06-mixed-bass-mid-noise.wav",
    title: "Miks",
    hz: ["~82 Hz", "~330 Hz", "+ šum"],
  },
] as const;
