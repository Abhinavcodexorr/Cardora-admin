"use client";

import { ArrowLeft, Download, FileText, Pencil, Trash2, Upload } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorNote, LoadingBlock } from "@/components/ui/notices";
import { useToast } from "@/components/ui/toast";
import { VehicleThumb } from "@/features/customers/vehicle-thumb";
import { ApiRequestError, api, useApi } from "@/lib/api-client";
import { formatDate, formatKm, formatSize } from "@/lib/format";
import {
  documentTypes,
  type DocumentRecord,
  type VehicleOwner,
  type VehicleRecord,
} from "@/types/api";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { checkFile, vehicleSchema } from "@/lib/validation";
import { VehicleFields, readVehicleForm } from "./vehicle-fields";

type Detail = { vehicle: VehicleRecord; documents: DocumentRecord[] };

export function VehicleDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data, error, loading, reload } = useApi<Detail>(`vehicles/${id}`);
  const [toast, showToast] = useToast();
  const [confirmDialog, confirm] = useConfirm();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const { errors, setErrors, check, props } = useFormValidation(vehicleSchema);
  const [fileError, setFileError] = useState("");

  if (loading && !data) return <LoadingBlock className="h-[28rem]" />;
  if (!data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorNote>{error ?? "Vehicle not found."}</ErrorNote>
      </div>
    );
  }
  const { vehicle: v, documents } = data;
  const owner = v.customer as VehicleOwner;
  const base = `vehicles/${v.id}`;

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
    if (!check(e.currentTarget)) return;
    const changes = readVehicleForm(new FormData(e.currentTarget), v);
    if (Object.keys(changes).length === 0) return setEditing(false);
    return run(
      () => api(base, { method: "PATCH", json: changes }),
      () => {
        setEditing(false);
        reload();
      },
    );
  };

  const upload = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const problem = checkFile(new FormData(form).get("file"));
    setFileError(problem ?? "");
    if (problem) return;
    return run(
      () => api(`${base}/documents`, { method: "POST", form: new FormData(form) }),
      () => {
        form.reset();
        setFileError("");
        reload();
      },
    );
  };

  const removeDocument = async (d: DocumentRecord) => {
    const ok = await confirm({
      title: "Delete this document?",
      message: `${d.originalName} will be removed permanently.`,
      confirmLabel: "Delete document",
      tone: "danger",
    });
    if (!ok) return;
    return run(() => api(`${base}/documents/${d.id}`, { method: "DELETE" }));
  };
  const removeVehicle = async () => {
    const ok = await confirm({
      title: `Delete this ${v.year} ${v.make} ${v.model}?`,
      message: "It will be removed from the Vehicles list and the customer's profile.",
      confirmLabel: "Delete vehicle",
      tone: "danger",
    });
    if (!ok) return;
    return run(
      () => api(base, { method: "DELETE" }),
      () => router.push("/vehicles"),
    );
  };

  const fileUrl = (d: DocumentRecord) => `/api/admin/${base}/documents/${d.id}/file`;
  const details: [string, string][] = [
    ["VIN", v.vin],
    ["Stock number", v.stockNumber ?? "—"],
    ["Purchase date", formatDate(v.purchaseDate)],
    ["Delivery date", formatDate(v.deliveryDate)],
    ["Delivery location", v.deliveryLocation ?? "—"],
    ["Odometer at delivery", formatKm(v.odometerAtDelivery)],
  ];

  return (
    <div className="space-y-6">
      <BackLink />

      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          <VehicleThumb
            make={v.make}
            model={v.model}
            seed={v.vin}
            className="h-20 w-32"
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold tracking-tight">
              {v.year} {v.make} {v.model} {v.trim}
            </h1>
            <p className="text-muted mt-1 text-sm">
              Owner:{" "}
              <Link
                href={`/customers/${owner.id}` as Route}
                className="text-brand-600 font-medium hover:underline"
              >
                {owner.fullName}
              </Link>{" "}
              · {owner.customerId}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setEditing((e) => !e)}>
              <Pencil className="size-4" /> {editing ? "Cancel" : "Edit"}
            </Button>
            <Button onClick={removeVehicle} disabled={busy} aria-label="Delete vehicle">
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      {actionError && <ErrorNote>{actionError}</ErrorNote>}

      {editing ? (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Correct details</h2>
          <form onSubmit={save} {...props} className="space-y-4">
            <VehicleFields vehicle={v} errors={errors} />
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Details</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-3">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted text-xs">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <Card className="p-6">
        <h2 className="text-lg font-semibold">Documents ({documents.length})</h2>
        <p className="text-muted mt-1 text-sm">
          Upload the photo, invoice, registration and insurance for this vehicle. PDF,
          JPG, PNG or WEBP, up to 10 MB.
        </p>

        <form onSubmit={upload} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium">
            Type
            <select
              name="type"
              defaultValue="invoice"
              className="border-line bg-surface mt-1.5 block h-10 rounded-xl border px-3 text-sm capitalize"
            >
              {documentTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[14rem] flex-1 text-sm font-medium">
            File
            <input
              name="file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={() => setFileError("")}
              aria-invalid={fileError ? true : undefined}
              aria-describedby={fileError ? "file-error" : undefined}
              className="border-line bg-surface mt-1.5 block h-10 w-full rounded-xl border px-2 py-1.5 text-sm aria-[invalid=true]:border-red-400"
            />
            {fileError && (
              <span
                id="file-error"
                role="alert"
                className="mt-1 block text-xs font-medium text-red-600"
              >
                {fileError}
              </span>
            )}
          </label>
          <Button type="submit" variant="primary" disabled={busy}>
            <Upload className="size-4" /> Upload
          </Button>
        </form>

        {documents.length === 0 ? (
          <p className="text-muted mt-6 text-sm">No documents yet.</p>
        ) : (
          <ul className="divide-line mt-4 divide-y">
            {documents.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                {d.mimeType.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element -- served by our authenticated proxy
                  <img
                    src={fileUrl(d)}
                    alt=""
                    className="size-10 rounded-lg object-cover"
                  />
                ) : (
                  <span className="bg-brand-50 text-brand-600 flex size-10 items-center justify-center rounded-lg">
                    <FileText className="size-5" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {d.originalName}
                  </span>
                  <span className="text-muted block text-xs">
                    {formatSize(d.size)} · uploaded {formatDate(d.createdAt)}
                  </span>
                </span>
                <Badge tone="gray" className="capitalize">
                  {d.type}
                </Badge>
                <a
                  href={fileUrl(d)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${d.originalName}`}
                  className="rounded-full p-2 hover:bg-zinc-100"
                >
                  <Download className="size-4" />
                </a>
                <button
                  type="button"
                  aria-label={`Delete ${d.originalName}`}
                  disabled={busy}
                  onClick={() => removeDocument(d)}
                  className="rounded-full p-2 text-zinc-500 hover:bg-zinc-100"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {toast}
      {confirmDialog}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/vehicles"
      className="text-muted hover:text-foreground inline-flex items-center gap-1 text-sm"
    >
      <ArrowLeft className="size-4" /> All vehicles
    </Link>
  );
}
