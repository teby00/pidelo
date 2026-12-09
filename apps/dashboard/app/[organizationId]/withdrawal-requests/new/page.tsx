import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { getVariantsForOrganization } from "../../products/services";
import { NewWithdrawalRequestForm } from "./new-withdrawal-request-form";

export default async function NewWithdrawalRequestPage(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getVariantsForOrganization(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	const variants = (data ?? []).filter((variant) => variant.availableStock > 0);

	return (
		<div className="p-8 space-y-6">
			<div>
				<h1 className="text-lg font-bold">Nueva solicitud de retiro</h1>
				<p className="text-sm text-muted-foreground">
					Indica qué existencias quieres recuperar del almacén central. Pídelo
					preparará la mercancía y registrará la entrega física.
				</p>
			</div>
			<NewWithdrawalRequestForm
				organizationId={organizationId}
				variants={variants}
			/>
		</div>
	);
}
