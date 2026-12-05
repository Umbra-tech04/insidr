// Setup for the "db" Vitest project: each test file gets its own throwaway SQLite file
// with the migrations applied (migrate deploy, never reset), so dev.db is never touched.
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeEach } from "vitest";

const dbFile = path.resolve("tmp", `test-${randomUUID()}.db`);
mkdirSync(path.dirname(dbFile), { recursive: true });
const url = `file:${dbFile.replace(/\\/g, "/")}`;

// Must be set before src/lib/db.ts is imported: it reads DATABASE_URL once (dotenv does not override it).
process.env.DATABASE_URL = url;
execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });

const { prisma } = await import("@/lib/db");

beforeEach(async () => {
  // Children before parents, so foreign keys never block the cleanup.
  await prisma.$transaction([
    prisma.review.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.slot.deleteMany(),
    prisma.stop.deleteMany(),
    prisma.program.deleteMany(),
    prisma.subscriptionPeriod.deleteMany(),
    prisma.hostLocation.deleteMany(),
    prisma.verification.deleteMany(),
    prisma.session.deleteMany(),
    prisma.host.deleteMany(),
    prisma.location.deleteMany(),
    prisma.devMail.deleteMany(),
  ]);
});

afterAll(async () => {
  await prisma.$disconnect();
  // db.ts caches the client on globalThis; a reused worker must not get this closed client.
  delete (globalThis as { prisma?: unknown }).prisma;
  for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(dbFile + suffix, { force: true });
});
