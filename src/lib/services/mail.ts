// Dev mailbox (B4): no real e-mail is sent, every message is stored as a DevMail row for /dev/mail.
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

/** The global client or a transaction client: pass `tx` so the mail commits or rolls back with the state change. */
export type MailDb = Pick<Prisma.TransactionClient, "devMail">;

export async function sendMail(
  to: string,
  subject: string,
  body: string,
  link?: string,
  db: MailDb = prisma,
): Promise<void> {
  await db.devMail.create({ data: { to, subject, body, link: link ?? null } });
}
