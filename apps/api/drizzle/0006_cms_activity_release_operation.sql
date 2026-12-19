ALTER TABLE "page_version" ADD COLUMN "release_operation" text;--> statement-breakpoint
CREATE INDEX "page_version_activity_order" ON "page_version" USING btree ("published_at" DESC NULLS LAST,"version" DESC NULLS LAST,"page_id");--> statement-breakpoint
ALTER TABLE "page_version" ADD CONSTRAINT "page_version_release_operation" CHECK ("page_version"."release_operation" IN ('publish', 'rollback'));