"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db/initial";
import { bannerHome } from "@/db/schema";

export async function toggleActiveBannerHome(id: string, value: boolean) {
  try {
    await db
      .update(bannerHome)
      .set({
        active: value,
      })
      .where(eq(bannerHome.id, id));
  } catch (e) {
    console.error(e);
  }
}
