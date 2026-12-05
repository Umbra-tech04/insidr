"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BookingError, cancel, hostRespond, reportNoShow } from "@/lib/services/bookings";
import { errorText } from "@/lib/ui/format";
import { requireHostId, signOut } from "@/lib/ui/session";
import { hostAction } from "./respond";

/** What a host form action returns: an error to show, and the values to put back into the form. */
export type FormState = { error: string | null; ok?: string; values?: Record<string, string | string[]> };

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

/** Cancel an agreed tour. */
export async function settle(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  const bookingId = String(form.get("bookingId") ?? "");
  try {
    await cancel({ hostId }, bookingId);
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    return { error: errorText(e.code) };
  }
  revalidatePath("/host", "layout");
  return { error: null };
}

/** Report that the guest of a past agreed tour did not come. */
export async function reportGuestNoShow(_: FormState, form: FormData): Promise<FormState> {
  const hostId = await requireHostId();
  try {
    await reportNoShow({ hostId }, String(form.get("bookingId") ?? ""));
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
    return { error: e.code === "BAD_STATE" ? "This tour can no longer be reported." : errorText(e.code) };
  }
  revalidatePath("/host", "layout");
  return { error: null };
}
