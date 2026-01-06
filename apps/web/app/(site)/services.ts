import { eq, type InferSelectModel, sql } from "drizzle-orm";
import { db } from "@/db/initial";
import {
  bannerHome,
  homeSection,
  images,
  itemSection,
  itemSectionHomeSection,
} from "@/db/schema";

export async function getBanners() {
  try {
    const banners = await db
      .select({
        id: bannerHome.id,
        title: bannerHome.title,
        description: bannerHome.description,
        callToActionText: bannerHome.callToActionText,
        image: images.url,
      })
      .from(bannerHome)
      .innerJoin(images, eq(bannerHome.imageId, images.id))
      .where(eq(bannerHome.active, true));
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

type ItemSection = Omit<InferSelectModel<typeof itemSection>, "imageId"> & {
  image: string;
};

export async function getSections() {
  try {
    const sections = await db
      .select({
        id: homeSection.id,
        title: homeSection.title,
        items: sql<ItemSection[]>`json_agg(json_build_object(
              'id', ${itemSection.id}, 
              'url', ${itemSection.url}, 
              'title', ${itemSection.title}, 
              'image', ${images.url})
              )`,
      })
      .from(homeSection)
      .innerJoin(
        itemSectionHomeSection,
        eq(homeSection.id, itemSectionHomeSection.homeSectionId)
      )
      .innerJoin(
        itemSection,
        eq(itemSection.id, itemSectionHomeSection.itemSectionId)
      )
      .innerJoin(images, eq(itemSection.imageId, images.id))
      .groupBy(homeSection.id);

    return {
      data: sections,
      error: null,
    };
  } catch (e) {
    console.error(e);
    return {
      data: [],
      error: "Error al obtener las secciones.",
    };
  }
}
