import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { CustomersPanel } from "@/features/customers/customers-panel";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Customer profiles and onboarding status. Vehicles and their documents are managed in the Vehicles section."
      />
      <CustomersPanel />
    </div>
  );
}
