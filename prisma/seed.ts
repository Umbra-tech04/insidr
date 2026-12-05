// Demo data runner for npm run setup. The content lives in seedContent.ts (idempotent, no reset).
import path from "node:path";
import { prisma } from "../src/lib/db";
import { UPLOAD_DIR } from "../src/lib/services/verification";
import { ensureDemoDocuments, seedDemo } from "./demoSeed";

seedDemo(prisma)
  .then(async (links) => {
    await ensureDemoDocuments(path.resolve(process.env.UPLOAD_DIR || UPLOAD_DIR));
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
