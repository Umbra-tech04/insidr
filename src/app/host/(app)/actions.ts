"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BookingError, cancel, endSlotNow, hostRespond, type HostAction } from "@/lib/services/bookings";
import { errorText } from "@/lib/ui/format";
import { requireHostId, signOut } from "@/lib/ui/session";

/** What a host form action returns: an error to show, and the values to put back into the form. */
export type FormState = { error: string | null; ok?: string; values?: Record<string, string | string[]> };

const optional = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

function hostAction(form: FormData): HostAction | string {
  const kind = form.get("kind");
  const reply = optional(form.get("reply"))?.slice(0, 1000);
  if (kind === "ACCEPT") return { kind };
  if (kind === "DECLINE") return { kind, reply };
  if (kind !== "COUNTER") return "Something went wrong. Reload the page and try again.";
  const slotId = optional(form.get("slotId"));
  const price = optional(form.get("priceEur"));
  const priceEur = price === undefined ? undefined : Number(price);
  if (priceEur !== undefined && !(priceEur > 0 && priceEur < 100_000)) return "Enter the new total price in euros, for example 40.";
  if (!slotId && priceEur === undefined) return "Pick another time or enter a new price.";
  return { kind, slotId, priceEur, reply };
}

export async function respond(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const action = hostAction(form);
  if (typeof action === "string") return { error: action };
  try {
    await hostRespond(hostId, String(form.get("bookingId") ?? ""), action);
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    const full = action.kind === "ACCEPT" && e.code === "FULL";
    return { error: full ? "There are not enough places left at this time." : errorText(e.code) };
  }
  revalidatePath("/host", "layout");
  return { error: null };
}

export async function logOut() {
  await signOut();
  redirect("/host/login");
}

/** Cancel an agreed tour, or (demo only) end it now so the guest can review. */
export async function settle(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const bookingId = String(form.get("bookingId") ?? "");
  try {
    if (form.get("kind") === "END") await endSlotNow(hostId, bookingId);
    else await cancel({ hostId }, bookingId);
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    return { error: errorText(e.code) };
  }
  revalidatePath("/host", "layout");
  return { error: null };
}
