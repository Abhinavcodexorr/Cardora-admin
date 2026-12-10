import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { VehiclesView } from "@/features/vehicles/vehicles-view";

export const metadata: Metadata = { title: "Vehicles" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Vehicles"
        description="Every purchased vehicle, with its owner and documents. Add a vehicle for any customer."
      />
      <VehiclesView />
    </div>
  );
}
