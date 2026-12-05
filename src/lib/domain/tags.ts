/** An interest slug. The list lives in the Category table (services/categories.ts), so the admin can add more. */
export type Tag = string;

// The eight slugs the category migration creates. The seed test checks the seeded tours against them.
export const TAGS = ["food", "nightlife", "history", "nature", "hidden-gems", "art-music", "wine", "sport"] as const;
export const isTag = (value: string): value is Tag => TAGS.some((tag) => tag === value);

export const MAX_CATEGORY_LABEL = 30;

/** "Arts & Crafts" → "arts-crafts". Empty when the label has no letter or digit. */
export function categorySlug(label: string): string {
  return label
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** A category photo is a file of ours: one shipped in public/categories or one the admin uploaded. */
export function isCategoryPhoto(url: string): boolean {
  return /^\/(categories|uploads)\/[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*\.(jpg|jpeg|png|webp)$/.test(url);
}