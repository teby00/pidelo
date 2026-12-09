import { ErrorUiComponent } from "@/components/ErrorUiComponent";
import { getCategoriesForOrganization, getProductForEdit } from "../services";
import { EditProductForm } from "./edit-product-form";

export default async function EditProduct(props: {
	params: Promise<{ organizationId: string; productId: string }>;
}) {
	const { organizationId, productId } = await props.params;
	const [productResult, categoriesResult] = await Promise.all([
		getProductForEdit(organizationId, productId),
		getCategoriesForOrganization(organizationId),
	]);

	if (productResult.error || !productResult.data) {
		return <ErrorUiComponent message={productResult.error ?? undefined} />;
	}

	if (categoriesResult.error) {
		return <ErrorUiComponent message={categoriesResult.error} />;
	}

	return (
		<div className="p-8 space-y-6">
			<h1 className="text-lg font-bold">{productResult.data.title}</h1>
			<EditProductForm
				organizationId={organizationId}
				product={productResult.data}
				categories={categoriesResult.data ?? []}
			/>
		</div>
	);
}
