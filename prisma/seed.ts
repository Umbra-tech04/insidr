// Demo data. Task B1 fills this from the content in docs/seed-content.json.
import { prisma } from "../src/lib/db";

async function main() {}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
