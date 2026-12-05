"use client";

import { useEffect, useRef, useState } from "react";
import { LanguageBubble } from "@/components/LanguageBubble";
import { Select } from "@/components/Select";
import { isLanguageCode, LANGUAGES, type LanguageCode } from "@/lib/ui/languages";

/**
 * The languages you speak, as bubbles you can remove, plus "+ Add a language" from the longer list.
 * Each chosen language travels as a hidden `languages` input, so what is already chosen is sent even without JavaScript.
 */
export function LanguagePicker({ selected = [] }: { selected?: string[] }) {
  const [codes, setCodes] = useState<LanguageCode[]>(() => [...new Set(selected.filter(isLanguageCode))]);
  const [adding, setAdding] = useState(false);
  // A language picked here pops in; the ones already saved are simply there on load.
  const [saved] = useState(() => new Set(selected));
  const addButton = useRef<HTMLButtonElement>(null);
  const wasAdding = useRef(false);
  const rest = (Object.keys(LANGUAGES) as LanguageCode[]).filter((c) => !codes.includes(c));

  // Focus follows the step: into the list when it opens, back to "+ Add a language" when it closes.
  useEffect(() => {
    if (adding) document.getElementById("add-language")?.focus();
    else if (wasAdding.current) addButton.current?.focus();
    wasAdding.current = adding;
  }, [adding]);

  const add = (code: string) => {
    if (isLanguageCode(code)) setCodes((c) => [...c, code]);
    setAdding(false);
  };

  return (
    <fieldset>
      <legend className="label">Languages you speak</legend>
      <div className="flex flex-wrap items-center gap-2.5">
        {codes.map((code) => (
          <LanguageBubble key={code} code={code} size={96} on className={`text-sm ${saved.has(code) ? "" : "enter"}`}>
            <input type="hidden" name="languages" value={code} />
            <button
              type="button"
              aria-label={`Remove ${LANGUAGES[code]}`}
              onClick={() => setCodes((c) => c.filter((x) => x !== code))}
              className="absolute -top-1 -right-1 z-10 grid size-7 cursor-pointer place-items-center rounded-full border border-strong bg-panel text-base leading-none text-fg hover:border-fg"
            >
              ×
            </button>
          </LanguageBubble>
        ))}
        {codes.length === 0 && <p className="text-soft">No languages yet.</p>}
        {rest.length > 0 && !adding && (
          <button ref={addButton} type="button" aria-label="Add a language" className="bubble size-[96px] cursor-pointer text-sm" onClick={() => setAdding(true)}>
            <span aria-hidden className="text-[28px] leading-none">+</span>
            <span>
              Add a<br />
              language
            </span>
          </button>
        )}
        {adding && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="add-language">
              Language to add
            </label>
            {/* The empty first option keeps any real pick a change; the field name is ignored by the server. */}
            <Select
              id="add-language"
              name="language-to-add"
              className="w-56"
              options={[{ value: "", label: "Pick a language" }, ...rest.map((c) => ({ value: c, label: LANGUAGES[c] }))]}
              onChange={add}
            />
            <button type="button" className="btn-line" onClick={() => add("")}>
              Cancel
            </button>
          </div>
        )}
      </div>
    </fieldset>
  );
}
