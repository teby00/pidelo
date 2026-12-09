"use server";

import { bannerHome, db } from "@repo/db";
import { eq } from "drizzle-orm";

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
