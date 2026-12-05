"use server";

import { redirect } from "next/navigation";
import { BookingError, createRequest } from "@/lib/services/bookings";
import { errorText } from "@/lib/ui/format";

export type RequestFields = { name: string; email: string; phone: string; message: string };
export type RequestState = { error: string | null; fields: RequestFields };

/** "Request to book": creates the request, then sends the visitor to their booking page. */
export async function requestBooking(_prev: RequestState, form: FormData): Promise<RequestState> {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const fields = { name: text("name"), email: text("email"), phone: text("phone"), message: text("message") };
  let token: string;
  try {
    ({ token } = await createRequest({
      slotId: text("slotId"),
      touristName: fields.name,
      touristEmail: fields.email,
      touristPhone: fields.phone || undefined,
      guests: Number(text("guests")),
      message: fields.message,
    }));
  } catch (e) {
    if (e instanceof BookingError) return { error: errorText(e.code), fields };
    throw e;
  }
  redirect(`/b/${token}`);
}
