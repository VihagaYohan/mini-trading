CREATE TABLE "app_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "watchlist_item" (
	"user_id" uuid NOT NULL,
	"stock_id" integer NOT NULL,
	"added_at" bigint NOT NULL,
	CONSTRAINT "watchlist_item_user_id_stock_id_pk" PRIMARY KEY("user_id","stock_id"),
	CONSTRAINT "watchlist_time" CHECK ("watchlist_item"."added_at" between 0 and 9007199254740991)
);
--> statement-breakpoint
ALTER TABLE "watchlist_item" ADD CONSTRAINT "watchlist_item_user_id_app_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."app_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchlist_item" ADD CONSTRAINT "watchlist_item_stock_id_stock_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stock"("id") ON DELETE no action ON UPDATE no action;