CREATE TABLE "refresh_token" (
	"refresh_hash" text PRIMARY KEY NOT NULL,
	"access_hash" text NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"access_expires_at" bigint NOT NULL,
	"refresh_expires_at" bigint NOT NULL,
	CONSTRAINT "refresh_token_access_hash_unique" UNIQUE("access_hash")
);
--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "google_subject" text;--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "app_user" ADD COLUMN "picture_url" text;--> statement-breakpoint
ALTER TABLE "refresh_token" ADD CONSTRAINT "refresh_token_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_google_subject_unique" UNIQUE("google_subject");