"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export const inputCls =
  "border-line focus:border-brand-500 focus:ring-brand-100 h-10 w-full rounded-xl border bg-surface px-3 text-sm outline-none focus:ring-4 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:border-red-500 aria-[invalid=true]:focus:ring-red-100";
export const textareaCls =
  "border-line focus:border-brand-500 focus:ring-brand-100 w-full rounded-xl border bg-surface px-3 py-2 text-sm outline-none focus:ring-4 aria-[invalid=true]:border-red-400";

/** Spread on the input so screen readers announce the problem. */
export type FieldAria = { "aria-invalid"?: true; "aria-describedby"?: string };

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  /** The message to show under the input (client check or API error). */
  error?: string;
  className?: string;
  children: (id: string, aria: FieldAria) => React.ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={cn(className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children(id, error ? { "aria-invalid": true, "aria-describedby": errorId } : {})}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="text-muted mt-1 text-xs">{hint}</p>
      )}
    </div>
  );
}
