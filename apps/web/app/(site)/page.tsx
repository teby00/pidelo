import {
	listStorefrontCategories,
	listStorefrontProducts,
} from "@repo/application";
import { createRepositories } from "@repo/db";
import Link from "next/link";
import { BannerHome } from "@/components/banner-home";
import { ProductCard } from "@/components/product/product-card";
import { getBanners } from "./services";

export const dynamic = "force-dynamic";

export default async function Home() {
	const repositories = createRepositories();

	const [{ data: banners }, categories, products] = await Promise.all([
		getBanners(),
		listStorefrontCategories(repositories),
		listStorefrontProducts(repositories, { limit: 8 }),
	]);

	return (
		<div className="space-y-10">
			{banners.length > 0 ? <BannerHome data={banners} /> : null}

			<section className="space-y-4 px-4">
				<div className="flex items-end justify-between gap-3">
					<div>
						<h2 className="text-xl font-semibold">Explora por categoría</h2>
						<p className="text-muted-foreground text-sm">
							Encuentra lo que necesitas entre los negocios de Pídelo.
						</p>
					</div>
					<Link
						href="/products"
						className="text-sm underline underline-offset-4"
					>
						Ver todo
					</Link>
				</div>

				{categories.length === 0 ? (
					<p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
						Todavía no hay categorías publicadas.
					</p>
				) : (
					<div className="flex flex-wrap gap-2">
						{categories.map((category) => (
							<Link
								key={category.id}
								href={`/products?category=${category.id}`}
								className="hover:border-foreground/60 rounded-full border px-3 py-1 text-sm transition-colors"
							>
								{category.title}
							</Link>
						))}
					</div>
				)}
			</section>

			<section className="space-y-4 px-4">
				<div className="flex items-end justify-between gap-3">
					<div>
						<h2 className="text-xl font-semibold">Recién llegados</h2>
						<p className="text-muted-foreground text-sm">
							Productos disponibles con inventario aprobado por Pídelo.
						</p>
					</div>
					<Link
						href="/products"
						className="text-sm underline underline-offset-4"
					>
						Ver catálogo
					</Link>
				</div>

				{products.items.length === 0 ? (
					<div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
						No hay productos vendibles por ahora. Vuelve pronto o explora las
						categorías.
					</div>
				) : (
					<div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
						{products.items.map((product) => (
							<ProductCard key={product.id} product={product} />
						))}
					</div>
				)}
			</section>
		</div>
	);
}
