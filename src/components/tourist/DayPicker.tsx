"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { dayLabel } from "@/lib/ui/format";
import { addDays, fullDate, monthGrid, monthTitle, parts, shiftMonth } from "./calendar";

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/**
 * Month calendar in the page's own style, posting a hidden "date" (YYYY-MM-DD) with its form.
 * Picking a day submits the form, unless submit is false. Without JavaScript the native date input inside <noscript> is used.
 */
export function DayPicker({
  value,
  min,
  labelId,
  submit = true,
  className = "",
}: {
  value?: string;
  min: string;
  labelId: string;
  submit?: boolean;
  className?: string;
}) {
  const [chosen, setChosen] = useState(value || undefined);
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(value ?? min);
  const [view, setView] = useState(() => parts(value ?? min).slice(0, 2) as [number, number]);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const [minY, minM] = parts(min);
  const atFirstMonth = view[0] < minY || (view[0] === minY && view[1] <= minM);
  const grid = monthGrid(view[0], view[1]);
  const shown = (d?: string) => (d && d >= min && grid.includes(d) ? d : undefined);
  // The one day Tab reaches in the month on screen, and where the arrow keys start: focused, chosen, today, first free.
  const tabDay = shown(focus) ?? shown(chosen) ?? shown(min) ?? grid.find((d): d is string => !!d && d >= min) ?? focus;

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => boxRef.current?.contains(e.target as Node) || setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // Keep keyboard focus on the active day while the calendar is open.
  useEffect(() => {
    if (open) gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focus}"]`)?.focus();
  }, [open, focus]);

  function show() {
    const start = chosen ?? min;
    setFocus(start);
    setView(parts(start).slice(0, 2) as [number, number]);
    setOpen(true);
  }

  function pick(day: string) {
    setOpen(false);
    const input = inputRef.current!;
    input.value = day;
    setChosen(day || undefined);
    if (submit) input.form?.requestSubmit();
    else triggerRef.current?.focus();
  }

  function moveTo(day: string) {
    const next = day < min ? min : day;
    setFocus(next);
    setView(parts(next).slice(0, 2) as [number, number]);
  }

  function onGridKey(e: KeyboardEvent) {
    if (e.key in STEP) {
      e.preventDefault();
      moveTo(addDays(tabDay, STEP[e.key]));
    }
  }

  function onBoxKey(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  const nav =
    "grid size-9 place-items-center border border-line bg-panel text-lg font-extrabold hover:bg-amber hover:text-onamber disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-panel disabled:hover:text-fg";

  return (
    <div ref={boxRef} onKeyDown={onBoxKey} className={className}>
      <noscript>
        <input type="date" name="date" min={min} defaultValue={value} className="bg-transparent" aria-labelledby={labelId} />
      </noscript>
      {/* Controlled: with defaultValue a re-render resets a hidden input, losing the day when the form is not sent at once. */}
      <input type="hidden" name="date" value={chosen ?? ""} ref={inputRef} />
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${id}-v`}
        className="flex h-[34px] w-full items-center justify-between gap-2 text-left font-display text-[21px] [font-variation-settings:'wdth'_110,'wght'_800]"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            show();
          }
        }}
      >
        <span id={`${id}-v`} className="truncate">
          {chosen ? dayLabel(`${chosen}T12:00:00Z`) : "Any day"}
        </span>
        <svg
          viewBox="0 0 16 16"
          className="size-4 flex-none opacity-60"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="2" y="3" width="12" height="11" />
          <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose a day"
          className="absolute top-[calc(100%+8px)] left-0 z-10 grid w-[min(316px,calc(100vw-32px))] gap-2 border-2 border-strong bg-card p-3 text-fg shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--bg)_80%,transparent)]"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className={nav}
              aria-label="Previous month"
              disabled={atFirstMonth}
              onClick={() => setView(shiftMonth(view[0], view[1], -1))}
            >
              ‹
            </button>
            <strong className="font-display text-lg [font-variation-settings:'wdth'_110,'wght'_800]" aria-live="polite">
              {monthTitle(view[0], view[1])}
            </strong>
            <button type="button" className={nav} aria-label="Next month" onClick={() => setView(shiftMonth(view[0], view[1], 1))}>
              ›
            </button>
          </div>
          <div ref={gridRef} className="grid grid-cols-7 gap-1 text-center" onKeyDown={onGridKey}>
            {WEEK.map((w) => (
              <span key={w} className="py-1 text-xs font-bold text-soft" aria-hidden="true">
                {w}
              </span>
            ))}
            {grid.map((day, i) =>
              day ? (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  tabIndex={day === tabDay ? 0 : -1}
                  disabled={day < min}
                  aria-label={fullDate(day)}
                  aria-pressed={day === chosen}
                  aria-current={day === min ? "date" : undefined}
                  onClick={() => pick(day)}
                  className={`h-9 border text-sm font-bold disabled:cursor-not-allowed disabled:border-transparent disabled:text-mute disabled:opacity-50 ${
                    day === chosen
                      ? "border-amber bg-amber text-onamber"
                      : day === min
                        ? "border-fg"
                        : "border-transparent hover:border-line"
                  }`}
                >
                  {parts(day)[2]}
                </button>
              ) : (
                <span key={`blank-${i}`} />
              ),
            )}
          </div>
          <div className="flex justify-between gap-2 border-t border-line pt-2">
            <button type="button" className="btn-line px-3 py-2 text-sm" onClick={() => pick("")}>
              Clear
            </button>
            <button type="button" className="btn-line px-3 py-2 text-sm" onClick={() => pick(min)}>
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
