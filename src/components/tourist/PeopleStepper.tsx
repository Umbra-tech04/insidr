"use client";

import { useState } from "react";

/** − n + as a form field named "people". Without JavaScript a number input inside <noscript> takes its place. */
export function PeopleStepper({ value, max, labelId }: { value: number; max: number; labelId: string }) {
  const [n, setN] = useState(value);
  const btn =
    "grid size-8 place-items-center border border-line bg-panel text-xl font-extrabold hover:bg-amber hover:text-onamber disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-panel disabled:hover:text-fg";
  return (
    <div className="flex items-center gap-1" role="group" aria-labelledby={labelId}>
      <noscript>
        <input type="number" name="people" min={1} max={max} defaultValue={value} className="inp w-20" aria-labelledby={labelId} />
      </noscript>
      <input type="hidden" name="people" value={n} />
      <button type="button" className={btn} aria-label="Fewer people" disabled={n <= 1} onClick={() => setN(n - 1)}>
        −
      </button>
      <output className="w-10 text-center font-display text-[21px] [font-variation-settings:'wdth'_110,'wght'_800]" aria-live="polite">
        {n}
      </output>
      <button type="button" className={btn} aria-label="More people" disabled={n >= max} onClick={() => setN(n + 1)}>
        +
      </button>
    </div>
  );
}
