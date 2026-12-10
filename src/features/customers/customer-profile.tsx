"use client";

import {
  ArrowLeft,
  Check,
  Circle,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputCls } from "@/components/ui/field";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { cn } from "@/lib/utils";
import { customerSchema } from "@/lib/validation";
import { ErrorNote, LoadingBlock } from "@/components/ui/notices";
import { useToast } from "@/components/ui/toast";
import { ApiRequestError, api, useApi } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { CustomerRecord, VehicleRecord } from "@/types/api";
import { StatusBadge } from "./status-badge";
import { StatusStepper } from "./status-stepper";
import { VehicleThumb } from "./vehicle-thumb";

type Detail = { customer: CustomerRecord; vehicles: VehicleRecord[] };

export function CustomerProfile({ id }: { id: string }) {
  const router = useRouter();
  const { data, error, loading, reload } = useApi<Detail>(`customers/${id}`);
  const [toast, showToast] = useToast();
  const [confirmDialog, confirm] = useConfirm();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const { errors, setErrors, check, props } = useFormValidation(customerSchema);

  if (loading && !data) return <LoadingBlock className="h-[28rem]" />;
  if (!data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorNote>{error ?? "Customer not found."}</ErrorNote>
      </div>
    );
  }
  const { customer: c, vehicles } = data;

  /** Runs one API call, then refreshes the page data. */
  async function run(call: () => Promise<{ message: string }>, then?: () => void) {
    setBusy(true);
    setActionError("");
    setErrors({});
    try {
      const { message } = await call();
      showToast(message);
      if (then) then();
      else reload();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setActionError(err.message);
        setErrors(err.fieldErrors);
      }
    } finally {
      setBusy(false);
    }
  }

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const values = check(e.currentTarget);
    if (!values) return;
    const changes: Record<string, string> = {};
    for (const [key, value] of Object.entries(values)) {
      if (value && value !== (c[key as keyof CustomerRecord] ?? "")) changes[key] = value;
    }
    if (Object.keys(changes).length === 0) return setEditing(false);
    return run(
      () => api(`customers/${id}`, { method: "PATCH", json: changes }),
      () => {
        setEditing(false);
        reload();
      },
    );
  };

  const post = (action: string) =>
    run(() => api(`customers/${id}/${action}`, { method: "POST" }));
  const remove = async () => {
    const ok = await confirm({
      title: `Delete ${c.fullName}?`,
      message: "Their vehicles will be hidden too. This can't be undone from the admin.",
      confirmLabel: "Delete customer",
      tone: "danger",
    });
    if (!ok) return;
    return run(
      () => api(`customers/${id}`, { method: "DELETE" }),
      () => router.push("/customers"),
    );
  };

  const mobileLocked = c.status === "activated" || c.status === "delivery_complete";

  return (
    <div className="space-y-6">
      <BackLink />

      <Card className="p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={c.fullName} className="size-16 text-xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">{c.fullName}</h1>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-muted mt-1 text-sm">Customer ID: {c.customerId}</p>
            <div className="text-muted mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-4" /> {c.mobile}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-4" /> {c.email || "Email missing"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" /> {c.address || "Address missing"}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setEditing((v) => !v)}>
              <Pencil className="size-4" /> {editing ? "Cancel" : "Edit"}
            </Button>
            <Button onClick={remove} disabled={busy} aria-label="Delete customer">
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
        <div className="mt-8">
          <StatusStepper status={c.status} />
        </div>
      </Card>

      {actionError && <ErrorNote>{actionError}</ErrorNote>}

      {editing && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Correct details</h2>
          <form onSubmit={save} {...props} className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.fullName} className="sm:col-span-2">
              {(fid, aria) => (
                <input
                  {...aria}
                  id={fid}
                  name="fullName"
                  defaultValue={c.fullName}
                  className={inputCls}
                />
              )}
            </Field>
            <Field
              label="Mobile"
              error={errors.mobile}
              hint={
                mobileLocked
                  ? "Locked: the customer has verified this number."
                  : undefined
              }
            >
              {(fid, aria) => (
                <input
                  {...aria}
                  id={fid}
                  name="mobile"
                  type="tel"
                  defaultValue={c.mobile}
                  readOnly={mobileLocked}
                  className={cn(inputCls, mobileLocked && "text-muted bg-zinc-50")}
                />
              )}
            </Field>
            <Field label="Email" error={errors.email}>
              {(fid, aria) => (
                <input
                  {...aria}
                  id={fid}
                  name="email"
                  type="email"
                  defaultValue={c.email}
                  className={inputCls}
                />
              )}
            </Field>
            <Field label="Address" error={errors.address} className="sm:col-span-2">
              {(fid, aria) => (
                <input
                  {...aria}
                  id={fid}
                  name="address"
                  defaultValue={c.address}
                  className={inputCls}
                />
              )}
            </Field>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Next step</h2>
          <NextStep customer={c} busy={busy} onAction={post} />
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Vehicles ({vehicles.length})</h2>
            <Link
              href={`/vehicles/new?customerId=${c.id}` as Route}
              className={buttonStyles("primary", "h-9")}
            >
              <Plus className="size-4" /> Add vehicle
            </Link>
          </div>
          {vehicles.length === 0 ? (
            <p className="text-muted mt-4 text-sm">
              No vehicle yet. A customer needs at least one vehicle before they can be
              invited.
            </p>
          ) : (
            <ul className="divide-line mt-2 divide-y">
              {vehicles.map((v) => (
                <li key={v.id}>
                  <Link
                    href={`/vehicles/${v.id}` as Route}
                    className="flex items-center gap-3 py-3 hover:opacity-80"
                  >
                    <VehicleThumb make={v.make} model={v.model} seed={v.vin} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {v.year} {v.make} {v.model} {v.trim}
                      </span>
                      <span className="text-muted block font-mono text-[11px]">
                        VIN: {v.vin}
                      </span>
                    </span>
                    <span className="text-muted text-xs">
                      {formatDate(v.deliveryDate)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="text-muted mt-3 text-xs">
            Documents are uploaded on each vehicle&apos;s page.
          </p>
        </Card>
      </div>
      {toast}
      {confirmDialog}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/customers"
      className="text-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
    >
      <ArrowLeft className="size-4" /> All customers
    </Link>
  );
}

function Check1({ done, label }: { done: boolean; label: string }) {
  const Icon = done ? Check : Circle;
  return (
    <li className="flex items-center gap-2 text-sm">
      <Icon className={done ? "text-brand-600 size-4" : "text-muted size-4"} /> {label}
    </li>
  );
}

/** What the admin should do now, based on the customer's status. */
function NextStep({
  customer: c,
  busy,
  onAction,
}: {
  customer: CustomerRecord;
  busy: boolean;
  onAction: (action: string) => void;
}) {
  switch (c.status) {
    case "profile_incomplete":
      return (
        <div className="mt-3 space-y-3">
          <p className="text-muted text-sm">
            Complete these to make the customer ready to invite:
          </p>
          <ul className="space-y-1.5">
            <Check1 done={Boolean(c.email)} label="Email added" />
            <Check1 done={Boolean(c.address)} label="Address added" />
            <Check1 done={c.vehicleCount > 0} label="At least one vehicle added" />
          </ul>
        </div>
      );
    case "ready_to_invite":
      return (
        <div className="mt-3 space-y-3">
          <p className="text-muted text-sm">
            The profile is complete. Send a one-time code by email to {c.email}.
          </p>
          <Button variant="dark" disabled={busy} onClick={() => onAction("invite")}>
            Send invitation
          </Button>
        </div>
      );
    case "invitation_sent":
      return (
        <div className="mt-3 space-y-3">
          <p className="text-muted text-sm">
            Invitation sent {formatDate(c.invitedAt)}. The code was emailed to {c.email}.
            The customer enters it in the app with their mobile number {c.mobile}. To fix
            a wrong email or number, edit it and send again.
          </p>
          <Button disabled={busy} onClick={() => onAction("resend-invite")}>
            Resend invitation
          </Button>
        </div>
      );
    case "activated":
      return (
        <div className="mt-3 space-y-3">
          <p className="text-muted text-sm">
            Activated {formatDate(c.activatedAt)}. Mark it once the vehicle has been
            handed over.
          </p>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => onAction("delivery-complete")}
          >
            Mark delivery complete
          </Button>
        </div>
      );
    case "delivery_complete":
      return (
        <p className="text-muted mt-3 text-sm">
          Delivery completed {formatDate(c.deliveredAt)}. Nothing left to do.
        </p>
      );
  }
}
