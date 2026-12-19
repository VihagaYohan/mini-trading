ALTER TABLE "page" ADD COLUMN "draft_version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
UPDATE "page"
SET "draft_version" = COALESCE("published_version", 1)
WHERE "draft_version" = 1 AND "published_version" IS NOT NULL;
