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
import { useFormValidation } from "@/hooks/use-form-validation";
import { ApiRequestError, api } from "@/lib/api-client";
import { customerSchema } from "@/lib/validation";
import type { CustomerRecord } from "@/types/api";

/** Step 1 of the flow: the customer only. The vehicle is added next, in the Vehicles section. */
export function AddCustomerForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { errors, setErrors, check, props } = useFormValidation(customerSchema);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const values = check(e.currentTarget);
    if (!values) return;
    setBusy(true);

    // empty optional fields are simply not sent
    const body = Object.fromEntries(Object.entries(values).filter(([, v]) => v));

    try {
      const { data } = await api<{ customer: CustomerRecord }>("customers", {
        method: "POST",
        json: body,
      });
      router.push(`/customers/${data.customer.id}` as Route);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
        setErrors(err.fieldErrors);
      }
      setBusy(false);
    }
  }

  const input = (name: string) => ({ name, className: inputCls });

  return (
    <form onSubmit={submit} {...props} className="mx-auto max-w-3xl space-y-6">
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
          <Field label="Full name *" error={errors.fullName} className="sm:col-span-2">
            {(id, aria) => (
              <input {...input("fullName")} {...aria} id={id} autoComplete="off" />
            )}
          </Field>
          <Field
            label="Mobile *"
            error={errors.mobile}
            hint="With country code, e.g. +14165550100"
          >
            {(id, aria) => <input {...input("mobile")} {...aria} id={id} type="tel" />}
          </Field>
          <Field
            label="Email"
            error={errors.email}
            hint="Needed before an invitation can be sent."
          >
            {(id, aria) => <input {...input("email")} {...aria} id={id} type="email" />}
          </Field>
          <Field
            label="Address"
            error={errors.address}
            className="sm:col-span-2"
            hint="Needed before an invitation can be sent."
          >
            {(id, aria) => (
              <input {...input("address")} {...aria} id={id} autoComplete="off" />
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
