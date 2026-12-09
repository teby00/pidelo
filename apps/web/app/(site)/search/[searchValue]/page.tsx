import Link from "next/link";
import { ProductCard } from "@/components/product/product-card";
import { search } from "./services";

export const dynamic = "force-dynamic";

export default async function Search(
	props: PageProps<"/search/[searchValue]">,
) {
	const { searchValue } = await props.params;
	const { items, total } = await search(searchValue);

	return (
		<div className="space-y-5 px-4">
			<div className="space-y-1">
				<Link
					href="/products"
					className="text-muted-foreground text-sm underline underline-offset-4"
				>
					← Volver al catálogo
				</Link>
				<h1 className="text-2xl font-semibold">
					Resultados para “{searchValue}”
				</h1>
				<p className="text-muted-foreground text-sm">
					{total}{" "}
					{total === 1 ? "producto disponible" : "productos disponibles"}
				</p>
			</div>

			{items.length === 0 ? (
				<div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
					No encontramos productos vendibles para esa búsqueda.{" "}
					<Link href="/products" className="underline underline-offset-4">
						Explora el catálogo completo
					</Link>
					.
				</div>
			) : (
				<div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
					{items.map((product) => (
						<ProductCard key={product.id} product={product} />
					))}
				</div>
			)}
		</div>
	);
}
