import bcrypt from "bcryptjs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { NOW } from "@/test/fixtures";
import {
  ADMIN_SESSION_HOURS,
  SESSION_TOKEN_BYTES,
  adminLogin,
  adminLogout,
  currentHost,
  isAdmin,
  loginHost,
  logoutHost,
  requireAdmin,
  requireHost,
} from "./auth";
import { BookingError, TX_OPTIONS } from "./bookingCore";

const HOST_COOKIE = "insidr_session";
const ADMIN_COOKIE = "insidr_admin";
const HOST_EMAIL = "milena@example.com";
const HOST_PASSWORD = "host-test-password";
const ADMIN_PASSWORD = "admin-test-password";
const HOUR_MS = 60 * 60 * 1000;

type Cookie = {
  name: string;
  value: string;
  options?: { httpOnly: boolean; sameSite: string; secure: boolean; path: string; expires: Date };
};

const storedCookies = new Map<string, Cookie>();
const cookieStore = {
  get: (name: string) => storedCookies.get(name),
  set: (name: string, value: string, options?: Cookie["options"]) => {
    storedCookies.set(name, { name, value, options });
  },
  delete: (name: string) => storedCookies.delete(name),
};

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw Object.assign(new Error(`Redirect to ${path}`), { path });
  },
}));

afterEach(() => {
  storedCookies.clear();
  vi.unstubAllEnvs();
});

async function seedHost() {
  const passwordHash = await bcrypt.hash(HOST_PASSWORD, 10);
  return prisma.$transaction(
    (tx) => tx.host.create({ data: { email: HOST_EMAIL, passwordHash, name: "Milena" } }),
    TX_OPTIONS,
  );
}

async function expectForbidden(promise: Promise<unknown>, message: string) {
  const error = await promise.catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(BookingError);
  expect(error).toMatchObject({ code: "FORBIDDEN", message });
}

describe("host authentication", () => {
  it("normalizes the email, creates a seven-day session, and resolves the host", async () => {
    const host = await seedHost();
    const session = await loginHost("  MILENA@Example.com  ", HOST_PASSWORD, NOW);
    const expiresAt = new Date(NOW.getTime() + 7 * 24 * HOUR_MS);

    expect(session).toMatchObject({ hostId: host.id, expiresAt });
    expect(Buffer.from(session.token, "base64url")).toHaveLength(SESSION_TOKEN_BYTES);
    expect(await prisma.session.findUnique({ where: { token: session.token } })).toEqual(session);
    expect(cookieStore.get(HOST_COOKIE)).toMatchObject({
      value: session.token,
      options: { httpOnly: true, sameSite: "lax", secure: false, path: "/", expires: expiresAt },
    });
    await expect(currentHost(NOW)).resolves.toEqual(host);
    await expect(requireHost(NOW)).resolves.toEqual(host);
  });

  it("rejects an incorrect password and an unknown email with the same error", async () => {
    await seedHost();

    await expectForbidden(loginHost(HOST_EMAIL, "wrong", NOW), "Invalid email or password");
    await expectForbidden(loginHost("unknown@example.com", HOST_PASSWORD, NOW), "Invalid email or password");

    expect(await prisma.session.count()).toBe(0);
    expect(cookieStore.get(HOST_COOKIE)).toBeUndefined();
  });

  it("rejects a session at its expiration time", async () => {
    await seedHost();
    const session = await loginHost(HOST_EMAIL, HOST_PASSWORD, NOW);

    await expect(currentHost(session.expiresAt)).resolves.toBeNull();
    await expect(requireHost(session.expiresAt)).rejects.toMatchObject({ path: "/host/login" });
  });

  it("deletes the session row and cookie on logout", async () => {
    await seedHost();
    const session = await loginHost(HOST_EMAIL, HOST_PASSWORD, NOW);

    await logoutHost();

    expect(await prisma.session.findUnique({ where: { id: session.id } })).toBeNull();
    expect(cookieStore.get(HOST_COOKIE)).toBeUndefined();
  });

  it("handles a session cookie whose row is gone", async () => {
    cookieStore.set(HOST_COOKIE, "deleted-token");

    await expect(currentHost(NOW)).resolves.toBeNull();
    await logoutHost();
    expect(cookieStore.get(HOST_COOKIE)).toBeUndefined();
  });

  it("handles an absent cookie and redirects when a host is required", async () => {
    await expect(currentHost(NOW)).resolves.toBeNull();
    await expect(requireHost(NOW)).rejects.toMatchObject({ path: "/host/login" });
    await expect(logoutHost()).resolves.toBeUndefined();
  });
});

