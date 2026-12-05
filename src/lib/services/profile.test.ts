import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { BookingError } from "./bookingCore";
import { updateHostProfile } from "./profile";

const profile = {
  tagline: " Meet me at the market. ",
  answers: [" The river. ", " ", " The people. "],
  photoUrls: [" /uploads/market.jpg ", "https://example.com/river.jpg"],
};

function createHost(languages = "") {
  return prisma.$transaction((tx) => tx.host.create({
    data: { email: "profile@example.com", name: "Profile Host", passwordHash: "test-hash", languages },
  }));
}

function readHost(id: string) {
  return prisma.host.findUniqueOrThrow({
    where: { id },
    include: { photos: { orderBy: { order: "asc" } } },
  });
}

describe("updateHostProfile", () => {
  it("persists normalized text, replaces photos in input order and tracks the first photo", async () => {
    const { id } = await createHost();
    await updateHostProfile(id, profile);
    const initial = await readHost(id);
    expect(initial).toMatchObject({
      tagline: "Meet me at the market.",
      photoUrl: "/uploads/market.jpg",
      photos: [
        { url: "/uploads/market.jpg", order: 0 },
        { url: "https://example.com/river.jpg", order: 1 },
      ],
    });
    expect(JSON.parse(initial.answers)).toEqual(["The river.", "", "The people."]);

    await updateHostProfile(id, {
      tagline: " By the river. ",
      answers: [" The paths. "],
      photoUrls: ["/uploads/bridge.jpg", "/uploads/bank.jpg"],
    });
    const updated = await readHost(id);
    expect(updated).toMatchObject({
      tagline: "By the river.",
      photoUrl: "/uploads/bridge.jpg",
      photos: [
        { url: "/uploads/bridge.jpg", order: 0 },
        { url: "/uploads/bank.jpg", order: 1 },
      ],
    });
    expect(JSON.parse(updated.answers)).toEqual(["The paths.", "", ""]);
  });

  it("clears the gallery and single photo together", async () => {
    const { id } = await createHost();
    await updateHostProfile(id, profile);
    await updateHostProfile(id, { ...profile, photoUrls: [] });

    expect(await readHost(id)).toMatchObject({ photoUrl: null, photos: [] });
  });

  it("returns NOT_FOUND for an unknown host", async () => {
    const update = updateHostProfile("unknown-host", profile);
    await expect(update).rejects.toBeInstanceOf(BookingError);
    await expect(update).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("returns INVALID_INPUT without changing saved text or photo rows", async () => {
    const { id } = await createHost();
    await updateHostProfile(id, profile);
    const previous = await readHost(id);
    const update = updateHostProfile(id, {
      tagline: "A new tagline",
      answers: ["A new answer"],
      photoUrls: ["/uploads/valid.jpg", "invalid"],
    });

    await expect(update).rejects.toBeInstanceOf(BookingError);
    await expect(update).rejects.toMatchObject({ code: "INVALID_INPUT", message: expect.stringMatching(/photo.*url/i) });
    expect(await readHost(id)).toEqual(previous);
  });

  it("saves known languages once each, in the order given", async () => {
    const { id } = await createHost("hu");
    await updateHostProfile(id, { ...profile, languages: ["de", "en", "de", "sr"] });

    expect(await readHost(id)).toMatchObject({ languages: "de,en,sr" });
  });

  it("saves languages beyond the first five that the picker offers", async () => {
    const { id } = await createHost("hu");
    await updateHostProfile(id, { ...profile, languages: ["hu", "hr", "ja", "hu"] });

    expect(await readHost(id)).toMatchObject({ languages: "hu,hr,ja" });
  });

  it("keeps the saved languages when the update leaves them out", async () => {
    const { id } = await createHost("hu,en,sr");
    await updateHostProfile(id, profile);

    expect(await readHost(id)).toMatchObject({ languages: "hu,en,sr", tagline: "Meet me at the market." });
  });

  it.each(["xx", "<script>"])("returns INVALID_INPUT for the unknown language %s without changing the profile", async (code) => {
    const { id } = await createHost("hu,en");
    await updateHostProfile(id, profile);
    const previous = await readHost(id);
    const update = updateHostProfile(id, { ...profile, tagline: "A new tagline", languages: ["en", code] });

    await expect(update).rejects.toBeInstanceOf(BookingError);
    await expect(update).rejects.toMatchObject({ code: "INVALID_INPUT", message: `Unknown language "${code}". Pick a language from the list.` });
    expect(await readHost(id)).toEqual(previous);
  });
});
