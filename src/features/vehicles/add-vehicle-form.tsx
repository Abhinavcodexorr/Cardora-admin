"use client";

import { ArrowLeft, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorNote } from "@/components/ui/notices";
import { useFormValidation } from "@/hooks/use-form-validation";
import { ApiRequestError, api, useApi } from "@/lib/api-client";
import { vehicleSchema } from "@/lib/validation";
import type { CustomerRecord, VehicleRecord } from "@/types/api";
import { VehicleFields, readVehicleForm } from "./vehicle-fields";

/** Step 2 of the flow: pick the customer, then enter their vehicle. */
export function AddVehicleForm() {
  const router = useRouter();
  const presetId = useSearchParams().get("customerId");
  const preset = useApi<{ customer: CustomerRecord }>(
    presetId ? `customers/${presetId}` : null,
  );

  const [picked, setPicked] = useState<CustomerRecord | null>(null);
  const owner = picked ?? preset.data?.customer ?? null;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ownerError, setOwnerError] = useState("");
  const { errors, setErrors, check, props } = useFormValidation(vehicleSchema);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    const valid = check(form);
    if (!owner) setOwnerError("Choose the customer this vehicle belongs to.");
    if (!valid || !owner) return;
    setBusy(true);
    try {
      const { data } = await api<{ vehicle: VehicleRecord }>(
        `customers/${owner.id}/vehicles`,
        {
          method: "POST",
          json: readVehicleForm(new FormData(form)),
        },
      );
      router.push(`/vehicles/${data.vehicle.id}` as Route); // next: upload its documents
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        setErrors(err.fieldErrors);
      }
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} {...props} className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/vehicles"
          className="text-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" /> All vehicles
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Add vehicle</h1>
        <p className="text-muted mt-1 text-sm">
          A customer can have several vehicles. After saving you can upload the
          vehicle&apos;s documents.
        </p>
      </div>

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Customer *</h2>
        {owner ? (
          <div className="border-line mt-3 flex items-center gap-3 rounded-xl border p-3">
            <Avatar name={owner.fullName} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{owner.fullName}</span>
              <span className="text-muted block text-xs">
                {owner.customerId} · {owner.mobile}
              </span>
            </span>
            <button
              type="button"
              aria-label="Choose a different customer"
              onClick={() => {
                setPicked(null);
                router.replace("/vehicles/new");
              }}
              className="rounded-full p-1.5 hover:bg-zinc-100"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <CustomerPicker
            onPick={(c) => {
              setOwnerError("");
              setPicked(c);
            }}
          />
        )}
        {ownerError && !owner && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {ownerError}
          </p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Vehicle details</h2>
        {error && <ErrorNote className="mb-4">{error}</ErrorNote>}
        <VehicleFields errors={errors} />
      </Card>

      <div className="flex justify-end gap-3">
        <Link href="/vehicles" className={buttonStyles("outline")}>
          Cancel
        </Link>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Saving…" : "Save vehicle"}
        </Button>
      </div>
    </form>
  );
}

function CustomerPicker({ onPick }: { onPick: (c: CustomerRecord) => void }) {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, loading } = useApi<{ customers: CustomerRecord[] }>(
    term.length >= 2 ? `customers?search=${encodeURIComponent(term)}&limit=6` : null,
  );

  return (
    <div className="mt-3">
      <div className="relative">
        <Search className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search customers"
          placeholder="Search by name, mobile, email or customer ID"
          className="border-line focus:border-brand-500 h-10 w-full rounded-xl border pr-3 pl-9 text-sm outline-none"
        />
      </div>
      {term.length >= 2 && (
        <ul className="divide-line border-line mt-2 divide-y rounded-xl border">
          {data?.customers.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onPick(c)}
                className="flex w-full items-center gap-3 p-3 text-left text-sm hover:bg-zinc-50"
              >
                <Avatar name={c.fullName} className="size-8 text-xs" />
                <span className="flex-1 font-medium">{c.fullName}</span>
                <span className="text-muted text-xs">
                  {c.customerId} · {c.mobile}
                </span>
              </button>
            </li>
          ))}
          {!loading && data?.customers.length === 0 && (
            <li className="text-muted p-3 text-sm">
              No customer found.{" "}
              <Link
                href="/customers/new"
                className="text-brand-600 font-medium hover:underline"
              >
                Add a customer first
              </Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
