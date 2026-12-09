import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { ProductPurchasePanel } from "@/components/product/product-purchase-panel";
import { getProduct } from "./services";

export const dynamic = "force-dynamic";

export default async function DetailPage(props: PageProps<"/product/[id]">) {
	const params = await props.params;
	const { data } = await getProduct(params.id);

	if (!data) {
		notFound();
	}

	const images =
		data.images.length > 0
			? data.images.map((image) => image.url)
			: data.imageUrl
				? [data.imageUrl]
				: [];

	return (
		<div className="relative flex flex-col gap-4 px-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8">
			<Link
				href="/products"
				className="text-muted-foreground text-sm underline underline-offset-4 lg:col-span-2"
			>
				← Volver al catálogo
			</Link>
			<Gallery images={images} />
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-1">
					{data.categoryTitle ? (
						<Link
							href={`/products?category=${data.categoryId}`}
							className="text-muted-foreground text-xs uppercase tracking-wide hover:underline"
						>
							{data.categoryTitle}
						</Link>
					) : null}
					<h1 className="text-2xl font-bold tracking-tight">{data.title}</h1>
					<p className="text-muted-foreground text-sm">
						Vendido por {data.organizationName || "un negocio de Pídelo"}
					</p>
				</div>

				<p className="text-muted-foreground text-medium line-clamp-3">
					{data.description}
				</p>

				<ProductPurchasePanel
					basePriceCents={data.priceCents}
					options={data.options}
					variants={data.variants}
				/>
			</div>
		</div>
	);
}
