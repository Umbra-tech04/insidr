"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type SelectOption = { value: string; label: string };

type Props = {
  /** Put on the button, so a <label htmlFor> names it. */
  id: string;
  /** The form field the value is sent as (a hidden input). */
  name: string;
  options: SelectOption[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
};

/**
 * A dropdown in the site's style (select-only combobox): arrow keys, Home/End, typing a letter, Enter or Space to pick, Esc to close.
 * Without a defaultValue it starts on the first option, as a native select does.
 */
export function Select({ id, name, options, defaultValue, onChange, className = "" }: Props) {
  const listId = useId();
  const [value, setValue] = useState(defaultValue ?? options[0]?.value ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const selected = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const show = (index = selected) => {
    setActive(index);
    setOpen(true);
  };
  const pick = (index: number) => {
    const option = options[index];
    setOpen(false);
    if (!option || option.value === value) return;
    setValue(option.value);
    onChange?.(option.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = options.length - 1;
    const move = (index: number) => (open ? setActive(index) : show(index));
    if (e.key === "ArrowDown") move(open ? Math.min(active + 1, last) : selected);
    else if (e.key === "ArrowUp") move(open ? Math.max(active - 1, 0) : selected);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(last);
    else if (e.key === "Enter" || e.key === " ") {
      if (open) pick(active);
      else show();
    } else if (e.key === "Escape" && open) setOpen(false);
    else if (e.key === "Tab") {
      if (open) pick(active);
      return;
    } else if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Typing a letter jumps to the next option that starts with it.
      const from = open ? active : selected;
      const order = [...options.slice(from + 1), ...options.slice(0, from + 1)];
      const hit = order.find((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
      if (hit) move(options.indexOf(hit));
    } else return;
    e.preventDefault();
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <input type="hidden" name={name} value={value} />
      <button
        ref={button}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="inp flex cursor-pointer items-center justify-between gap-3 text-left"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span className="truncate">{options[selected]?.label}</span>
        <span aria-hidden className={`shrink-0 text-xs transition-transform ${open ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>
      <ul
        ref={list}
        id={listId}
        role="listbox"
        aria-labelledby={id}
        hidden={!open}
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto border border-strong bg-panel py-1 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)]"
      >
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={o.value === value}
            className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 ${i === active ? "bg-card" : ""} ${
              o.value === value ? "font-bold text-acc" : ""
            }`}
            onPointerMove={() => setActive(i)}
            onClick={() => {
              pick(i);
              button.current?.focus();
            }}
          >
            {o.label}
            {o.value === value && <span aria-hidden>✓</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
