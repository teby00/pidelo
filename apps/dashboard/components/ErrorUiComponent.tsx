import { Button } from "@repo/ui/components/button";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@repo/ui/components/empty";
import { CloudOff, LifeBuoy } from "lucide-react";

export function ErrorUiComponent({
	message = "Error al conectar con el servidor",
}: {
	message?: string;
}) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CloudOff />
				</EmptyMedia>
				<EmptyTitle>{message}</EmptyTitle>
				<EmptyDescription>
					Si el problema persiste, contactar con soporte.
				</EmptyDescription>
				<EmptyContent className="mt-4">
					<Button variant="outline" size="sm">
						<LifeBuoy />
						<span className="sr-only">Contactar con soporte</span>
						Contactar con soporte
					</Button>
				</EmptyContent>
			</EmptyHeader>
		</Empty>
	);
}
