// shortcut: temporary login until the backend's services/auth.ts is merged; then these four functions call it and the database access here goes away
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

const COOKIE = "insidrs_session";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
// Compared against when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("insidrs-no-such-host", 10);

/** Checks the password and stores a new Session row. Null when the email or password is wrong. */
export async function openSession(email: string, password: string): Promise<{ token: string; expiresAt: Date } | null> {
  const host = await prisma.host.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, passwordHash: true },
  });
  const ok = await bcrypt.compare(password, host?.passwordHash ?? DUMMY_HASH);
  if (!host || !ok) return null;
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + WEEK_MS);
  await prisma.$transaction([prisma.session.create({ data: { token, hostId: host.id, expiresAt } })]);
  return { token, expiresAt };
}

export async function hostIdForToken(token: string): Promise<string | null> {
  const session = await prisma.session.findUnique({ where: { token }, select: { hostId: true, expiresAt: true } });
  return session && session.expiresAt > new Date() ? session.hostId : null;
}

/** Server Actions only: sets the session cookie. */
export async function signIn(email: string, password: string): Promise<boolean> {
  const session = await openSession(email, password);
  if (!session) return false;
  (await cookies()).set(COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: session.expiresAt,
  });
  return true;
}

/** Server Actions only. */
export async function signOut(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await prisma.$transaction([prisma.session.deleteMany({ where: { token } })]);
  store.delete(COOKIE);
}

export async function currentHostId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await io(); // the expiry check reads the clock: keep it out of the prerendered shell
  return hostIdForToken(token);
}

export async function requireHostId(): Promise<string> {
  const hostId = await currentHostId();
  if (!hostId) redirect("/host/login");
  return hostId;
}
