"use client";

import { Button } from "@repo/ui/components/button";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteProductAction } from "./actions";

export function DeleteProductButton({
	organizationId,
	productId,
}: {
	organizationId: string;
	productId: string;
}) {
	const router = useRouter();
	const [pending, startTransition] = useTransition();

	return (
		<Button
			variant="ghost"
			size="sm"
			disabled={pending}
			onClick={() =>
				startTransition(async () => {
					const result = await deleteProductAction(organizationId, productId);
					if (result.error) {
						window.alert(result.error);
						return;
					}
					if (result.data?.hasStock) {
						window.alert(
							"El producto se retiró del marketplace. Aún tiene existencias en el almacén: crea una solicitud de retiro para recuperarlas.",
						);
					}
					router.refresh();
				})
			}
		>
			<Trash2 /> Eliminar
		</Button>
	);
}
