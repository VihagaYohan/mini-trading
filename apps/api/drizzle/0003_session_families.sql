-- Sessions from before families cannot be assigned to one. People sign in again.
DELETE FROM "refresh_token";--> statement-breakpoint
ALTER TABLE "refresh_token" ADD COLUMN "family_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "refresh_token" ADD COLUMN "family_expires_at" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "refresh_token" ADD COLUMN "replaced_at" bigint;--> statement-breakpoint
CREATE INDEX "refresh_token_user" ON "refresh_token" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_token_family" ON "refresh_token" USING btree ("family_id");