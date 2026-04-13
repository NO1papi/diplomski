"use client";

import type { ChainEffect } from "@/audio/types";

export function FilterChainPanel({
  items,
  selectedId,
  onSelect,
  onToggleEnabled,
  onMove,
}: {
  items: ChainEffect[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleEnabled: (id: string, enabled: boolean) => void;
  onMove: (id: string, dir: "up" | "down") => void;
}) {
  const activeChain = items.filter((e) => e.enabled);
  const orderHint =
    activeChain.length > 0
      ? activeChain.map((e) => e.label).join(" → ")
      : null;

  return (
    <section className="flex min-h-[min(520px,58vh)] flex-1 flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 lg:min-h-[min(640px,68vh)]">
      <div className="border-b border-zinc-800 px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Lanac obrade
        </h2>
        <p
          className="mt-1 wrap-break-word font-mono text-[10px] leading-relaxed text-zinc-500"
          title="Redosled obrade signala (samo uključeni koraci)"
        >
          {orderHint ? `ulaz → ${orderHint} → izlaz` : "ulaz → izlaz"}
        </p>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {items.map((item, index) => {
          const active = selectedId === item.id;
          const isDelayRow = index === items.length - 1;
          const canUp = !isDelayRow && index > 0;
          const canDown = !isDelayRow && index < 3;
          return (
            <li key={item.id}>
              <div
                className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-emerald-500/60 bg-emerald-950/40 ring-1 ring-emerald-500/30"
                    : "border-zinc-800 bg-zinc-950/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-zinc-800 font-mono text-xs text-zinc-500">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-zinc-200">
                      {item.label}
                    </div>
                    <div className="font-mono text-[10px] uppercase text-zinc-500">
                      {item.kind}
                    </div>
                  </div>
                </button>
                <label
                  className="flex cursor-pointer items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={(e) => onToggleEnabled(item.id, e.target.checked)}
                    className="rounded border-zinc-600 bg-zinc-900 accent-emerald-500"
                  />
                  <span className="text-[10px] text-zinc-500">on</span>
                </label>
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button
                    type="button"
                    disabled={!canUp}
                    aria-label="Pomeri gore"
                    onClick={() => onMove(item.id, "up")}
                    className="rounded px-1 text-[10px] leading-none text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    disabled={!canDown}
                    aria-label="Pomeri dole"
                    onClick={() => onMove(item.id, "down")}
                    className="rounded px-1 text-[10px] leading-none text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-25"
                  >
                    ▼
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-zinc-800 p-3">
        <button
          type="button"
          disabled
          className="w-full cursor-not-allowed rounded-lg border border-dashed border-zinc-800 py-2 text-xs font-medium text-zinc-600"
        >
          + Dodaj efekat (uskoro)
        </button>
      </div>
    </section>
  );
}
