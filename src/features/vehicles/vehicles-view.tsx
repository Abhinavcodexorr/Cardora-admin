"use client";

import { ChevronRight, Plus, Search } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorNote, LoadingBlock, Pager } from "@/components/ui/notices";
import { VehicleThumb } from "@/features/customers/vehicle-thumb";
import { useApi } from "@/lib/api-client";
import { formatDate, formatKm } from "@/lib/format";
import type { VehicleOwner, VehicleRecord } from "@/types/api";

const PAGE_SIZE = 10;

export function VehiclesView() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (search) params.set("search", search);
  const { data, pagination, error, loading } = useApi<{ vehicles: VehicleRecord[] }>(
    `vehicles?${params}`,
  );
  const rows = data?.vehicles ?? [];

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">All vehicles</h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search vehicles"
              placeholder="VIN, make, model or stock #"
              className="border-line focus:border-brand-500 h-10 w-64 rounded-xl border pr-3 pl-9 text-sm outline-none"
            />
          </div>
          <Link href="/vehicles/new" className={buttonStyles("primary")}>
            <Plus className="size-4" /> Add Vehicle
          </Link>
        </div>
      </div>

      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
      {loading && !data ? (
        <LoadingBlock className="mt-4" />
      ) : (
        <div className="overflow-x-auto">
          <table className="mt-2 w-full min-w-[760px] text-left text-sm">
            <thead className="text-muted text-xs">
              <tr>
                {["Vehicle", "Owner", "Delivered", "Location", "Odometer", ""].map(
                  (h, i) => (
                    <th key={i} scope="col" className="py-3 font-medium">
                      {h || <span className="sr-only">Open</span>}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {rows.map((v) => {
                const owner = v.customer as VehicleOwner;
                return (
                  <tr
                    key={v.id}
                    onClick={() => router.push(`/vehicles/${v.id}` as Route)}
                    className="cursor-pointer hover:bg-zinc-50"
                  >
                    <td className="py-3">
                      <div className="flex items-center gap-3">
                        <VehicleThumb
                          make={v.make}
                          model={v.model}
                          seed={v.vin}
                          className="h-10 w-16"
                        />
                        <span>
                          <span className="block font-semibold">
                            {v.year} {v.make} {v.model} {v.trim}
                          </span>
                          <span className="text-muted block font-mono text-[11px]">
                            VIN: {v.vin}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3">
                      <Link
                        href={`/customers/${owner.id}` as Route}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-brand-600"
                      >
                        <span className="block font-medium">{owner.fullName}</span>
                        <span className="text-muted block text-xs">
                          {owner.customerId}
                        </span>
                      </Link>
                    </td>
                    <td className="py-3">{formatDate(v.deliveryDate)}</td>
                    <td className="text-muted py-3">{v.deliveryLocation || "—"}</td>
                    <td className="py-3">{formatKm(v.odometerAtDelivery)}</td>
                    <td className="py-3 text-right">
                      <ChevronRight className="text-muted inline size-5" aria-hidden />
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="text-muted py-10 text-center">
                    No vehicles found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.total > 0 && (
        <Pager
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          onPage={setPage}
        />
      )}
    </Card>
  );
}
