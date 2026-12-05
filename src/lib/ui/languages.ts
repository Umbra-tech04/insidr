/** Languages a host can say they speak (ISO 639-1). The one list of language names on the site. */
export const LANGUAGES = {
  hu: "Hungarian",
  en: "English",
  sr: "Serbian",
  de: "German",
  ru: "Russian",
  hr: "Croatian",
  sk: "Slovak",
  ro: "Romanian",
  uk: "Ukrainian",
  it: "Italian",
  fr: "French",
  es: "Spanish",
  pl: "Polish",
  cs: "Czech",
  sl: "Slovenian",
  bg: "Bulgarian",
  el: "Greek",
  tr: "Turkish",
  nl: "Dutch",
  pt: "Portuguese",
  sv: "Swedish",
  zh: "Chinese",
  ja: "Japanese",
  ar: "Arabic",
} as const;
export type LanguageCode = keyof typeof LANGUAGES;
export const isLanguageCode = (v: string): v is LanguageCode => Object.hasOwn(LANGUAGES, v);

/** "en" → "English"; a code not on the list stays as written. */
export const languageName = (code: string): string => (isLanguageCode(code) ? LANGUAGES[code] : code);

/** The language codes a form sent, known codes only, each once. */
export const formLanguages = (form: FormData): LanguageCode[] => [...new Set(form.getAll("languages").map(String).filter(isLanguageCode))];
