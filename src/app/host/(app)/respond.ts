import type { HostAction } from "@/lib/services/bookings";

const optional = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** Reads a request-answer form into a HostAction, or returns the error to show. */
export function hostAction(form: FormData): HostAction | string {
  const kind = form.get("kind");
  const reply = optional(form.get("reply"))?.slice(0, 1000);
  if (kind === "ACCEPT") return { kind };
  if (kind === "DECLINE") return { kind, reply };
  if (kind !== "COUNTER") return "Something went wrong. Reload the page and try again.";
  const slotId = optional(form.get("slotId"));
  const price = optional(form.get("priceEur"));
  const priceEur = price === undefined ? undefined : Number(price);
  // A family-village reply is the offer itself: it needs words and a price, the time may stay as asked.
  if (form.get("mode") === "roots") {
    if (!reply) return "Write your reply: what you know about the place and where you would meet.";
    if (priceEur === undefined) return "Enter the price in total, in euros.";
  }
  if (priceEur !== undefined && !(priceEur > 0 && priceEur < 100_000)) return "Enter the new total price in euros, for example 40.";
  if (!slotId && priceEur === undefined) return "Pick another time or enter a new price.";
  return { kind, slotId, priceEur, reply };
}