describe("admin authentication", () => {
  it.each([
    { label: "incorrect", configured: ADMIN_PASSWORD, supplied: "wrong" },
    { label: "missing configuration", configured: undefined, supplied: "" },
    { label: "empty configuration", configured: "", supplied: "" },
  ])("rejects $label credentials with the same error", async ({ configured, supplied }) => {
    vi.stubEnv("ADMIN_PASSWORD", configured);

    await expectForbidden(adminLogin(supplied, NOW), "Invalid admin password");
    expect(cookieStore.get(ADMIN_COOKIE)).toBeUndefined();
  });

  it("sets a signed, secure cookie in production and clears it on logout", async () => {
    vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);
    vi.stubEnv("NODE_ENV", "production");

    await adminLogin(ADMIN_PASSWORD, NOW);

    const expires = new Date(NOW.getTime() + ADMIN_SESSION_HOURS * HOUR_MS);
    expect(cookieStore.get(ADMIN_COOKIE)).toMatchObject({
      value: expect.any(String),
      options: { httpOnly: true, sameSite: "lax", secure: true, path: "/", expires },
    });
    await expect(isAdmin(NOW)).resolves.toBe(true);
    await expect(requireAdmin(NOW)).resolves.toBeUndefined();

    await adminLogout();

    expect(cookieStore.get(ADMIN_COOKIE)).toBeUndefined();
    await expect(isAdmin(NOW)).resolves.toBe(false);
  });

  it.each(["1", "1234.abc", "1234.invalid.signature", `invalid.${"a".repeat(64)}`])(
    "rejects the malformed cookie %s",
    async (value) => {
      vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);
      cookieStore.set(ADMIN_COOKIE, value);

      await expect(isAdmin(NOW)).resolves.toBe(false);
    },
  );

  it("rejects a tampered signature", async () => {
    vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);
    await adminLogin(ADMIN_PASSWORD, NOW);
    const cookie = cookieStore.get(ADMIN_COOKIE)!;
    const lastChar = cookie.value.at(-1);
    cookieStore.set(ADMIN_COOKIE, cookie.value.slice(0, -1) + (lastChar === "a" ? "b" : "a"));

    await expect(isAdmin(NOW)).resolves.toBe(false);
  });

  it("rejects a correctly signed cookie at its expiration time", async () => {
    vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);
    await adminLogin(ADMIN_PASSWORD, NOW);
    const expiresAt = new Date(NOW.getTime() + ADMIN_SESSION_HOURS * HOUR_MS);

    await expect(isAdmin(new Date(expiresAt.getTime() - 1))).resolves.toBe(true);
    await expect(isAdmin(expiresAt)).resolves.toBe(false);
  });

  it("rejects a correctly signed cookie when configuration is cleared", async () => {
    vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);
    await adminLogin(ADMIN_PASSWORD, NOW);
    vi.stubEnv("ADMIN_PASSWORD", "");

    await expect(isAdmin(NOW)).resolves.toBe(false);
  });

  it("redirects to the admin login without valid authentication", async () => {
    vi.stubEnv("ADMIN_PASSWORD", ADMIN_PASSWORD);

    await expect(requireAdmin(NOW)).rejects.toMatchObject({ path: "/admin/login" });
  });
});
