import { HOST_LANGUAGE_NAMES } from "@/lib/domain/profile";

/** Languages a host can say they speak (ISO 639-1). The one list of language names on the site, owned by the domain. */
export const LANGUAGES = HOST_LANGUAGE_NAMES;
export type LanguageCode = keyof typeof LANGUAGES;
export const isLanguageCode = (v: string): v is LanguageCode => Object.hasOwn(LANGUAGES, v);

/** "en" → "English"; a code not on the list stays as written. */
export const languageName = (code: string): string => (isLanguageCode(code) ? LANGUAGES[code] : code);

/** The language codes a form sent, known codes only, each once. */
export const formLanguages = (form: FormData): LanguageCode[] => [...new Set(form.getAll("languages").map(String).filter(isLanguageCode))];
