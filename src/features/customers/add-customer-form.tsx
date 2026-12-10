"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputCls } from "@/components/ui/field";
import { ErrorNote } from "@/components/ui/notices";
import { ApiRequestError, api } from "@/lib/api-client";
import type { CustomerRecord } from "@/types/api";

/** Step 1 of the flow: the customer only. The vehicle is added next, in the Vehicles section. */
export function AddCustomerForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFieldErrors({});

    const form = new FormData(e.currentTarget);
    const body: Record<string, string> = {};
    for (const key of ["fullName", "mobile", "email", "address"]) {
      const value = String(form.get(key) ?? "").trim();
      if (value) body[key] = value; // empty optional fields are simply not sent
    }

    try {
      const { data } = await api<{ customer: CustomerRecord }>("customers", {
        method: "POST",
        json: body,
      });
      router.push(`/customers/${data.customer.id}` as Route);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors);
      }
      setBusy(false);
    }
  }

  const input = (name: string) => ({
    id: undefined,
    name,
    className: inputCls,
    "aria-invalid": Boolean(fieldErrors[name]) || undefined,
  });
  const err = (name: string) =>
    fieldErrors[name] && (
      <p role="alert" className="mt-1 text-xs text-red-600">
        {fieldErrors[name]}
      </p>
    );

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/customers"
          className="text-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-4" /> All customers
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Add customer</h1>
        <p className="text-muted mt-1 text-sm">
          Create the profile first. Then add their vehicle(s) in the Vehicles section, and
          send the app invitation.
        </p>
      </div>

      <Card className="p-6">
        {error && <ErrorNote className="mb-4">{error}</ErrorNote>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name *" className="sm:col-span-2">
            {(id) => (
              <>
                <input {...input("fullName")} id={id} required autoComplete="off" />
                {err("fullName")}
              </>
            )}
          </Field>
          <Field label="Mobile *" hint="With country code, e.g. +14165550100">
            {(id) => (
              <>
                <input {...input("mobile")} id={id} required type="tel" />
                {err("mobile")}
              </>
            )}
          </Field>
          <Field label="Email" hint="Needed before an invitation can be sent.">
            {(id) => (
              <>
                <input {...input("email")} id={id} type="email" />
                {err("email")}
              </>
            )}
          </Field>
          <Field
            label="Address"
            className="sm:col-span-2"
            hint="Needed before an invitation can be sent."
          >
            {(id) => (
              <>
                <input {...input("address")} id={id} autoComplete="off" />
                {err("address")}
              </>
            )}
          </Field>
        </div>
        <p className="text-muted mt-4 text-xs">
          The customer ID (CUS-000001, …) is created automatically.
        </p>
      </Card>

      <div className="flex justify-end gap-3">
        <Link href="/customers" className={buttonStyles("outline")}>
          Cancel
        </Link>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Creating…" : "Create customer"}
        </Button>
      </div>
    </form>
  );
}
