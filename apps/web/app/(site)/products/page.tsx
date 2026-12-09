import {
	listStorefrontCategories,
	listStorefrontProducts,
} from "@repo/application";
import { createRepositories } from "@repo/db";
import Link from "next/link";
import { ProductCard } from "@/components/product/product-card";

const PAGE_SIZE = 24;

export default async function ProductsPage({
	searchParams,
}: {
	searchParams: Promise<{ category?: string; page?: string; q?: string }>;
}) {
	const params = await searchParams;
	const repositories = createRepositories();
	const page = Math.max(Number.parseInt(params.page ?? "1", 10) || 1, 1);

	const [{ items, total }, categories] = await Promise.all([
		listStorefrontProducts(repositories, {
			categoryId: params.category ?? null,
			query: params.q ?? null,
			limit: PAGE_SIZE,
			offset: (page - 1) * PAGE_SIZE,
		}),
		listStorefrontCategories(repositories),
	]);

	const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

	const pageHref = (target: number) => {
		const search = new URLSearchParams();
		if (params.category) search.set("category", params.category);
		if (params.q) search.set("q", params.q);
		if (target > 1) search.set("page", String(target));
		const suffix = search.toString();
		return suffix ? `/products?${suffix}` : "/products";
	};

	return (
		<div className="space-y-6 px-4">
			<header className="space-y-1">
				<h1 className="text-2xl font-semibold">Catálogo</h1>
				<p className="text-muted-foreground text-sm">
					Productos disponibles de negocios aprobados en Pídelo.
				</p>
			</header>

			<div className="flex flex-wrap gap-2">
				<Link
					href="/products"
					className={[
						"rounded-full border px-3 py-1 text-sm",
						!params.category
							? "bg-foreground text-background border-foreground"
							: "hover:border-foreground/60",
					].join(" ")}
				>
					Todas
				</Link>
				{categories.map((category) => (
					<Link
						key={category.id}
						href={`/products?category=${category.id}`}
						className={[
							"rounded-full border px-3 py-1 text-sm",
							params.category === category.id
								? "bg-foreground text-background border-foreground"
								: "hover:border-foreground/60",
						].join(" ")}
					>
						{category.title}
					</Link>
				))}
			</div>

			{items.length === 0 ? (
				<div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
					No hay productos disponibles por ahora.
				</div>
			) : (
				<div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
					{items.map((product) => (
						<ProductCard key={product.id} product={product} />
					))}
				</div>
			)}

			{totalPages > 1 ? (
				<nav className="flex items-center justify-center gap-2">
					{Array.from({ length: totalPages }, (_, index) => index + 1).map(
						(target) => (
							<Link
								key={target}
								href={pageHref(target)}
								className={[
									"rounded-md border px-3 py-1 text-sm",
									target === page
										? "bg-foreground text-background border-foreground"
										: "hover:border-foreground/60",
								].join(" ")}
							>
								{target}
							</Link>
						),
					)}
				</nav>
			) : null}
		</div>
	);
}
