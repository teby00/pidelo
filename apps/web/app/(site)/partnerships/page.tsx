import { PartnerForm } from "@/components/forms/partnershipForm";

export default function PartnershipsPage() {
  return (
    <main>
      <h1>Colaboradores</h1>
      <p>Encuentra el mejor socio para tu negocio</p>

      <div className="w-full max-w-xl mx-auto py-14">
        <PartnerForm />
      </div>
    </main>
  );
}
