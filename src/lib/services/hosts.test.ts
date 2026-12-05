import bcrypt from "bcryptjs";
import examples from "libphonenumber-js/examples.mobile.json";
import { getExampleNumber } from "libphonenumber-js/max";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { TX_OPTIONS } from "./bookingCore";
import { registerHost } from "./hosts";

const DAY_MS = 86_400_000;
const samplePhone = getExampleNumber("RS", examples)!;
const input = {
  email: "  Milena@Example.COM  ",
  password: "a test password",
  name: "Milena",
  locationSlug: "novi-sad",
  languages: ["sr", "en"],
};

function seedLocation() {
  return prisma.$transaction(
    (tx) => tx.location.create({
      data: { slug: input.locationSlug, name: "Novi Sad", kind: "CITY" },
    }),
    TX_OPTIONS,
  );
}

describe("registerHost", () => {
  it("creates a host with normalized contact details, a hashed password, and a linked location", async () => {
    const location = await seedLocation();
    const id = await registerHost({ ...input, phone: samplePhone.formatNational() });
    const host = await prisma.host.findUniqueOrThrow({
      where: { id },
      include: { locations: true, subscriptions: true },
    });

    expect(host).toMatchObject({
      email: "milena@example.com",
      name: input.name,
      phone: samplePhone.number,
      languages: "sr,en",
      isFounder: false,
      locations: [{ locationId: location.id }],
      subscriptions: [],
    });
    expect(await bcrypt.compare(input.password, host.passwordHash)).toBe(true);
  });

  it.each([
    { label: "omitted", phoneFields: {} },
    { label: "blank", phoneFields: { phone: " \t\u00a0" } },
  ])("stores null when the phone field is $label", async ({ phoneFields }) => {
    await seedLocation();
    const id = await registerHost({ ...input, ...phoneFields });
    const host = await prisma.host.findUniqueOrThrow({ where: { id } });

    expect(host.phone).toBeNull();
  });

  it("rejects an invalid phone without creating registration records", async () => {
    await seedLocation();

    await expect(registerHost({
      ...input,
      phone: `${samplePhone.formatInternational()} x123`,
      isFounder: true,
    })).rejects.toMatchObject({
      name: "BookingError",
      code: "INVALID_INPUT",
      message: "Enter a valid phone number, such as 060 123 4567 or +381 60 123 4567.",
    });
    expect(await prisma.host.count()).toBe(0);
    expect(await prisma.hostLocation.count()).toBe(0);
    expect(await prisma.subscriptionPeriod.count()).toBe(0);
  });

  it("rejects an email already registered with different casing", async () => {
    await seedLocation();
    await registerHost(input);

    await expect(registerHost({ ...input, email: "MILENA@example.com" })).rejects.toMatchObject({
      name: "BookingError",
      code: "INVALID_INPUT",
      message: expect.stringMatching(/email already exists/i),
    });
    expect(await prisma.host.count()).toBe(1);
  });

  it("rejects an unknown location without creating a host", async () => {
    await expect(registerHost(input)).rejects.toMatchObject({
      name: "BookingError",
      code: "NOT_FOUND",
    });
    expect(await prisma.host.count()).toBe(0);
  });

  it("creates a free 90-day Standard trial at the founder's signup time", async () => {
    await seedLocation();
    const id = await registerHost({ ...input, isFounder: true });
    const host = await prisma.host.findUniqueOrThrow({
      where: { id },
      include: { subscriptions: true },
    });

    expect(host).toMatchObject({ plan: "STANDARD", isFounder: true });
    expect(host.subscriptions).toMatchObject([{
      plan: "STANDARD",
      pricePaid: 0,
      isFounder: true,
      startsAt: host.createdAt,
      endsAt: new Date(host.createdAt.getTime() + 90 * DAY_MS),
    }]);
  });

  it("saves known languages once each, in the order given", async () => {
    await seedLocation();
    const id = await registerHost({ ...input, languages: ["hu", "en", "hu", "sr", "en"] });

    expect(await prisma.host.findUniqueOrThrow({ where: { id } })).toMatchObject({ languages: "hu,en,sr" });
  });

  it("saves languages beyond the first five that the picker offers", async () => {
    await seedLocation();
    const id = await registerHost({ ...input, languages: ["hu", "hr", "ja", "hr"] });

    expect(await prisma.host.findUniqueOrThrow({ where: { id } })).toMatchObject({ languages: "hu,hr,ja" });
  });

  it.each([
    { languages: ["hu", "xx"], message: /unknown language "xx"/i },
    { languages: ["hu", "<script>"], message: /unknown language "<script>"/i },
    { languages: [], message: /at least one language/i },
  ])("rejects languages $languages without creating a host", async ({ languages, message }) => {
    await seedLocation();

    await expect(registerHost({ ...input, languages })).rejects.toMatchObject({
      name: "BookingError",
      code: "INVALID_INPUT",
      message: expect.stringMatching(message),
    });
    expect(await prisma.host.count()).toBe(0);
  });
});
