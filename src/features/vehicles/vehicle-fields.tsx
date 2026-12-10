import { Field, inputCls } from "@/components/ui/field";
import type { VehicleRecord } from "@/types/api";

const textKeys = [
  "make",
  "model",
  "trim",
  "vin",
  "stockNumber",
  "deliveryLocation",
  "purchaseDate",
  "deliveryDate",
] as const;
const numberKeys = ["year", "odometerAtDelivery"] as const;

/**
 * Reads the vehicle form into an API body. Empty fields are left out; when editing, so are
 * fields that did not change (so the PATCH only carries the correction).
 */
export function readVehicleForm(form: FormData, current?: VehicleRecord) {
  const body: Record<string, string | number> = {};
  const changed = (key: keyof VehicleRecord, value: string | number) =>
    !current || String(current[key] ?? "") !== String(value);

  for (const key of textKeys) {
    let value = String(form.get(key) ?? "").trim();
    if (key === "vin") value = value.toUpperCase();
    if (value && changed(key, value)) body[key] = value;
  }
  for (const key of numberKeys) {
    const raw = String(form.get(key) ?? "").trim();
    if (raw && changed(key, Number(raw))) body[key] = Number(raw);
  }
  return body;
}

/** The vehicle inputs, shared by "Add vehicle" and "Correct details". */
export function VehicleFields({
  vehicle,
  errors,
}: {
  vehicle?: VehicleRecord;
  errors: Record<string, string>;
}) {
  const field = (
    name: keyof VehicleRecord & string,
    label: string,
    extra: React.ComponentProps<"input"> = {},
    span = "sm:col-span-2",
  ) => (
    <Field label={label} className={span}>
      {(id) => (
        <>
          <input
            id={id}
            name={name}
            defaultValue={vehicle?.[name] as string | number | undefined}
            aria-invalid={Boolean(errors[name]) || undefined}
            className={inputCls}
            {...extra}
          />
          {errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>}
        </>
      )}
    </Field>
  );

  return (
    <div className="grid gap-4 sm:grid-cols-6">
      {field(
        "vin",
        "VIN *",
        { required: true, maxLength: 17, className: `${inputCls} font-mono uppercase` },
        "sm:col-span-6",
      )}
      {field("year", "Year *", { required: true, inputMode: "numeric" })}
      {field("make", "Make *", { required: true })}
      {field("model", "Model *", { required: true })}
      {field("trim", "Trim")}
      {field("stockNumber", "Stock number")}
      {field("odometerAtDelivery", "Odometer at delivery (km)", { inputMode: "numeric" })}
      {field("deliveryLocation", "Delivery location", {}, "sm:col-span-3")}
      {field("purchaseDate", "Purchase date", { type: "date" }, "sm:col-span-3")}
      {field("deliveryDate", "Delivery date", { type: "date" }, "sm:col-span-3")}
    </div>
  );
}
