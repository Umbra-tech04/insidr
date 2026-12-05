"use server";

import { redirect } from "next/navigation";
import { BookingError, createRequest } from "@/lib/services/bookings";
import { errorText } from "@/lib/ui/format";
import { placeText } from "@/lib/ui/guides";
import { composeRoots, parseLanguages } from "@/lib/ui/roots";

export type RequestFields = {
  name: string;
  email: string;
  phone: string;
  message: string;
  story: string;
};
export type RequestState = { error: string | null; fields: RequestFields };

/** "Request to book": creates the request, then sends the visitor to their booking page. */
export async function requestBooking(_prev: RequestState, form: FormData): Promise<RequestState> {
  const text = (k: string) => String(form.get(k) ?? "").trim();
  const fields = {
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    message: text("message"),
    story: text("story"),
  };
  // A family-village request carries its place, languages and story in the message (see roots.ts).
  const rootsPlace = placeText(form.get("rootsPlace"));
  if (rootsPlace && !fields.story)
    return {
      error: "Tell us what you know about your family and the place.",
      fields,
    };
  const message = rootsPlace
    ? composeRoots({
        place: rootsPlace,
        languages: parseLanguages(text("rootsLang")),
        story: fields.story,
      })
    : fields.message;
  let token: string;
  try {
    ({ token } = await createRequest({
      slotId: text("slotId"),
      touristName: fields.name,
      touristEmail: fields.email,
      touristPhone: fields.phone || undefined,
      guests: Number(text("guests")),
      message,
    }));
  } catch (e) {
    // INVALID_INPUT messages are written for people ("You cannot book your own tour."), so they are shown as they are.
    if (e instanceof BookingError) return { error: e.code === "INVALID_INPUT" ? e.message : errorText(e.code), fields };
    throw e;
  }
  redirect(`/b/${token}`);
}
