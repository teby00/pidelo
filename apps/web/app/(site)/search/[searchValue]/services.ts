import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/initial";
import { images, products, variants } from "@/db/schema";

export async function search(searchValue: string) {
  try {
    const vector = sql`
    setweight(to_tsvector('spanish', ${products.title}), 'A') ||
    setweight(to_tsvector('spanish', ${products.description}), 'B')
  `;

    const query = sql`plainto_tsquery('spanish', ${searchValue})`;

    const firstImageSubquery = db
      .select({ url: images.url })
      .from(variants)
      .innerJoin(images, eq(variants.imageId, images.id))
      .where(eq(variants.productId, products.id))
      .limit(1)
      .orderBy(variants.id);

    const productosDb = await db
      .select({
        id: products.id,
        title: products.title,
        description: products.description,
        image: sql<string>`(${firstImageSubquery})`,
        slug: products.slug,
        categoryId: products.categoryId,
        organizationId: products.organizationId,
        rankCd: sql<number>`ts_rank_cd(${vector}, ${query})`,
      })
      .from(products)
      .where(sql`${vector} @@ ${query}`)
      .orderBy((t) => desc(t.rankCd));

    const productos = productosDb.map(({ rankCd, ...product }) => product);

    return {
      data: productos,
      error: null,
    };
  } catch (e) {
    console.error(e);
    return {
      data: [],
      error: "Error al obtener la busqueda.",
    };
  }
}
