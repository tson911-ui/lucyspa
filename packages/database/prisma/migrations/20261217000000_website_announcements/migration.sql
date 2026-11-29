-- The announcement bar above the customer header (Owner, 2026-10-21). Additive: no existing table or row changes, and no permission change
-- (MANAGE_WEBSITE_CONTENT, GLOBAL only, covers it).
--
-- `website_announcements`: short messages in the Owner's order (`sort_order`, dense integers rewritten in one transaction by the API; deliberately not unique so a rewrite
-- never trips over itself), each with an optional link. `website_announcement_settings`: the one settings row (the whole bar on or off, seconds between two messages),
-- created here OFF so the bar stays hidden until the Owner switches it on. Nothing is seeded into `website_announcements`: no message is invented.
CREATE TABLE "website_announcements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "text_vi" TEXT,
    "text_en" TEXT,
    "link_url" TEXT,
    "link_label_vi" TEXT,
    "link_label_en" TEXT,
    "sort_order" INTEGER NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "created_by_user_id" UUID NOT NULL,
    "updated_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_announcements_pkey" PRIMARY KEY ("id"),
    -- A message needs words in at least one language; the limits are the API's (80 for the text, 40 for a link label).
    CONSTRAINT "website_announcements_texts" CHECK (
      ("text_vi" IS NOT NULL OR "text_en" IS NOT NULL)
      AND ("text_vi" IS NULL OR char_length("text_vi") BETWEEN 1 AND 80)
      AND ("text_en" IS NULL OR char_length("text_en") BETWEEN 1 AND 80)
      AND ("link_label_vi" IS NULL OR char_length("link_label_vi") BETWEEN 1 AND 40)
      AND ("link_label_en" IS NULL OR char_length("link_label_en") BETWEEN 1 AND 40)
    ),
    -- The same link rule as the popup and the slider: an internal path (/vi/..., /en/..., /{locale}/...) or an https URL only (never javascript:, data: or http:).
    CONSTRAINT "website_announcements_link_url" CHECK (
      "link_url" IS NULL OR (
        char_length("link_url") <= 500
        AND ("link_url" ~ '^/(vi|en|\{locale\})(/[^[:space:]<>"''\\]*)?$'
          OR "link_url" ~ '^https://[^[:space:]<>"''\\/][^[:space:]<>"''\\]*$')
      )
    ),
    -- A link needs a label and a label needs a link.
    CONSTRAINT "website_announcements_link_pair" CHECK (
      ("link_url" IS NOT NULL AND ("link_label_vi" IS NOT NULL OR "link_label_en" IS NOT NULL))
      OR ("link_url" IS NULL AND "link_label_vi" IS NULL AND "link_label_en" IS NULL)
    ),
    CONSTRAINT "website_announcements_sort_order" CHECK ("sort_order" >= 0),
    CONSTRAINT "website_announcements_row_version" CHECK ("row_version" >= 1)
);

CREATE INDEX "website_announcements_order_idx" ON "website_announcements"("sort_order", "id");

ALTER TABLE "website_announcements"
  ADD CONSTRAINT "website_announcements_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id")
    REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "website_announcements"
  ADD CONSTRAINT "website_announcements_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id")
    REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE TABLE "website_announcement_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "interval_seconds" INTEGER NOT NULL DEFAULT 6,
    "row_version" INTEGER NOT NULL DEFAULT 1,
    "updated_by_user_id" UUID,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "website_announcement_settings_pkey" PRIMARY KEY ("id"),
    -- Exactly one settings row.
    CONSTRAINT "website_announcement_settings_single" CHECK ("id" = 1),
    CONSTRAINT "website_announcement_settings_interval" CHECK ("interval_seconds" BETWEEN 3 AND 30),
    CONSTRAINT "website_announcement_settings_row_version" CHECK ("row_version" >= 1)
);

ALTER TABLE "website_announcement_settings"
  ADD CONSTRAINT "website_announcement_settings_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id")
    REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- The bar is OFF until the Owner switches it on.
INSERT INTO "website_announcement_settings" ("id", "enabled", "interval_seconds") VALUES (1, false, 6);
