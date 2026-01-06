CREATE TABLE "variant_option_values" (
	"id" text PRIMARY KEY NOT NULL,
	"option_values_id" text NOT NULL,
	"variant_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "variant_option_values" ADD CONSTRAINT "variant_option_values_option_values_id_option_values_id_fk" FOREIGN KEY ("option_values_id") REFERENCES "public"."option_values"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variant_option_values" ADD CONSTRAINT "variant_option_values_variant_id_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."variants"("id") ON DELETE cascade ON UPDATE no action;