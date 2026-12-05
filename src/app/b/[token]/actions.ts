"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addReview, BookingError, cancel, getBookingForTourist, reportNoShow, touristAcceptCounter } from "@/lib/services/bookings";
import { errorText } from "@/lib/ui/format";

// The token is bound on the server (action.bind(null, token)); the booking id is always read again from it.
export type ActionState = { error: string | null };

async function run(token: string, step: (bookingId: string) => Promise<void>): Promise<ActionState> {
  if (typeof token !== "string") return { error: errorText("NOT_FOUND") };
  try {
    await step((await getBookingForTourist(token)).id);
  } catch (e) {
    if (e instanceof BookingError) return { error: errorText(e.code) };
    throw e;
  } finally {
    revalidatePath(`/b/${token}`);
  }
  return { error: null };
}

export async function cancelBooking(token: string): Promise<ActionState> {
  return run(token, (id) => cancel({ token }, id));
}

export async function acceptOffer(token: string): Promise<ActionState> {
  if (typeof token !== "string") return { error: errorText("NOT_FOUND") };
  try {
    await touristAcceptCounter(token);
  } catch (e) {
    // FULL closes the booking (DECLINED), so the form is gone after the reload: the page says why instead.
    if (e instanceof BookingError && e.code === "FULL") redirect(`/b/${token}?closed=full`);
    if (e instanceof BookingError) return { error: errorText(e.code) };
    throw e;
  } finally {
    revalidatePath(`/b/${token}`);
  }
  return { error: null };
}

export async function sendReview(token: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const rating = Number(form.get("rating"));
  const text = String(form.get("text") ?? "").trim();
  return run(token, (id) => addReview({ token }, id, rating, text));
}

export async function reportHostNoShow(token: string): Promise<ActionState> {
  return run(token, (id) => reportNoShow({ token }, id));
}
