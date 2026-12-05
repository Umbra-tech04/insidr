// Full metadata checks real numbering patterns (mobile and fixed-line), not only lengths.
// Only server code (registerHost) imports this module, so it adds nothing to the client bundle.
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

// Numbers written without a leading + are read as Serbian numbers.
export const DEFAULT_PHONE_REGION = "RS";

// Numbers that charge the caller extra; a tourist should never be sent to one.
const CALLER_PAYS_TYPES = new Set(["PREMIUM_RATE", "SHARED_COST", "UAN"]);

// Match libphonenumber-js's maximum input length before processing separators.
const MAX_PHONE_TEXT_LENGTH = 250;

// Allow digit groups with conventional separators and one balanced area-code group.
const SEPARATOR = String.raw`(?: *[./\u2011\u2013-] *| +)`;
const DIGIT_GROUPS = String.raw`[0-9]+(?:${SEPARATOR}[0-9]+)*`;
const PHONE_FORMAT = new RegExp(
  String.raw`^(?:\+?${DIGIT_GROUPS}|(?:\+?${DIGIT_GROUPS}${SEPARATOR}?)?\([0-9]+\)${SEPARATOR}?${DIGIT_GROUPS})$`,
);

type PhoneResult =
  | { kind: "absent" }
  | { kind: "invalid" }
  | { kind: "valid"; value: string };

export function normalizeOptionalPhone(input?: string | null): PhoneResult {
  const trimmed = input?.trim();
  if (!trimmed) return { kind: "absent" };
  if (trimmed.length > MAX_PHONE_TEXT_LENGTH) return { kind: "invalid" };

  // Map the two nonbreaking spaces used in copied phone numbers to regular spaces.
  const text = trimmed.replace(/[\u00a0\u202f]/g, " ");
  if (!PHONE_FORMAT.test(text)) return { kind: "invalid" };

  const international = text.startsWith("+");
  const digits = text.replace(/[^0-9]/g, "");
  if (!international && digits.startsWith("00")) return { kind: "invalid" };

  const phone = parsePhoneNumberFromString(text, {
    defaultCountry: international ? undefined : DEFAULT_PHONE_REGION,
    extract: false,
  });
  if (!phone?.isValid() || phone.isNonGeographic()) return { kind: "invalid" };
  const type = phone.getType();
  if (type && CALLER_PAYS_TYPES.has(type)) return { kind: "invalid" };

  // The parser may infer a bare calling code or strip a trunk prefix from + input.
  // Only a Serbian domestic number may lose its single leading trunk zero, and only a mobile
  // number may be written without it: "1234567" would otherwise become a landline elsewhere.
  const matchesInput = international
    ? text.startsWith(`+${phone.countryCallingCode}`) && phone.number === `+${digits}`
    : phone.country === DEFAULT_PHONE_REGION
      && phone.nationalNumber === digits.replace(/^0/, "")
      && (digits.startsWith("0") || type === "MOBILE");
  if (!matchesInput) return { kind: "invalid" };

  return { kind: "valid", value: phone.number };
}
