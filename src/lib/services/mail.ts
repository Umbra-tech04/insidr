// Dev mailbox (B4): no real e-mail is sent, every message is stored as a DevMail row for /dev/mail.
import { prisma } from "@/lib/db";

export async function sendMail(to: string, subject: string, body: string, link?: string): Promise<void> {
  await prisma.devMail.create({ data: { to, subject, body, link: link ?? null } });
}
