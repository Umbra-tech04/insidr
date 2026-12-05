// The language names live in one list, shared with the host side.
export { languageName } from "@/lib/ui/languages";

/** ["Hungarian", "English", "Serbian"] → "Hungarian, English and Serbian" */
export const andList = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
