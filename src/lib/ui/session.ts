import { io } from "next/cache";
import { currentHost, loginHost, logoutHost, requireHost } from "@/lib/services/auth";
import { BookingError } from "@/lib/services/bookings";

// The one place the host id comes from. io() first: the services read the clock (default `now`), which must stay out of prerendered shells.

/** Server Actions only: sets the session cookie. False for a wrong email or password. */
export async function signIn(email: string, password: string): Promise<boolean> {
  try {
    await loginHost(email, password);
    return true;
  } catch (e) {
    if (e instanceof BookingError && e.code === "FORBIDDEN") return false;
    throw e;
  }
}

/** Server Actions only. */
export const signOut = (): Promise<void> => logoutHost();

export async function currentHostId(): Promise<string | null> {
  await io();
  return (await currentHost())?.id ?? null;
}

export async function requireHostId(): Promise<string> {
  await io();
  return (await requireHost()).id;
}
