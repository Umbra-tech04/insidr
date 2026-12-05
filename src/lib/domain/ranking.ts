import type { Plan } from "./plans";
import type { Tag } from "./tags";

export type RankInput = {
  id: string;
  tags: Tag[];
  plan: Plan;
  verified: boolean;
  avgRating: number | null;
};

const MAX_FEATURED = 2;

function countMatches(tags: Tag[], selected: ReadonlySet<Tag>): number {
  return new Set(tags.filter((tag) => selected.has(tag))).size;
}

function scoreWithMatches(item: RankInput, matches: number): number {
  return 3 * matches + (item.verified ? 2 : 0) + (item.avgRating ?? 0);
}

export function organicScore(item: RankInput, selected: Tag[]): number {
  return scoreWithMatches(item, countMatches(item.tags, new Set(selected)));
}

/**
 * Splits programs into at most two featured PRO programs and an organic list.
 * Duplicate ids are dropped (first occurrence wins). With selected tags, programs with no
 * matching tag are excluded; with no selected tags every program matches. Both lists are
 * sorted by organic score descending; equal scores keep their input order.
 */
export function rankPrograms(items: RankInput[], selected: Tag[]): { featured: RankInput[]; organic: RankInput[] } {
  const selectedTags = new Set(selected);
  const seenIds = new Set<string>();
  const ranked: { item: RankInput; score: number }[] = [];

  for (const item of items) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);

    const matches = countMatches(item.tags, selectedTags);
    if (selectedTags.size > 0 && matches === 0) continue;
    ranked.push({ item, score: scoreWithMatches(item, matches) });
  }

  ranked.sort((a, b) => b.score - a.score);

  const featured: RankInput[] = [];
  const organic: RankInput[] = [];

  for (const { item } of ranked) {
    const list = item.plan === "PRO" && featured.length < MAX_FEATURED ? featured : organic;
    list.push(item);
  }

  return { featured, organic };
}
