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
export const ALLOW_DUPLICATE_PHOTO_URLS = false;
export const PHOTO_URL_FALLBACK = true;

function trimText(value: unknown, field: string, maxLength?: number): string {
  if (typeof value !== "string") throw new Error(`${field} must be a string.`);
  const text = value.trim();
  if (maxLength !== undefined && text.length > maxLength) {
    throw new Error(`${field} must be at most ${maxLength} characters.`);
  }
  return text;
}

function isPhotoUrl(url: string): boolean {
  if (!url || url.includes("\\")) return false;
  if (url.startsWith(UPLOADS_PATH_PREFIX)) {
    const [path] = url.split(/[?#]/, 1);
    // Check encoded dots and backslashes as well as their literal forms.
    const decodedPath = path.replace(/%2e/gi, ".").replace(/%5c/gi, "\\");
    return !decodedPath.includes("..") && !decodedPath.includes("\\");
  }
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
      throw new Error(`${field} must be an absolute ${protocols} URL or a path under ${UPLOADS_PATH_PREFIX}.`);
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
