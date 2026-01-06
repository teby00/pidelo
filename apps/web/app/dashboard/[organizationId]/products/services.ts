import { count, eq, sql, sum } from "drizzle-orm";
import { db } from "@/db/initial";
import { category, images, products, variants } from "@/db/schema";

export async function getProducts(organizationId: string) {
  try {
    const firstImageSubquery = db
      .select({ url: images.url })
      .from(variants)
      .innerJoin(images, eq(variants.imageId, images.id))
      .where(eq(variants.productId, products.id))
      .limit(1)
      .orderBy(variants.id);

    const productsDB = await db
      .selectDistinctOn([products.id, category.id], {
        id: products.id,
        title: products.title,
        category: category.title,
        stock: sum(variants.stock),
        variantsCount: count(variants.id),
        image: sql<string | null>`(${firstImageSubquery})`,
      })
      .from(products)
      .where(eq(products.organizationId, organizationId))
      .innerJoin(category, eq(products.categoryId, category.id))
      .leftJoin(variants, eq(products.id, variants.productId))
      .groupBy(products.id, category.id);

    return { data: productsDB, error: null };
  } catch (e) {
    console.error(e);
    return { data: [], error: "Error al obtener los productos." };
  }
}
