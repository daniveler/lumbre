CREATE SCHEMA "reading";
--> statement-breakpoint
CREATE TYPE "reading"."acquisition" AS ENUM('bought', 'borrowed', 'library', 'wanted');--> statement-breakpoint
CREATE TYPE "reading"."book_source" AS ENUM('google_books', 'open_library', 'manual');--> statement-breakpoint
CREATE TYPE "reading"."priority" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "reading"."reading_outcome" AS ENUM('finished', 'abandoned');--> statement-breakpoint
CREATE TABLE "reading"."books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"authors" text[] NOT NULL,
	"isbn13" text,
	"google_books_id" text,
	"open_library_id" text,
	"page_count" integer,
	"published_year" smallint,
	"language" text,
	"publisher" text,
	"genres" text[] DEFAULT '{}'::text[] NOT NULL,
	"synopsis" text,
	"cover_path" text,
	"source" "reading"."book_source" NOT NULL,
	"acquisition" "reading"."acquisition" DEFAULT 'bought' NOT NULL,
	"priority" "reading"."priority" DEFAULT 'medium' NOT NULL,
	"notes_enc" text,
	"series_name" text,
	"series_number" numeric(5, 1),
	"series_confirmed" boolean DEFAULT false NOT NULL,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "books_id_user_id_uq" UNIQUE("id","user_id"),
	CONSTRAINT "books_title_not_blank" CHECK (btrim("reading"."books"."title") <> ''),
	CONSTRAINT "books_has_author" CHECK (cardinality("reading"."books"."authors") >= 1),
	CONSTRAINT "books_isbn13_format" CHECK ("reading"."books"."isbn13" ~ '^[0-9]{13}$'),
	CONSTRAINT "books_page_count_positive" CHECK ("reading"."books"."page_count" > 0),
	CONSTRAINT "books_series_number_positive" CHECK ("reading"."books"."series_number" > 0)
);
--> statement-breakpoint
ALTER TABLE "reading"."books" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reading"."quotes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"book_id" uuid NOT NULL,
	"text_enc" text NOT NULL,
	"page" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_page_positive" CHECK ("reading"."quotes"."page" > 0)
);
--> statement-breakpoint
ALTER TABLE "reading"."quotes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reading"."readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"book_id" uuid NOT NULL,
	"started_on" date,
	"ended_on" date,
	"outcome" "reading"."reading_outcome",
	"rating" smallint,
	"review_enc" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "readings_outcome_iff_ended" CHECK (("reading"."readings"."ended_on" is null) = ("reading"."readings"."outcome" is null)),
	CONSTRAINT "readings_open_has_start" CHECK ("reading"."readings"."ended_on" is not null or "reading"."readings"."started_on" is not null),
	CONSTRAINT "readings_dates_in_order" CHECK ("reading"."readings"."ended_on" >= "reading"."readings"."started_on"),
	CONSTRAINT "readings_rating_range" CHECK ("reading"."readings"."rating" between 1 and 5),
	CONSTRAINT "readings_rating_when_finished" CHECK ("reading"."readings"."rating" is null or "reading"."readings"."outcome" = 'finished')
);
--> statement-breakpoint
ALTER TABLE "reading"."readings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reading"."search_cache" (
	"key" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"payload" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "reading"."search_cache" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "reading"."settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"abandoned_after_months" integer DEFAULT 6 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_abandoned_after_months_range" CHECK ("reading"."settings"."abandoned_after_months" between 1 and 24)
);
--> statement-breakpoint
ALTER TABLE "reading"."settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reading"."books" ADD CONSTRAINT "books_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading"."quotes" ADD CONSTRAINT "quotes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading"."quotes" ADD CONSTRAINT "quotes_book_fk" FOREIGN KEY ("book_id","user_id") REFERENCES "reading"."books"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading"."readings" ADD CONSTRAINT "readings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading"."readings" ADD CONSTRAINT "readings_book_fk" FOREIGN KEY ("book_id","user_id") REFERENCES "reading"."books"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading"."settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "books_user_google_books_id_uq" ON "reading"."books" USING btree ("user_id","google_books_id") WHERE "reading"."books"."google_books_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "books_user_isbn13_uq" ON "reading"."books" USING btree ("user_id","isbn13") WHERE "reading"."books"."isbn13" is not null;--> statement-breakpoint
CREATE INDEX "books_user_last_activity_idx" ON "reading"."books" USING btree ("user_id","last_activity_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "quotes_book_idx" ON "reading"."quotes" USING btree ("book_id");--> statement-breakpoint
CREATE UNIQUE INDEX "readings_one_open_per_book_uq" ON "reading"."readings" USING btree ("book_id") WHERE "reading"."readings"."ended_on" is null;--> statement-breakpoint
CREATE INDEX "readings_user_ended_on_idx" ON "reading"."readings" USING btree ("user_id","ended_on");--> statement-breakpoint
CREATE INDEX "search_cache_expires_at_idx" ON "reading"."search_cache" USING btree ("expires_at");