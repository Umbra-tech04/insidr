import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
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
export const ADMIN_KEY_SALT = "insidr-admin-cookie-v1";
export const ADMIN_KEY_SCRYPT_N = 2 ** 15;
export const ADMIN_PASSWORD_PLACEHOLDER = "change-me";
export const HOST_LOGIN_PATH = "/host/login";
export const ADMIN_LOGIN_PATH = "/admin/login";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ADMIN_COOKIE_PATTERN = /^(-?\d+)\.([0-9a-f]{64})$/;
const ADMIN_KEY_SCRYPT_MAXMEM = 64 * 1024 * 1024;
// Match the cost of the stored host password hashes for unknown emails.
const DUMMY_HOST_PASSWORD_HASH = "$2b$10$1WXwKd7rUyqDGw259/FLcuewShWCQkbtWrLdYDmLI53EBXMQhvfdS";

const adminSigningKeys = new Map<string, Buffer>();
let warnedAboutAdminPassword = false;

function setSessionCookie(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  name: string,
  value: string,
  expiresAt: Date,
): void {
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

function configuredAdminPassword(): string | undefined {
  const password = process.env.ADMIN_PASSWORD;
  if (password && password !== ADMIN_PASSWORD_PLACEHOLDER) return password;

  if (!warnedAboutAdminPassword) {
    warnedAboutAdminPassword = true;
    console.warn("ADMIN_PASSWORD must be set to a real value.");
  }
}

function adminSigningKey(password: string): Buffer {
  let key = adminSigningKeys.get(password);
  if (!key) {
    key = scryptSync(password, ADMIN_KEY_SALT, 32, {
      N: ADMIN_KEY_SCRYPT_N,
      r: 8,
      p: 1,
      maxmem: ADMIN_KEY_SCRYPT_MAXMEM,
    });
    adminSigningKeys.set(password, key);
  }
  return key;
}

function signAdminExpiry(expiry: string, key: Buffer): Buffer {
  return createHmac("sha256", key).update(expiry).digest();
}

/** Call only from a Server Action or Route Handler because this function sets a cookie. */
export async function loginHost(email: string, password: string, now: Date = new Date()): Promise<Session> {
  const host = await prisma.host.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, passwordHash: true },
  });
  const matches = await bcrypt.compare(password, host?.passwordHash ?? DUMMY_HOST_PASSWORD_HASH);
  if (!host || !matches) throw new BookingError("FORBIDDEN", "Invalid email or password");

  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * DAY_MS);
  const cookieStore = await cookies();

  return prisma.$transaction(async (tx: Tx) => {
    const session = await tx.session.create({ data: { hostId: host.id, token, expiresAt } });
    setSessionCookie(cookieStore, SESSION_COOKIE, session.token, session.expiresAt);
    return session;
  }, TX_OPTIONS);
}

/** Call only from a Server Action or Route Handler because this function deletes a cookie. */
export async function logoutHost(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  await prisma.$transaction(async (tx: Tx) => {
    if (token) await tx.session.deleteMany({ where: { token } });
    cookieStore.delete(SESSION_COOKIE);
  }, TX_OPTIONS);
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

/** Call only from a Server Action or Route Handler because this function sets a cookie. */
export async function adminLogin(password: string, now: Date = new Date()): Promise<void> {
  const configuredPassword = configuredAdminPassword();
  if (!configuredPassword || !timingSafeEqual(passwordDigest(password), passwordDigest(configuredPassword))) {
    throw new BookingError("FORBIDDEN", "Invalid admin password");
  }

  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_HOURS * HOUR_MS);
  const expiry = expiresAt.getTime().toString();
  const signature = signAdminExpiry(expiry, adminSigningKey(configuredPassword)).toString("hex");
  const cookieStore = await cookies();
  setSessionCookie(cookieStore, ADMIN_COOKIE, `${expiry}.${signature}`, expiresAt);
}

export async function isAdmin(now: Date = new Date()): Promise<boolean> {
  const configuredPassword = configuredAdminPassword();
  if (!configuredPassword) return false;

  const value = (await cookies()).get(ADMIN_COOKIE)?.value;
  const match = value?.match(ADMIN_COOKIE_PATTERN);
  if (!match) return false;

  const [, expiry, signature] = match;
  const expiresAtMs = Number(expiry);
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= now.getTime()) return false;

  const expected = signAdminExpiry(expiry, adminSigningKey(configuredPassword));
  return timingSafeEqual(Buffer.from(signature, "hex"), expected);
}

export async function requireAdmin(now: Date = new Date()): Promise<void> {
  if (!(await isAdmin(now))) redirect(ADMIN_LOGIN_PATH);
}

/** Call only from a Server Action or Route Handler because this function deletes a cookie. */
export async function adminLogout(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}
