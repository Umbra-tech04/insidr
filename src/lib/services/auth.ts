import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Host, Session } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { BookingError, TX_OPTIONS, type Tx } from "./bookingCore";

export const SESSION_COOKIE = "insidr_session";
export const ADMIN_COOKIE = "insidr_admin";
export const SESSION_DAYS = 7;
export const SESSION_TOKEN_BYTES = 32;
export const ADMIN_SESSION_HOURS = 8;
export const HOST_LOGIN_PATH = "/host/login";
export const ADMIN_LOGIN_PATH = "/admin/login";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ADMIN_COOKIE_PATTERN = /^(-?\d+)\.([0-9a-f]{64})$/;
// Match the cost of the stored host password hashes for unknown emails.
const DUMMY_HOST_PASSWORD_HASH = "$2b$10$1WXwKd7rUyqDGw259/FLcuewShWCQkbtWrLdYDmLI53EBXMQhvfdS";

async function setSessionCookie(name: string, value: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

function passwordDigest(password: string): Buffer {
  return createHash("sha256").update(password).digest();
}

function signAdminExpiry(expiry: string, key: Buffer): Buffer {
  return createHmac("sha256", key).update(expiry).digest();
}

export async function loginHost(email: string, password: string, now: Date = new Date()): Promise<Session> {
  const host = await prisma.host.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, passwordHash: true },
  });
  const matches = await bcrypt.compare(password, host?.passwordHash ?? DUMMY_HOST_PASSWORD_HASH);
  if (!host || !matches) throw new BookingError("FORBIDDEN", "Invalid email or password");

  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * DAY_MS);
  const session = await prisma.$transaction(
    (tx: Tx) => tx.session.create({ data: { hostId: host.id, token, expiresAt } }),
    TX_OPTIONS,
  );

  await setSessionCookie(SESSION_COOKIE, session.token, session.expiresAt);
  return session;
}

export async function logoutHost(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.$transaction((tx: Tx) => tx.session.deleteMany({ where: { token } }), TX_OPTIONS);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function currentHost(now: Date = new Date()): Promise<Host | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({ where: { token }, include: { host: true } });
  return session && session.expiresAt > now ? session.host : null;
}

export async function requireHost(now: Date = new Date()): Promise<Host> {
  const host = await currentHost(now);
  if (!host) redirect(HOST_LOGIN_PATH);
  return host;
}

export async function adminLogin(password: string, now: Date = new Date()): Promise<void> {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) throw new BookingError("FORBIDDEN", "Invalid admin password");

  const key = passwordDigest(configuredPassword);
  if (!timingSafeEqual(passwordDigest(password), key)) {
    throw new BookingError("FORBIDDEN", "Invalid admin password");
  }

  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_HOURS * HOUR_MS);
  const expiry = expiresAt.getTime().toString();
  const signature = signAdminExpiry(expiry, key).toString("hex");
  await setSessionCookie(ADMIN_COOKIE, `${expiry}.${signature}`, expiresAt);
}

export async function isAdmin(now: Date = new Date()): Promise<boolean> {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword) return false;

  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  const match = value?.match(ADMIN_COOKIE_PATTERN);
  if (!match) return false;

  const [, expiry, signature] = match;
  const expiresAtMs = Number(expiry);
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= now.getTime()) return false;

  const expected = signAdminExpiry(expiry, passwordDigest(configuredPassword));
  return timingSafeEqual(Buffer.from(signature, "hex"), expected);
}

export async function requireAdmin(now: Date = new Date()): Promise<void> {
  if (!(await isAdmin(now))) redirect(ADMIN_LOGIN_PATH);
}

export async function adminLogout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}
