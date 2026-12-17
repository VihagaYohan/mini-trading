CREATE TABLE "candle_1d" (
	"stock_id" integer NOT NULL,
	"bucket_start" timestamp with time zone NOT NULL,
	"open" double precision NOT NULL,
	"high" double precision NOT NULL,
	"low" double precision NOT NULL,
	"close" double precision NOT NULL,
	"volume" bigint NOT NULL,
	CONSTRAINT "candle_1d_stock_id_bucket_start_pk" PRIMARY KEY("stock_id","bucket_start"),
	CONSTRAINT "candle_1d_bucket" CHECK (mod(extract(epoch from "candle_1d"."bucket_start"), 86400) = 0),
	CONSTRAINT "candle_1d_values" CHECK ("candle_1d"."volume" >= 0 AND "candle_1d"."low" > 0 AND "candle_1d"."low" <= least("candle_1d"."open", "candle_1d"."close") AND "candle_1d"."high" >= greatest("candle_1d"."open", "candle_1d"."close") AND "candle_1d"."high" < 'Infinity'::float8)
);
--> statement-breakpoint
CREATE TABLE "candle_1h" (
	"stock_id" integer NOT NULL,
	"bucket_start" timestamp with time zone NOT NULL,
	"open" double precision NOT NULL,
	"high" double precision NOT NULL,
	"low" double precision NOT NULL,
	"close" double precision NOT NULL,
	"volume" bigint NOT NULL,
	CONSTRAINT "candle_1h_stock_id_bucket_start_pk" PRIMARY KEY("stock_id","bucket_start"),
	CONSTRAINT "candle_1h_bucket" CHECK (mod(extract(epoch from "candle_1h"."bucket_start"), 3600) = 0),
	CONSTRAINT "candle_1h_values" CHECK ("candle_1h"."volume" >= 0 AND "candle_1h"."low" > 0 AND "candle_1h"."low" <= least("candle_1h"."open", "candle_1h"."close") AND "candle_1h"."high" >= greatest("candle_1h"."open", "candle_1h"."close") AND "candle_1h"."high" < 'Infinity'::float8)
);
--> statement-breakpoint
CREATE TABLE "candle_1m" (
	"stock_id" integer NOT NULL,
	"bucket_start" timestamp with time zone NOT NULL,
	"open" double precision NOT NULL,
	"high" double precision NOT NULL,
	"low" double precision NOT NULL,
	"close" double precision NOT NULL,
	"volume" bigint NOT NULL,
	CONSTRAINT "candle_1m_stock_id_bucket_start_pk" PRIMARY KEY("stock_id","bucket_start"),
	CONSTRAINT "candle_1m_bucket" CHECK (mod(extract(epoch from "candle_1m"."bucket_start"), 60) = 0),
	CONSTRAINT "candle_1m_values" CHECK ("candle_1m"."volume" >= 0 AND "candle_1m"."low" > 0 AND "candle_1m"."low" <= least("candle_1m"."open", "candle_1m"."close") AND "candle_1m"."high" >= greatest("candle_1m"."open", "candle_1m"."close") AND "candle_1m"."high" < 'Infinity'::float8)
);
--> statement-breakpoint
CREATE TABLE "stock" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stock_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"symbol" text NOT NULL,
	"name" text NOT NULL,
	"exchange" text NOT NULL,
	"logo_url" text,
	CONSTRAINT "stock_symbol_unique" UNIQUE("symbol")
);
--> statement-breakpoint
ALTER TABLE "candle_1d" ADD CONSTRAINT "candle_1d_stock_id_stock_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stock"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candle_1h" ADD CONSTRAINT "candle_1h_stock_id_stock_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stock"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candle_1m" ADD CONSTRAINT "candle_1m_stock_id_stock_id_fk" FOREIGN KEY ("stock_id") REFERENCES "public"."stock"("id") ON DELETE no action ON UPDATE no action;