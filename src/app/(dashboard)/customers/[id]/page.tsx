import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/notices";
import { CustomerProfile } from "@/features/customers/customer-profile";

export const metadata: Metadata = { title: "Customer" };

async function CustomerContent({
  params,
}: {
  params: PageProps<"/customers/[id]">["params"];
}) {
  const { id } = await params;
  return <CustomerProfile id={id} />;
}

export default function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock className="h-[28rem]" />}>
      <CustomerContent params={params} />
    </Suspense>
  );
}
