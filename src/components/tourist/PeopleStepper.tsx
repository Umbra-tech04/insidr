"use client";

import { useEffect, useRef, useState } from "react";

/**
 * − n + as a form field named "people". Without JavaScript a number input inside <noscript> takes its place.
 * With submitAfter (ms), the form is sent once the clicks pause, so tapping + three times searches once.
 */
export function PeopleStepper({ value, max, labelId, submitAfter }: { value: number; max: number; labelId: string; submitAfter?: number }) {
  const [n, setN] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function change(next: number) {
    setN(next);
    if (submitAfter === undefined) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => inputRef.current?.form?.requestSubmit(), submitAfter);
  }

  const btn =
    "grid size-8 place-items-center border border-line bg-panel text-xl font-extrabold hover:bg-amber hover:text-onamber disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-panel disabled:hover:text-fg";
  return (
    <div className="flex items-center gap-1" role="group" aria-labelledby={labelId}>
      <noscript>
        <input type="number" name="people" min={1} max={max} defaultValue={value} className="inp w-20" aria-labelledby={labelId} />
      </noscript>
      <input type="hidden" name="people" value={n} ref={inputRef} />
      <button type="button" className={btn} aria-label="Fewer people" disabled={n <= 1} onClick={() => change(n - 1)}>
        −
      </button>
      <output className="w-10 text-center font-display text-[21px] [font-variation-settings:'wdth'_110,'wght'_800]" aria-live="polite">
        {n}
      </output>
      <button type="button" className={btn} aria-label="More people" disabled={n >= max} onClick={() => change(n + 1)}>
        +
      </button>
    </div>
  );
}
