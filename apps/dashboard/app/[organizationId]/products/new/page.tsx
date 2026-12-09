import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import NewProductForm from "@/components/forms/newProductForm";
import { getCategoriesForOrganization } from "../services";

export default async function NewProduct(props: {
	params: Promise<{ organizationId: string }>;
}) {
	const organizationId = (await props.params).organizationId;
	const { data, error } = await getCategoriesForOrganization(organizationId);

	if (error) {
		return <ErrorUiComponent message={error} />;
	}

	return (
		<div className="py-8 px-4 md:px-48 space-y-4">
			<h1 className="text-lg font-bold">Nuevo producto</h1>
			<NewProductForm organizationId={organizationId} categories={data ?? []} />
		</div>
	);
}
