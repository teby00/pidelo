ALTER TABLE "variants" DROP CONSTRAINT "variants_image_id_images_id_fk";
--> statement-breakpoint
ALTER TABLE "images" ADD COLUMN "product_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "images" ADD COLUMN "option_value_id" text;--> statement-breakpoint
ALTER TABLE "images" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_option_value_id_option_values_id_fk" FOREIGN KEY ("option_value_id") REFERENCES "public"."option_values"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "variants" DROP COLUMN "image_id";