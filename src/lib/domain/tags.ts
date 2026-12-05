export const TAGS = [
  "food",
  "nightlife",
  "history",
  "nature",
  "hidden-gems",
  "art-music",
  "wine",
  "sport",
] as const;

export type Tag = typeof TAGS[number];

export function isTag(value: string): value is Tag {
  return TAGS.some((tag) => tag === value);
}
