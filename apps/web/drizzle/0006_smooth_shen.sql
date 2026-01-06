CREATE TABLE "home_section" (
	"id" text PRIMARY KEY NOT NULL,
	"title" varchar(200)
);
--> statement-breakpoint
CREATE TABLE "item_section" (
	"id" text PRIMARY KEY NOT NULL,
	"image_id" text NOT NULL,
	"url" varchar(300) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_section_home_section" (
	"id" text PRIMARY KEY NOT NULL,
	"item_section_id" text NOT NULL,
	"home_section_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "item_section" ADD CONSTRAINT "item_section_image_id_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_section_home_section" ADD CONSTRAINT "item_section_home_section_item_section_id_item_section_id_fk" FOREIGN KEY ("item_section_id") REFERENCES "public"."item_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_section_home_section" ADD CONSTRAINT "item_section_home_section_home_section_id_home_section_id_fk" FOREIGN KEY ("home_section_id") REFERENCES "public"."home_section"("id") ON DELETE cascade ON UPDATE no action;