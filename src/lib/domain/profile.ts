export const PROFILE_QUESTIONS = [
  "What do you love most about your town?",
  "A place only locals know?",
  "What will guests remember?",
] as const;

export const MAX_TAGLINE_LENGTH = 120;
export const MAX_ANSWER_LENGTH = 300;
export const MAX_PHOTOS = 6;
export const ALLOWED_PHOTO_PROTOCOLS = ["http:", "https:"] as const;
export const UPLOADS_PATH_PREFIX = "/uploads/";
/** Seeded host photos shipped in public/hosts (prisma/seedContent.ts). */
export const HOSTS_PATH_PREFIX = "/hosts/";
const LOCAL_PATH_PREFIXES = [UPLOADS_PATH_PREFIX, HOSTS_PATH_PREFIX] as const;
export const ALLOW_DUPLICATE_PHOTO_URLS = false;
export const PHOTO_URL_FALLBACK = true;

/**
 * Languages a host can say they speak (ISO 639-1 code -> English name). The one list for the whole site:
 * the backend accepts exactly these codes and src/lib/ui/languages.ts offers them in the pickers. Stored as "hu,en,sr".
 */
export const HOST_LANGUAGE_NAMES = {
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
export type HostLanguage = keyof typeof HOST_LANGUAGE_NAMES;
export const HOST_LANGUAGES = Object.keys(HOST_LANGUAGE_NAMES) as HostLanguage[];

const isHostLanguage = (code: string): code is HostLanguage => Object.hasOwn(HOST_LANGUAGE_NAMES, code);

// Keeps the error readable when a form sends something long instead of a code.
const MAX_SHOWN_CODE_LENGTH = 20;

/** Checks every code, drops repeats (first position wins) and requires at least one language. */
export function validateLanguages(codes: readonly string[]): HostLanguage[] {
  for (const code of codes) {
    if (!isHostLanguage(code)) {
      const shown = code.length > MAX_SHOWN_CODE_LENGTH ? `${code.slice(0, MAX_SHOWN_CODE_LENGTH)}…` : code;
      throw new Error(`Unknown language "${shown}". Pick a language from the list.`);
    }
  }
  if (codes.length === 0) throw new Error("Pick at least one language.");
  return [...new Set(codes as HostLanguage[])];
}

function trimText(value: unknown, field: string, maxLength?: number): string {
  if (typeof value !== "string") throw new Error(`${field} must be a string.`);
  const text = value.trim();
  if (maxLength !== undefined && text.length > maxLength) {
    throw new Error(`${field} must be at most ${maxLength} characters.`);
  }
  return text;
}

// URL parsers silently drop tabs and newlines, so "/uploads/.\t./x" would resolve to "/x".
const UNSAFE_URL_CHARACTERS = /[\s\\\u0000-\u001f\u007f]/;
const URL_PARSE_BASE = "http://localhost";

function isLocalPath(url: string, prefix: string): boolean {
  const [path] = url.split(/[?#]/, 1);
  const segments = path.slice(prefix.length).split("/");
  for (const segment of segments) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return false;
    }
    if (decoded === "" || decoded === "." || decoded === ".." || /[/\\]/.test(decoded)) return false;
  }
  // Double-check with a real parser that the resolved path stays under the same folder.
  return new URL(url, URL_PARSE_BASE).pathname.startsWith(prefix);
}

function isPhotoUrl(url: string): boolean {
  if (!url || UNSAFE_URL_CHARACTERS.test(url)) return false;
  const prefix = LOCAL_PATH_PREFIXES.find((p) => url.startsWith(p));
  if (prefix) return isLocalPath(url, prefix);
  const lowercaseUrl = url.toLowerCase();
  return ALLOWED_PHOTO_PROTOCOLS.some((protocol) => lowercaseUrl.startsWith(`${protocol}//`)) && URL.canParse(url);
}

function padAnswers(answers: readonly unknown[]): string[] {
  return PROFILE_QUESTIONS.map((_, index) => {
    const answer = answers[index];
    return typeof answer === "string" ? answer : "";
  });
}

/** Trims input strings, pads omitted answers with blanks, and checks for duplicate trimmed URLs. */
export function validateProfile(input: { tagline: unknown; answers: unknown; photoUrls: unknown }) {
  const tagline = trimText(input.tagline, "Tagline", MAX_TAGLINE_LENGTH);
  if (!Array.isArray(input.answers)) throw new Error("Answers must be an array of strings.");
  if (input.answers.length > PROFILE_QUESTIONS.length) {
    throw new Error(`Answers are limited to ${PROFILE_QUESTIONS.length}.`);
  }
  const answers = Array.from(input.answers, (answer, index) => trimText(answer, `Answer ${index + 1}`, MAX_ANSWER_LENGTH));

  if (!Array.isArray(input.photoUrls)) throw new Error("Photo URLs must be an array of strings.");
  if (input.photoUrls.length > MAX_PHOTOS) throw new Error(`Photos are limited to ${MAX_PHOTOS}.`);
  const photoUrls = Array.from(input.photoUrls, (value, index) => {
    const field = `Photo URL ${index + 1}`;
    const url = trimText(value, field);
    if (!isPhotoUrl(url)) {
      const protocols = ALLOWED_PHOTO_PROTOCOLS.join(" or ");
      throw new Error(`${field} must be an absolute ${protocols} URL or a path under ${LOCAL_PATH_PREFIXES.join(" or ")}.`);
    }
    return url;
  });
  if (!ALLOW_DUPLICATE_PHOTO_URLS && new Set(photoUrls).size !== photoUrls.length) {
    throw new Error("Duplicate photo URLs are not allowed.");
  }

  return { tagline, answers: padAnswers(answers), photoUrls };
}

/** Reads answers by position, blanking missing or non-string entries and ignoring extras. */
export function parseStoredAnswers(stored: string): string[] {
  let answers: unknown;
  try {
    answers = JSON.parse(stored);
  } catch {
    return padAnswers([]);
  }
  return padAnswers(Array.isArray(answers) ? answers : []);
}

export function buildProfile(answers: readonly string[]): { question: string; answer: string }[] {
  return PROFILE_QUESTIONS.map((question, index) => ({ question, answer: answers[index] ?? "" }));
}

/** Uses the legacy single photo only when the ordered gallery has no rows. */
export function hostPhotos(photoRows: readonly { url: string }[], photoUrl: string | null): string[] {
  if (PHOTO_URL_FALLBACK && photoRows.length === 0 && photoUrl !== null) return [photoUrl];
  return photoRows.map(({ url }) => url);
}
