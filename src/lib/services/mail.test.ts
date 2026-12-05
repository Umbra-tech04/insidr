import { describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import { sendMail, type MailDb } from "./mail";

describe("sendMail", () => {
  it("stores the message as a DevMail row", async () => {
    await sendMail("guest@example.com", "Confirm your booking request", "Body text", "/b/abc/confirm");
    const mails = await prisma.devMail.findMany();
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      to: "guest@example.com",
      subject: "Confirm your booking request",
      body: "Body text",
      link: "/b/abc/confirm",
    });
  });

  it("writes through the database client it is given, not the global one", async () => {
    const create = vi.fn().mockResolvedValue({});
    const db = { devMail: { create } } as unknown as MailDb;
    await sendMail("guest@example.com", "Your booking is confirmed", "Body text", "/b/abc", db);
    expect(create).toHaveBeenCalledWith({
      data: { to: "guest@example.com", subject: "Your booking is confirmed", body: "Body text", link: "/b/abc" },
    });
    expect(await prisma.devMail.count()).toBe(0);
  });

  it("stores a null link when none is given", async () => {
    await sendMail("host@example.com", "New booking request", "Body text");
    const mail = await prisma.devMail.findFirstOrThrow();
    expect(mail.link).toBeNull();
  });
});
