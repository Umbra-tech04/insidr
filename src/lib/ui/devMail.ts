import { prisma } from "@/lib/db";

/** The demo mailbox: newest first. Read only; there is no service for it. */
export const listDevMail = () => prisma.devMail.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
