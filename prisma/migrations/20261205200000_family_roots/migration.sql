-- Family-roots visits are an interest on the home search now, not a second search page.
-- OR IGNORE: an admin may already have added the category by hand.
INSERT OR IGNORE INTO "Category" ("slug", "label", "photoUrl", "order") VALUES
  ('family-roots', 'Family roots', '/categories/family-roots.jpg', 9);
