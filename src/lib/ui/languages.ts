import { isRootsLang, type RootsLang } from "./roots";

/** The language codes a form sent, known codes only, each once. */
export const formLanguages = (form: FormData): RootsLang[] => [...new Set(form.getAll("languages").map(String).filter(isRootsLang))];
