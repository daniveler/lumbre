ALTER TABLE "core"."profiles" ADD COLUMN "feature_last_opened" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "core"."profiles" ADD COLUMN "featured_module_id" text;--> statement-breakpoint
ALTER TABLE "core"."profiles" ADD COLUMN "last_opened_module_id" text;