const names = new Intl.DisplayNames(["en"], { type: "language" });

/** "en" → "English"; anything that is not a language code stays as written. */
export function languageName(code: string): string {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

/** ["Hungarian", "English", "Serbian"] → "Hungarian, English and Serbian" */
export const andList = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
