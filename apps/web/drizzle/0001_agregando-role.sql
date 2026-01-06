CREATE TYPE "public"."platform_role" AS ENUM('ADMIN', 'USER');--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" "platform_role" DEFAULT 'USER' NOT NULL;