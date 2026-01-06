"use server";

import { createId } from "@paralleldrive/cuid2";
import type { InferInsertModel } from "drizzle-orm";
import { headers } from "next/headers";
import { forbidden } from "next/navigation";
import { slugify } from "ts-slug";
import type z from "zod";
import { db } from "@/db/initial";
import {
  images,
  options,
  optionValues,
  products,
  variantOptionValues,
  variants,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import type { newProductSchema } from "./shema";

export async function addProduct(data: z.infer<typeof newProductSchema>) {
  const allHeaders = await headers();
  const session = await auth.api.getSession({ headers: allHeaders });

  if (!session) forbidden();
  try {
    await db.transaction(async (tx) => {
      const [productCreated] = await tx
        .insert(products)
        .values({
          title: data.title,
          slug: slugify(data.title),
          description: data.description,
          categoryId: data.category,
          organizationId: session.user.organizationId,
        })
        .returning({ id: products.id });

      const optionsToInsert: InferInsertModel<typeof options>[] = [];
      const optionValuesToInsert: InferInsertModel<typeof optionValues>[] = [];
      const optionValueMap = new Map<string, string>();

      for (const [index, option] of data.options.entries()) {
        const optionId = createId();

        optionsToInsert.push({
          id: optionId,
          name: option.name,
          position: index + 1,
          productId: productCreated.id,
        });

        for (const { value } of option.values) {
          const optionValueId = createId();
          optionValueMap.set(value, optionValueId);
          optionValuesToInsert.push({
            id: optionValueId,
            value,
            optionId,
          });
        }
      }

      if (optionsToInsert.length > 0) {
        await tx.insert(options).values(optionsToInsert);
      }

      if (optionValuesToInsert.length > 0) {
        await tx.insert(optionValues).values(optionValuesToInsert);
      }

      const imagesToInsert: InferInsertModel<typeof images>[] = [];
      const variantsToInsert: InferInsertModel<typeof variants>[] = [];
      const variantOptionValuesToInsert: InferInsertModel<
        typeof variantOptionValues
      >[] = [];

      for (const variant of data.variants) {
        const imageId = createId();
        imagesToInsert.push({
          id: imageId,
          url: variant.image,
          publicId: createId(),
        });

        const variantId = createId();
        variantsToInsert.push({
          id: variantId,
          productId: productCreated.id,
          imageId: imageId,
          price: variant.price.toString(),
          weight: variant.weight.toString(),
          sku: `${slugify(data.title)}-${slugify(
            variant.options.join("-")
          )}`.slice(0, 30),
          stock: 0, // TODO: get stock from form
        });

        for (const optionValue of variant.options) {
          const optionValueId = optionValueMap.get(optionValue);
          if (optionValueId) {
            variantOptionValuesToInsert.push({
              variantId,
              optionValuesId: optionValueId,
            });
          }
        }
      }

      if (imagesToInsert.length > 0) {
        await tx.insert(images).values(imagesToInsert);
      }

      if (variantsToInsert.length > 0) {
        await tx.insert(variants).values(variantsToInsert);
      }

      if (variantOptionValuesToInsert.length > 0) {
        await tx
          .insert(variantOptionValues)
          .values(variantOptionValuesToInsert);
      }
    });
    return { data: null, error: null };
  } catch (e) {
    console.error(e);
    return {
      data: null,
      error: "Error al agregar el producto",
    };
  }
}
