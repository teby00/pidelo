"use server";

import {
  v2 as cloudinary,
  type UploadApiErrorResponse,
  type UploadApiResponse,
} from "cloudinary";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type z from "zod";
import { db } from "@/db/initial";
import { bannerHome, images } from "@/db/schema";
import type { newBannerSchema } from "./schema";

export async function addBanner(data: z.infer<typeof newBannerSchema>) {
  try {
    const arrayBuffer = await data.image.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);
    const result = await new Promise<
      UploadApiResponse | UploadApiErrorResponse
    >((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "pidelo/banner-home",
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else if (result) {
            resolve(result);
          }
        }
      );

      uploadStream.end(buffer);
    });

    await db.transaction(async (tx) => {
      const [image] = await tx
        .insert(images)
        .values({
          url: result.secure_url,
          publicId: result.public_id,
        })
        .returning({ id: images.id });

      await tx.insert(bannerHome).values({
        imageId: image.id,
        title: data.title,
        description: data.description,
        callToActionText: data.callToActionText,
      });
    });
  } catch (error) {
    console.error(error);
    return { data: null, error: "Error al crear el banner." };
  }

  revalidatePath("/dashboard-admin/banners");
  redirect("/dashboard-admin/banners");
}
