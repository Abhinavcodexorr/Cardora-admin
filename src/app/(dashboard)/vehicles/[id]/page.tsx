import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/notices";
import { VehicleDetail } from "@/features/vehicles/vehicle-detail";

export const metadata: Metadata = { title: "Vehicle" };

async function VehicleContent({
  params,
}: {
  params: PageProps<"/vehicles/[id]">["params"];
}) {
  const { id } = await params;
  return <VehicleDetail id={id} />;
}

export default function VehiclePage({ params }: PageProps<"/vehicles/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock className="h-[28rem]" />}>
      <VehicleContent params={params} />
    </Suspense>
  );
}
