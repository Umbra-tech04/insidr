import { ROOTS_LANGUAGES, type RootsLang } from "@/lib/ui/roots";

/** Pick the languages you speak: bubbles over native checkboxes named `languages`, so it works without JavaScript too. */
export function LanguagePicker({ selected = [] }: { selected?: string[] }) {
  return (
    <fieldset>
      <legend className="label">Languages you speak</legend>
      <div className="flex flex-wrap gap-2.5">
        {(Object.entries(ROOTS_LANGUAGES) as [RootsLang, string][]).map(([code, label]) => (
          <label
            key={code}
            className="bubble size-[92px] cursor-pointer text-sm has-checked:bg-amber has-checked:text-onamber has-checked:shadow-[inset_0_0_0_2px_var(--amber)] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-amber"
          >
            <input type="checkbox" name="languages" value={code} defaultChecked={selected.includes(code)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
