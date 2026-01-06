import { db } from "@/db/initial";

export async function getCategories() {
  try {
    const categories = await db.query.category.findMany({
      columns: {
        slug: false,
      },
    });
    return {
      data: categories,
      error: null,
    };
  } catch (e) {
    console.error(e);
    return {
      data: [],
      error: "Error al obtener las categorias",
    };
  }
}
