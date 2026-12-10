import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/notices";
import { AddVehicleForm } from "@/features/vehicles/add-vehicle-form";

export const metadata: Metadata = { title: "Add vehicle" };

export default function NewVehiclePage() {
  // The form reads ?customerId= in the browser, which needs a Suspense boundary.
  return (
    <Suspense fallback={<LoadingBlock className="h-[28rem]" />}>
      <AddVehicleForm />
    </Suspense>
  );
}
