"use client";

import Form from "next/form";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { LocationView, Tag } from "@/lib/views";

type Place = { location: LocationView; guides: number };
type Props = {
  where: string | null;
  date?: string;
  people: number;
  tags: Tag[];
  today: string;
  places: Place[];
  total: number;
  /** Server-built links for the stepper, so it works without JavaScript too. */
  fewerHref: string | null;
  moreHref: string | null;
};

const locals = (n: number) => `${n} ${n === 1 ? "local" : "locals"}`;
const kindLabel = (l: LocationView) => (l.kind === "CITY" ? "City" : "Countryside");
const cell = "relative grid content-center gap-0.5 border-l border-on/20 px-4 py-2.5 first:border-l-0 focus-within:shadow-[inset_0_-4px_0_var(--ember)]";
const cap = "text-xs font-bold opacity-60";
const big = "font-display text-[21px] [font-variation-settings:'wdth'_110,'wght'_800]";

/** The one-line search: Where (own dropdown), When (native date), People (stepper). A GET form to "/". */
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
    <Form action="/" className="grid grid-cols-1 bg-fg text-on shadow-[0_18px_50px_-18px_rgba(0,0,0,0.6)] sm:grid-cols-[minmax(0,1.2fr)_minmax(170px,1fr)_auto]">
      <input type="hidden" name="where" defaultValue={p.where ?? ""} ref={whereRef} />
      {p.tags.length > 0 && <input type="hidden" name="tags" defaultValue={p.tags.join(",")} />}
      <input type="hidden" name="people" defaultValue={p.people} />

      <div className={cell} ref={boxRef}>
        <span className={cap} id={`${id}-l`}>
          Where
        </span>
        <button
          type="button"
          className={`${big} flex h-[34px] items-center justify-between gap-2 text-left`}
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
            className="absolute -inset-x-px top-[calc(100%+8px)] z-10 min-w-[min(310px,90vw)] border border-line bg-card p-1.5 text-fg shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]"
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
                  <small className="block text-[13px] font-semibold text-mute">{o.sub}</small>
                </span>
                <b className={`flex-none px-2.5 py-1 text-[13px] whitespace-nowrap ${i === current ? "bg-amber text-[#111]" : "bg-panel"}`}>
                  {locals(o.count)}
                </b>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={cell}>
        <label className={cap} htmlFor={`${id}-d`}>
          When
        </label>
        <input
          id={`${id}-d`}
          type="date"
          name="date"
          min={p.today}
          defaultValue={p.date ?? ""}
          className={`${big} h-[34px] w-full min-w-0 bg-transparent text-lg [color-scheme:light] focus:outline-none [.light_&]:[color-scheme:dark]`}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        />
      </div>

      <div className={cell}>
        <span className={cap} id={`${id}-p`}>
          People
        </span>
        <div className="flex items-center gap-1" role="group" aria-labelledby={`${id}-p`}>
          <Step href={p.fewerHref} label="Fewer people" sign="−" />
          <output className={`${big} w-10 text-center`} aria-live="polite">
            {p.people}
          </output>
          <Step href={p.moreHref} label="More people" sign="+" />
        </div>
      </div>
      {/* Lets the date be sent with Enter or without JavaScript; hidden until focused. */}
      <button type="submit" className="sr-only focus:not-sr-only focus:p-2">
        Search
      </button>
    </Form>
  );
}

function Step({ href, label, sign }: { href: string | null; label: string; sign: string }) {
  const cls = "grid size-8 place-items-center bg-on text-xl font-extrabold text-fg";
  return href ? (
    <Link href={href} scroll={false} className={`${cls} hover:bg-amber hover:text-[#111]`} aria-label={label}>
      {sign}
    </Link>
  ) : (
    <span className={`${cls} opacity-40`} aria-hidden="true">
      {sign}
    </span>
  );
}
