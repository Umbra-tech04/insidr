// Interest categories (the home page bubbles and the tags of a tour). Call the write functions only after requireAdmin.
// Every write runs in prisma.$transaction (see AGENTS.md "Database rule").
import { prisma } from "@/lib/db";
import { categorySlug, isCategoryPhoto, MAX_CATEGORY_LABEL } from "@/lib/domain/tags";
import { BookingError, TX_OPTIONS, type Tx } from "./bookingCore";

export type CategoryView = { slug: string; label: string; photoUrl: string | null };

const select = { slug: true, label: true, photoUrl: true } as const;

export function listCategories(tx: Pick<Tx, "category"> = prisma): Promise<CategoryView[]> {
  return tx.category.findMany({ orderBy: [{ order: "asc" }, { slug: "asc" }], select });
}

function cleanLabel(label: string): string {
  const clean = label.replace(/\s+/g, " ").trim();
  if (!clean || clean.length > MAX_CATEGORY_LABEL) {
    throw new BookingError("INVALID_INPUT", `Give the category a name of at most ${MAX_CATEGORY_LABEL} characters.`);
  }
  return clean;
}

function cleanPhoto(photoUrl: string | null): string | null {
  if (photoUrl !== null && !isCategoryPhoto(photoUrl)) {
    throw new BookingError("INVALID_INPUT", "The photo must be an uploaded image file.");
  }
  return photoUrl;
}

export async function createCategory(input: { label: string; photoUrl?: string | null }): Promise<CategoryView> {
  const label = cleanLabel(input.label);
  const slug = categorySlug(label);
  if (!slug) throw new BookingError("INVALID_INPUT", "The category name needs at least one letter or digit.");
  const photoUrl = cleanPhoto(input.photoUrl ?? null);
  return prisma.$transaction(async (tx) => {
    if (await tx.category.findUnique({ where: { slug }, select: { slug: true } })) {
      throw new BookingError("INVALID_INPUT", "There is already a category with this name.");
    }
    const last = await tx.category.aggregate({ _max: { order: true } });
    return tx.category.create({ data: { slug, label, photoUrl, order: (last._max.order ?? 0) + 1 }, select });
  }, TX_OPTIONS);
}

/** Changes the name and/or the photo. The slug stays, so tours keep their category. */
export async function updateCategory(slug: string, input: { label?: string; photoUrl?: string | null }): Promise<void> {
  const data = {
    ...(input.label !== undefined ? { label: cleanLabel(input.label) } : {}),
    ...(input.photoUrl !== undefined ? { photoUrl: cleanPhoto(input.photoUrl) } : {}),
  };
  await prisma.$transaction(async (tx) => {
    if (!(await tx.category.findUnique({ where: { slug }, select: { slug: true } }))) {
      throw new BookingError("NOT_FOUND", "Category not found.");
    }
    if (data.label !== undefined) {
      const taken = data.label.toLowerCase();
      const others = await tx.category.findMany({ where: { slug: { not: slug } }, select: { label: true } });
      if (others.some((o) => o.label.toLowerCase() === taken)) {
        throw new BookingError("INVALID_INPUT", "There is already a category with this name.");
      }
    }
    await tx.category.update({ where: { slug }, data });
  }, TX_OPTIONS);
}

/** How many tours carry each category. */
export async function categoryUse(tx: Pick<Tx, "program"> = prisma): Promise<Map<string, number>> {
  const use = new Map<string, number>();
  for (const { tags } of await tx.program.findMany({ select: { tags: true } })) {
    for (const tag of new Set(tags.split(",").map((t) => t.trim()).filter(Boolean))) use.set(tag, (use.get(tag) ?? 0) + 1);
  }
  return use;
}

export async function deleteCategory(slug: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (!(await tx.category.findUnique({ where: { slug }, select: { slug: true } }))) {
      throw new BookingError("NOT_FOUND", "Category not found.");
    }
    const tours = (await categoryUse(tx)).get(slug) ?? 0;
    if (tours > 0) throw new BookingError("BAD_STATE", `${tours} ${tours === 1 ? "tour uses" : "tours use"} this category.`);
    await tx.category.delete({ where: { slug } });
  }, TX_OPTIONS);
}