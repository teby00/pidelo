CREATE TABLE "banner_home" (
	"id" text PRIMARY KEY NOT NULL,
	"title" varchar(200),
	"description" varchar(400),
	"call_to_action_text" varchar(30),
	"image_id" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "banner_home" ADD CONSTRAINT "banner_home_image_id_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE cascade ON UPDATE no action;