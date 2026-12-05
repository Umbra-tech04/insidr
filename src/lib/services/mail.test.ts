import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { sendMail } from "./mail";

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

  it("stores a null link when none is given", async () => {
    await sendMail("host@example.com", "New booking request", "Body text");
    const mail = await prisma.devMail.findFirstOrThrow();
    expect(mail.link).toBeNull();
  });
});
