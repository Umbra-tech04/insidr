import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

// Tests that need a database run in the "db" project, each file against its own migrated tmp/test-*.db.
const DB_TESTS = ["src/lib/services/**/*.test.ts", "src/test/**/*.test.ts", "prisma/**/*.test.ts"];

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.ts"],
          exclude: [...configDefaults.exclude, ...DB_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: "db",
          include: DB_TESTS,
          setupFiles: ["src/test/setupDb.ts"],
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
