"use client";

import type { ChainEffect } from "@/audio/types";

type Props = {
  effect: ChainEffect | null;
  onChange: (patch: Partial<Pick<ChainEffect, "frequency" | "q" | "delayTime">>) => void;
  onReset: () => void;
};

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-zinc-400">{label}</label>
        <span className="font-mono text-xs tabular-nums text-emerald-400/90">
          {value}
          {unit ? ` ${unit}` : ""}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-emerald-500 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-emerald-500"
      />
    </div>
  );
}

export function ParameterRack({ effect, onChange, onReset }: Props) {
  if (!effect) {
    return (
      <section className="flex min-h-[min(520px,58vh)] flex-1 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 lg:min-h-[min(640px,68vh)]">
        <div className="border-b border-zinc-800 px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
            Parametri
          </h2>
          <p className="mt-1 text-sm text-zinc-500">Izaberi filter sa leve strane.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-[min(520px,58vh)] flex-1 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 lg:min-h-[min(640px,68vh)]">
      <div className="border-b border-zinc-800 px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Parametri
        </h2>
        <p className="mt-1 truncate text-sm font-medium text-zinc-200">{effect.label}</p>
      </div>
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
        {effect.kind === "delay" ? (
          <SliderRow
            label="Vreme kašnjenja"
            value={Math.round(effect.delayTime * 1000)}
            min={0}
            max={1000}
            step={1}
            unit="ms"
            onChange={(ms) => onChange({ delayTime: ms / 1000 })}
          />
        ) : (
          <>
            <SliderRow
              label={
                effect.kind === "bandpass"
                  ? "Centar propusnog opsega (fc)"
                  : effect.kind === "notch"
                    ? "Frekvencija udubljenja (notch)"
                    : "Frekvencija sečenja (fc)"
              }
              value={Math.round(effect.frequency)}
              min={20}
              max={20000}
              step={1}
              unit="Hz"
              onChange={(v) => onChange({ frequency: v })}
            />
            <SliderRow
              label="Q (širina oko fc)"
              value={Number(effect.q.toFixed(2))}
              min={0.1}
              max={20}
              step={0.05}
              unit=""
              onChange={(v) => onChange({ q: v })}
            />
          </>
        )}
      </div>
      <div className="border-t border-zinc-800 p-4">
        <button
          type="button"
          onClick={onReset}
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-medium text-zinc-400 transition hover:bg-zinc-900 hover:text-zinc-200"
        >
          Resetuj filter
        </button>
      </div>
    </section>
  );
}
