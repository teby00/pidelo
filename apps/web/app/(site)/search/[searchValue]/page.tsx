import { ProductCard } from "@/components/product/product-card";
import { search } from "./services";

export default async function Search(
	props: PageProps<"/search/[searchValue]">,
) {
	const { searchValue } = await props.params;
	const { items, total } = await search(searchValue);

	return (
		<div className="space-y-4 px-4">
			<h1 className="text-2xl font-semibold">
				Resultados para “{searchValue}”
			</h1>
			<p className="text-muted-foreground text-sm">
				{total} {total === 1 ? "producto disponible" : "productos disponibles"}
			</p>
			{items.length === 0 ? (
				<div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
					No encontramos productos vendibles para esa búsqueda.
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
