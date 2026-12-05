"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { SubmitButton } from "@/components/ui/SubmitButton";
import type { LocationView, Tag } from "@/lib/views";
import { DayPicker } from "./DayPicker";
import { PeopleStepper } from "./PeopleStepper";
import { SearchForm } from "./SearchNav";

type Place = { location: LocationView; guides: number };
type Props = {
  where: string | null;
  date?: string;
  people: number;
  tags: Tag[];
  today: string;
  places: Place[];
  total: number;
  maxPeople: number;
};

const locals = (n: number) => `${n} ${n === 1 ? "local" : "locals"}`;
const kindLabel = (l: LocationView) => (l.kind === "CITY" ? "City" : "Countryside");
const cell = "relative grid content-center gap-0.5 border-t border-line px-4 first:border-t-0 sm:border-t-0 sm:border-l py-2.5 first:border-l-0 focus-within:shadow-[inset_0_-4px_0_var(--ember)]";
const cap = "text-xs font-bold text-soft";
const big = "font-display text-[21px] [font-variation-settings:'wdth'_110,'wght'_800]";

/**
 * The one-line search: Where (own dropdown), When (own calendar), People (stepper). A GET form to "/", sent as soon as a
 * choice is made. While the new results load, a bar runs along its top edge and the results below dim (see SearchForm).
 */
export function SearchBar(p: Props) {
  // Row 0 is "Anywhere"; the rest are the places.
  const options = [{ slug: "", name: "Anywhere", sub: "Everywhere we have locals", count: p.total }].concat(
    p.places.map((x) => ({ slug: x.location.slug, name: x.location.name, sub: kindLabel(x.location), count: x.guides })),
  );
  const current = Math.max(0, options.findIndex((o) => o.slug === (p.where ?? "")));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(current);
  const whereRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => boxRef.current?.contains(e.target as Node) || setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function choose(i: number) {
    setOpen(false);
    const input = whereRef.current!;
    input.value = options[i].slug;
    input.form?.requestSubmit();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step + options.length) % options.length);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(active);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <SearchForm action="/" className="grid grid-cols-1 border-2 border-strong bg-card text-fg shadow-[0_18px_50px_-18px_color-mix(in_srgb,var(--bg)_70%,transparent)] sm:grid-cols-[minmax(0,1.2fr)_minmax(170px,1fr)_auto]">
      <input type="hidden" name="where" defaultValue={p.where ?? ""} ref={whereRef} />
      {p.tags.length > 0 && <input type="hidden" name="tags" defaultValue={p.tags.join(",")} />}

      <div className={cell} ref={boxRef}>
        <span className={cap} id={`${id}-l`}>
          Where
        </span>
        <button
          type="button"
          className={`${big} flex h-[34px] w-full min-w-0 items-center justify-between gap-2 text-left`}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-l ${id}-v`}
          aria-activedescendant={open ? `${id}-o${active}` : undefined}
          onClick={() => {
            setActive(current);
            setOpen((o) => !o);
          }}
          onKeyDown={onKey}
        >
          <span id={`${id}-v`} className="truncate">
            {options[current].name}
          </span>
          <svg viewBox="0 0 16 16" className="size-4 flex-none opacity-60" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <path d="M3 6l5 5 5-5" />
          </svg>
        </button>
        {open && (
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-l`}
            className="absolute -inset-x-px top-[calc(100%+8px)] z-10 min-w-[min(310px,90vw)] border-2 border-strong bg-card p-1.5 text-fg shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--bg)_80%,transparent)]"
          >
            {options.map((o, i) => (
              <li
                key={o.slug}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={i === current}
                className={`flex cursor-pointer items-center justify-between gap-3.5 px-3.5 py-2.5 border-t border-edge first:border-t-0 ${
                  i === active ? "bg-panel shadow-[inset_4px_0_0_var(--amber)]" : ""
                }`}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
              >
                <span>
                  <strong className="block font-display text-lg leading-tight [font-variation-settings:'wdth'_110,'wght'_800]">{o.name}</strong>
                  <small className="block text-[13px] font-semibold text-soft">{o.sub}</small>
                </span>
                <b className={`flex-none px-2.5 py-1 text-[13px] whitespace-nowrap ${i === current ? "bg-amber text-onamber" : "bg-panel"}`}>
                  {locals(o.count)}
                </b>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={cell}>
        <span className={cap} id={`${id}-d`}>
          When
        </span>
        <DayPicker value={p.date} min={p.today} labelId={`${id}-d`} />
      </div>

      <div className={cell}>
        <span className={cap} id={`${id}-p`}>
          People
        </span>
        <PeopleStepper value={p.people} max={p.maxPeople} labelId={`${id}-p`} submitAfter={500} />
      </div>
      {/* Lets the date be sent with Enter or without JavaScript; hidden until focused. */}
      <SubmitButton className="sr-only focus:not-sr-only focus:flex focus:items-center focus:gap-2 focus:p-2" busyLabel="Searching…">
        Search
      </SubmitButton>
    </SearchForm>
  );
}
