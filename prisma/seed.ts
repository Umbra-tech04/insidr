// Demo data runner for npm run setup. The content lives in demoSeed.ts (idempotent, no reset).
import { prisma } from "../src/lib/db";
import { seedDemo } from "./demoSeed";

seedDemo(prisma)
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
