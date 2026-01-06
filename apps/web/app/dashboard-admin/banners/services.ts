import { desc, eq } from "drizzle-orm";
import { db } from "@/db/initial";
import { bannerHome, images } from "@/db/schema";

export async function getBanners() {
  try {
    const banners = await db
      .select({
        id: bannerHome.id,
        title: bannerHome.title,
        description: bannerHome.description,
        image: images.url,
        active: bannerHome.active,
      })
      .from(bannerHome)
      .innerJoin(images, eq(bannerHome.imageId, images.id))
      .orderBy(desc(bannerHome.createdAt));
    return {
      data: banners,
      error: null,
    };
  } catch (e) {
    console.error(e);
    return {
      data: [],
      error: "Error al obtener los banners.",
    };
  }
}
