import { Card } from "@heroui/react";
import type { StorefrontProductSummary } from "@repo/application";
import { formatMoney } from "@repo/domain";
import Image from "next/image";
import Link from "next/link";

export function ProductCard({
	product,
}: {
	product: StorefrontProductSummary;
}) {
	return (
		<Link href={`/product/${product.id}`} className="group block h-full">
			<Card className="h-full gap-2 overflow-hidden transition-shadow group-hover:shadow-md">
				<div className="bg-default-100 relative aspect-square w-full overflow-hidden">
					{product.imageUrl ? (
						<Image
							alt={product.title}
							src={product.imageUrl}
							fill
							sizes="(max-width: 768px) 50vw, 25vw"
							className="object-cover transition-transform duration-300 group-hover:scale-105"
						/>
					) : (
						<div className="text-muted-foreground flex h-full items-center justify-center text-xs">
							Sin imagen
						</div>
					)}
				</div>
				<Card.Header className="gap-1">
					<Card.Title className="line-clamp-2 text-base">
						{product.title}
					</Card.Title>
					<Card.Description className="text-muted-foreground line-clamp-1 text-xs">
						{product.organizationName}
					</Card.Description>
				</Card.Header>
				<Card.Footer className="mt-auto flex items-center justify-between">
					<span className="font-semibold">
						{formatMoney({ amountCents: product.priceCents, currency: "CUP" })}
					</span>
					<span className="text-muted-foreground text-xs">
						{product.availableStock} disp.
					</span>
				</Card.Footer>
			</Card>
		</Link>
	);
}
