import NewProductForm from "@/components/forms/newProductForm";
import { getCategories } from "./services";

export default async function NewProduct() {
  const { data, error } = await getCategories();
  return (
    <div className="py-8 px-4 md:px-48 space-y-4">
      <h1>New Product</h1>
      <NewProductForm categories={data} />
    </div>
  );
}
