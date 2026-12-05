import { HOST_LANGUAGE_NAMES } from "@/lib/domain/profile";

/** Languages a host can say they speak (ISO 639-1). The one list of language names on the site, owned by the domain. */
export const LANGUAGES = HOST_LANGUAGE_NAMES;
export type LanguageCode = keyof typeof LANGUAGES;
export const isLanguageCode = (v: string): v is LanguageCode => Object.hasOwn(LANGUAGES, v);

/** "en" → "English"; a code not on the list stays as written. */
export const languageName = (code: string): string => (isLanguageCode(code) ? LANGUAGES[code] : code);

/** The language codes a form sent, known codes only, each once. */
export const formLanguages = (form: FormData): LanguageCode[] => [...new Set(form.getAll("languages").map(String).filter(isLanguageCode))];

/** The country whose flag stands for each language (flag-icons file in public/flags); null when no one country fits. */
const FLAGS: Record<LanguageCode, string | null> = {
  hu: "hu", en: "gb", sr: "rs", de: "de", ru: "ru", hr: "hr", sk: "sk", ro: "ro", uk: "ua", it: "it", fr: "fr", es: "es",
  pl: "pl", cs: "cz", sl: "si", bg: "bg", el: "gr", tr: "tr", nl: "nl", pt: "pt", sv: "se", zh: "cn", ja: "jp",
  // Spoken in some twenty countries, none of them its single home.
  ar: null,
};

/** "en" → "/flags/gb.svg"; null for a language without one clear country or a code not on the list. */
export const languageFlag = (code: string): string | null => {
  const cc = isLanguageCode(code) ? FLAGS[code] : null;
  return cc && `/flags/${cc}.svg`;
};
