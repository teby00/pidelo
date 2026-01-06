import NewBannerForm from "@/components/forms/newBannerForm";

export default function NewBannerPage() {
  return (
    <div className="py-8 px-4 md:px-48 space-y-4">
      <h1 className="text-2xl font-bold">Nuevo Banner</h1>
      <NewBannerForm />
    </div>
  );
}
