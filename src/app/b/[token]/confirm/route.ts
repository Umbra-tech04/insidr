import { redirect } from "next/navigation";
import { BookingError, confirmEmail } from "@/lib/services/bookings";

/** The link in the confirmation email. Opening it twice is fine; the booking page shows where things stand. */
export async function GET(_req: Request, { params }: RouteContext<"/b/[token]/confirm">) {
  const { token } = await params;
  try {
    await confirmEmail(token);
  } catch (e) {
    if (!(e instanceof BookingError)) throw e;
  }
  redirect(`/b/${encodeURIComponent(token)}`);
}
