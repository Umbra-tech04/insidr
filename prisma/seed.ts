// Demo data runner for npm run setup. The content lives in seedContent.ts (idempotent, no reset).
import { prisma } from "../src/lib/db";
import { seedDemo } from "./demoSeed";

seedDemo(prisma)
  .then(async (links) => {
    console.log("Demo data ready. Host logins: demo@insidr.app / demo1234, host2@insidr.app / demo1234");
    console.log(`Past booking to review (tourist): ${links.pastBooking}`);
    console.log(`Pending request (tourist):        ${links.pendingRequest}`);
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
