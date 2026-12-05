import { HOST_PHOTO_CREDITS } from "./hostPhotoCredits";

// The built-in category photos (public/categories) are square crops of seeded host photos, so they carry those credits.
const SOURCES: { slug: string; category: string; from: string }[] = [
  { slug: "food", category: "Food", from: "/hosts/mila-kovacevic/1.jpg" },
  { slug: "nightlife", category: "Nightlife", from: "/hosts/luka-djordjevic/2.jpg" },
  { slug: "history", category: "History", from: "/hosts/nikola-varga/1.jpg" },
  { slug: "nature", category: "Nature", from: "/hosts/ivana-saric/1.jpg" },
  { slug: "hidden-gems", category: "Hidden gems", from: "/hosts/nikola-varga/3.jpg" },
  { slug: "art-music", category: "Art and music", from: "/hosts/ana-lukic/2.jpg" },
  { slug: "wine", category: "Wine", from: "/hosts/stevan-radic/3.jpg" },
  { slug: "sport", category: "Sport", from: "/hosts/ana-lukic/1.jpg" },
];

export const CATEGORY_PHOTO_CREDITS = SOURCES.map(({ slug, category, from }) => {
  const c = HOST_PHOTO_CREDITS.find((h) => h.file === from);
  if (!c) throw new Error(`No credit for ${from}`);
  return { slug, category, file: `/categories/${slug}.jpg`, subject: c.subject, title: c.title, author: c.author, licence: c.licence, url: c.url };
});
