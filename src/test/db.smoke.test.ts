import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";

// Guards the db test project setup (src/test/setupDb.ts): every db test file
// must run against its own throwaway, migrated SQLite file, never dev.db.
const TEST_DB = /\/tmp\/test-[0-9a-f-]{36}\.db$/;

// Asserted first in every test, so nothing is written unless the connection is the isolated file.
async function expectIsolatedDb() {
  const [main] = await prisma.$queryRawUnsafe<{ file: string }[]>("PRAGMA database_list");
  expect(main.file.replace(/\\/g, "/")).toMatch(TEST_DB);
}

describe("db test setup", () => {
  it("points DATABASE_URL at an isolated tmp/test-*.db file", () => {
    expect(process.env.DATABASE_URL).toMatch(TEST_DB);
  });

  it("connects to that file with the migrations applied", async () => {
    await expectIsolatedDb();
    const rows = await prisma.$queryRawUnsafe<{ migration_name: string }[]>(
      'SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL',
    );
    expect(rows.map((r) => r.migration_name)).toContain("20261205114256_init");
    await prisma.devMail.create({ data: { to: "a@example.com", subject: "s", body: "b" } });
    expect(await prisma.devMail.count()).toBe(1);
  });

  it("starts every test with empty tables", async () => {
    await expectIsolatedDb();
    expect(await prisma.devMail.count()).toBe(0);
  });
});
