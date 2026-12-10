"use client";

import { ChevronRight, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorNote, LoadingBlock, Pager } from "@/components/ui/notices";
import { TabBar } from "@/components/ui/tab-bar";
import { useApi } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { CustomerRecord } from "@/types/api";
import { StatusBadge } from "./status-badge";
import { customerStatuses, statusLabels } from "./types";

const tabs = [
  { id: "all", label: "All Customers" },
  ...customerStatuses.map((s) => ({ id: s, label: statusLabels[s] })),
];
const PAGE_SIZE = 10;

export function CustomersPanel() {
  const router = useRouter();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(""); // `query` after a short pause, so we don't call the API on every key
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (tab !== "all") params.set("status", tab);
  if (search) params.set("search", search);
  const { data, pagination, error, loading } = useApi<{ customers: CustomerRecord[] }>(
    `customers?${params}`,
  );
  const rows = data?.customers ?? [];

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">All customers</h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search customers"
              placeholder="Name, mobile, email or ID"
              className="border-line focus:border-brand-500 h-10 w-64 rounded-xl border pr-3 pl-9 text-sm outline-none"
            />
          </div>
          <Link href="/customers/new" className={buttonStyles("primary")}>
            <Plus className="size-4" /> Add Customer
          </Link>
        </div>
      </div>

      <TabBar
        className="mt-4"
        value={tab}
        onChange={(id) => {
          setTab(id);
          setPage(1);
        }}
        tabs={tabs}
      />

      {error && <ErrorNote className="mt-4">{error}</ErrorNote>}
      {loading && !data ? (
        <LoadingBlock className="mt-4" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-muted text-xs">
              <tr>
                {[
                  "Customer",
                  "Customer ID",
                  "Email",
                  "Status",
                  "Vehicles",
                  "Added",
                  "",
                ].map((h, i) => (
                  <th key={i} scope="col" className="py-3 font-medium">
                    {h || <span className="sr-only">Open</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {rows.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => router.push(`/customers/${c.id}` as Route)}
                  className="cursor-pointer hover:bg-zinc-50"
                >
                  <td className="py-3">
                    <Link
                      href={`/customers/${c.id}` as Route}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3"
                    >
                      <Avatar name={c.fullName} />
                      <span>
                        <span className="block font-semibold">{c.fullName}</span>
                        <span className="text-muted block text-xs">{c.mobile}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="py-3 font-mono text-xs">{c.customerId}</td>
                  <td className="text-muted py-3">{c.email || "—"}</td>
                  <td className="py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3">{c.vehicleCount}</td>
                  <td className="text-muted py-3">{formatDate(c.createdAt)}</td>
                  <td className="py-3 text-right">
                    <ChevronRight className="text-muted inline size-5" aria-hidden />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="text-muted py-10 text-center">
                    No customers match.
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
