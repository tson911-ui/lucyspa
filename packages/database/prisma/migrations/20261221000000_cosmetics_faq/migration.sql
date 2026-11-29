-- The frequently asked questions of the customer site's cosmetics list ("Câu hỏi thường gặp", Owner, 2026-11-01): the same kind of accordion content as the account section (a title, rows with a question and an answer
-- in Vietnamese and English, order, on / off per row and per section), managed in Admin > Website > Shop info and drawn on the cosmetics list only. Additive: one column on the existing one-row table. The DEFAULT is the
-- section OFF and empty: no question is written by a migration, so a deploy publishes nothing; the Owner writes or approves the rows and turns the section on. The API validates every save (both languages for a visible
-- row, the text markup and its one link rule, at most 12 rows); the CHECK only keeps the shape. No permission change (MANAGE_WEBSITE_CONTENT covers it).
ALTER TABLE "website_shop_info"
  ADD COLUMN "cosmetics_faq" JSONB NOT NULL DEFAULT '{"visible":false,"titleVi":"","titleEn":"","items":[]}'::jsonb;

ALTER TABLE "website_shop_info"
  ADD CONSTRAINT "website_shop_info_cosmetics_faq" CHECK (jsonb_typeof("cosmetics_faq") = 'object');
