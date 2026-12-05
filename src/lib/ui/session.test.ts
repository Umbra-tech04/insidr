// A db test, though it lives outside the "db" project's globs: importing setupDb first gives it its own migrated tmp db.
import "@/test/setupDb";
import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hostIdForToken, openSession } from "./session";

async function host() {
  return prisma.host.create({
    data: { email: "mila@example.com", name: "Mila", passwordHash: await bcrypt.hash("demo1234", 4) },
  });
}

describe("openSession", () => {
  it("creates a session row for the right password", async () => {
    const h = await host();
    const session = await openSession("mila@example.com", "demo1234");
    expect(session).not.toBeNull();
    const row = await prisma.session.findUniqueOrThrow({ where: { token: session!.token } });
    expect(row.hostId).toBe(h.id);
    expect(row.expiresAt.getTime()).toBeGreaterThan(Date.now() + 6 * 24 * 60 * 60 * 1000);
    expect(await hostIdForToken(session!.token)).toBe(h.id);
  });

  it("ignores case and spaces around the email", async () => {
    await host();
    expect(await openSession("  Mila@Example.com ", "demo1234")).not.toBeNull();
  });

  it.each([
    ["a wrong password", "mila@example.com", "nope1234"],
    ["an unknown email", "nobody@example.com", "demo1234"],
  ])("returns null and creates no session for %s", async (_, email, password) => {
    await host();
    expect(await openSession(email, password)).toBeNull();
    expect(await prisma.session.count()).toBe(0);
  });
});

describe("hostIdForToken", () => {
  it("returns null for an expired or unknown token", async () => {
    const h = await host();
    await prisma.session.create({ data: { token: "old", hostId: h.id, expiresAt: new Date(Date.now() - 1000) } });
    expect(await hostIdForToken("old")).toBeNull();
    expect(await hostIdForToken("missing")).toBeNull();
  });
});
