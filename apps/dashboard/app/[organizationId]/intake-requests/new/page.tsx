import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { getVariantsForOrganization } from "../../products/services";
import { NewIntakeRequestForm } from "./new-intake-request-form";

export default async function NewIntakeRequestPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getVariantsForOrganization(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	const variants = (data ?? []).filter((variant) => variant.deletedAt === null);

	return (
		<div className="p-8 space-y-6">
			<div>
				<h1 className="text-lg font-bold">Nueva solicitud de ingreso</h1>
				<p className="text-sm text-muted-foreground">
					Indica qué productos y cantidades llevarás al almacén central. El
					equipo de Pídelo registrará lo recibido y aceptará lo que pase la
					inspección.
				</p>
			</div>
			<NewIntakeRequestForm
				organizationId={organizationId}
				variants={variants}
			/>
		</div>
	);
}
