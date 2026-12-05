-- CreateTable
CREATE TABLE "Category" (
    "slug" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "photoUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0
);

-- The eight interests the site started with. Their photos ship in public/categories.
INSERT INTO "Category" ("slug", "label", "photoUrl", "order") VALUES
  ('food', 'Food', '/categories/food.jpg', 1),
  ('nightlife', 'Nightlife', '/categories/nightlife.jpg', 2),
  ('history', 'History', '/categories/history.jpg', 3),
  ('nature', 'Nature', '/categories/nature.jpg', 4),
  ('hidden-gems', 'Hidden gems', '/categories/hidden-gems.jpg', 5),
  ('art-music', 'Art and music', '/categories/art-music.jpg', 6),
  ('wine', 'Wine', '/categories/wine.jpg', 7),
  ('sport', 'Sport', '/categories/sport.jpg', 8);