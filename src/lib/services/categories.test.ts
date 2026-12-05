import { describe, expect, it } from "vitest";
import { createHost, createProgram } from "@/test/fixtures";
import { prisma } from "@/lib/db";
import { BookingError } from "./bookingCore";
import { categoryUse, createCategory, deleteCategory, listCategories, updateCategory } from "./categories";
import { createProgram as createProgramService } from "./programs";

const code = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof BookingError ? e.code : e));

describe("categories", () => {
  it("starts with the nine built-in categories, in order, each with its photo", async () => {
    const list = await listCategories();
    expect(list.map((c) => c.slug)).toEqual(["food", "nightlife", "history", "nature", "hidden-gems", "art-music", "wine", "sport", "family-roots"]);
    expect(list[4]).toEqual({ slug: "hidden-gems", label: "Hidden gems", photoUrl: "/categories/hidden-gems.jpg" });
  });

  it("adds a category at the end, with a slug made from the name", async () => {
    expect(await createCategory({ label: "  Arts &  Crafts " })).toEqual({ slug: "arts-crafts", label: "Arts & Crafts", photoUrl: null });
    expect((await listCategories()).at(-1)?.slug).toBe("arts-crafts");
  });

  it("refuses an empty, too long or duplicate name and a photo that is not our file", async () => {
    expect(await code(createCategory({ label: "   " }))).toBe("INVALID_INPUT");
    expect(await code(createCategory({ label: "!!!" }))).toBe("INVALID_INPUT");
    expect(await code(createCategory({ label: "x".repeat(31) }))).toBe("INVALID_INPUT");
    expect(await code(createCategory({ label: "FOOD" }))).toBe("INVALID_INPUT");
    expect(await code(createCategory({ label: "Crafts", photoUrl: "https://example.com/a.jpg" }))).toBe("INVALID_INPUT");
    expect(await code(createCategory({ label: "Crafts", photoUrl: "/uploads/../.env" }))).toBe("INVALID_INPUT");
  });

  it("renames and changes the photo without touching the slug", async () => {
    await updateCategory("wine", { label: "Wine and rakija", photoUrl: "/uploads/categories/abc-1.webp" });
    expect((await listCategories()).find((c) => c.slug === "wine")).toEqual({
      slug: "wine", label: "Wine and rakija", photoUrl: "/uploads/categories/abc-1.webp",
    });
    await updateCategory("wine", { photoUrl: null });
    expect((await listCategories()).find((c) => c.slug === "wine")?.photoUrl).toBeNull();
    expect(await code(updateCategory("nope", { label: "X" }))).toBe("NOT_FOUND");
    // A second category with the same name would look like a duplicate bubble; a category's own name may change case.
    expect(await code(updateCategory("food", { label: "  NATURE " }))).toBe("INVALID_INPUT");
    await updateCategory("food", { label: "FOOD" });
    await updateCategory("food", { label: "Food" });
  });

  it("deletes only a category no tour uses", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    await prisma.$transaction((tx) => tx.program.update({ where: { id: program.id }, data: { tags: "food,wine" } }));

    expect(Object.fromEntries(await categoryUse())).toEqual({ food: 1, wine: 1 });
    expect(await code(deleteCategory("wine"))).toBe("BAD_STATE");
    await deleteCategory("sport");
    expect((await listCategories()).map((c) => c.slug)).not.toContain("sport");
    expect(await code(deleteCategory("sport"))).toBe("NOT_FOUND");
  });

  it("lets a host put a tour in a category the admin added, and in no unknown one", async () => {
    const host = await createHost();
    const { locationId } = await createProgram(host.id);
    await prisma.$transaction((tx) => tx.hostLocation.create({ data: { hostId: host.id, locationId } }));
    const input = {
      locationId, title: "Pottery afternoon", description: "", priceEur: 10, priceMode: "PER_PERSON" as const,
      groupType: "OPEN" as const, maxGuests: 4, durationMinutes: 60, meetingPoint: "Square", stops: [],
    };
    expect(await code(createProgramService(host.id, { ...input, tags: ["crafts"] }))).toBe("INVALID_INPUT");
    await createCategory({ label: "Crafts" });
    const id = await createProgramService(host.id, { ...input, tags: ["crafts", "food"] });
    expect((await prisma.program.findUnique({ where: { id } }))?.tags).toBe("crafts,food");
  });
});