import { z } from "zod";

/** field name -> message. Shared by client-side checks and errors returned by the API. */
export type FieldErrors = Record<string, string>;

/** The label a person sees for each field (the API only knows the technical names). */
export const FIELD_LABELS: Record<string, string> = {
  fullName: "Full name",
  mobile: "Mobile number",
  email: "Email",
  address: "Address",
  password: "Password",
  vin: "VIN",
  year: "Year",
  make: "Make",
  model: "Model",
  trim: "Trim",
  stockNumber: "Stock number",
  odometerAtDelivery: "Odometer",
  deliveryLocation: "Delivery location",
  purchaseDate: "Purchase date",
  deliveryDate: "Delivery date",
  type: "Document type",
  file: "File",
};

/** Turns "fullName is required." into "Full name is required." (API messages use technical names). */
export function humanizeMessage(field: string, message: string): string {
  const label = FIELD_LABELS[field];
  if (!label) return message;
  const acronym = label === label.toUpperCase();
  return message.replace(new RegExp(`\\b${field}\\b`, "g"), (_, offset: number) =>
    offset === 0 || acronym ? label : label.charAt(0).toLowerCase() + label.slice(1),
  );
}

// ── building blocks ─────────────────────────────────────────────────────────

type Rule = [passes: (value: string) => boolean, message: string];

const minLength = (label: string, n: number): Rule => [
  (v) => v.length >= n,
  `${label} must be at least ${n} characters.`,
];
const maxLength = (label: string, n: number): Rule => [
  (v) => v.length <= n,
  `${label} can be at most ${n} characters.`,
];
const wholeNumber = (label: string, min: number, max: number): Rule[] => [
  [(v) => /^\d+$/.test(v), `${label} must be a whole number, digits only.`],
  [
    (v) => Number(v) >= min && Number(v) <= max,
    `${label} must be between ${min} and ${max}.`,
  ],
];
const realDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

/** Trimmed text. Empty is fine unless `required`; the rules run only on a filled-in value, first failure wins. */
function text(label: string, { required = false, rules = [] as Rule[] } = {}) {
  return z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (!value) {
        if (required) ctx.addIssue({ code: "custom", message: `${label} is required.` });
        return;
      }
      const failed = rules.find(([passes]) => !passes(value));
      if (failed) ctx.addIssue({ code: "custom", message: failed[1] });
    });
}

/** "+1 (416) 555-0100" is accepted; spaces, dashes, dots and brackets are removed. */
export const normalizePhone = (v: string) => v.replace(/[\s().-]/g, "");

const phone = z
  .string()
  .transform(normalizePhone)
  .pipe(
    text("Mobile number", {
      required: true,
      rules: [
        [
          (v) => /^\+?[0-9]{7,15}$/.test(v),
          "Enter a valid mobile number with country code, like +14165550100.",
        ],
      ],
    }),
  );

const email = (required: boolean) =>
  text("Email", {
    required,
    rules: [
      [
        (v) => z.email().safeParse(v).success,
        "Enter a valid email address, like name@example.com.",
      ],
      maxLength("Email", 254),
    ],
  });

// ── schemas (they mirror the backend rules) ─────────────────────────────────

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .superRefine((v, ctx) => {
      if (!v) ctx.addIssue({ code: "custom", message: "Enter your email address." });
      else if (!z.email().safeParse(v).success)
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid email address, like name@example.com.",
        });
    }),
  password: z.string().min(1, "Enter your password."),
});

export const customerSchema = z.object({
  fullName: text("Full name", {
    required: true,
    rules: [minLength("Full name", 2), maxLength("Full name", 80)],
  }),
  mobile: phone,
  email: email(false),
  address: text("Address", {
    rules: [minLength("Address", 5), maxLength("Address", 300)],
  }),
});

const latestYear = new Date().getFullYear() + 1;

export const vehicleSchema = z.object({
  vin: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .pipe(
      text("VIN", {
        required: true,
        rules: [
          [(v) => v.length === 17, "A VIN has exactly 17 characters."],
          [
            (v) => /^[A-HJ-NPR-Z0-9]{17}$/.test(v),
            "A VIN can only use letters and digits, and never I, O or Q.",
          ],
        ],
      }),
    ),
  year: text("Year", { required: true, rules: wholeNumber("Year", 1980, latestYear) }),
  make: text("Make", { required: true, rules: [maxLength("Make", 50)] }),
  model: text("Model", { required: true, rules: [maxLength("Model", 50)] }),
  trim: text("Trim", { rules: [maxLength("Trim", 50)] }),
  stockNumber: text("Stock number", { rules: [maxLength("Stock number", 30)] }),
  odometerAtDelivery: text("Odometer", { rules: wholeNumber("Odometer", 0, 2_000_000) }),
  deliveryLocation: text("Delivery location", {
    rules: [maxLength("Delivery location", 150)],
  }),
  purchaseDate: text("Purchase date", { rules: [[realDate, "Enter a valid date."]] }),
  deliveryDate: text("Delivery date", { rules: [[realDate, "Enter a valid date."]] }),
});

// ── running a schema ────────────────────────────────────────────────────────

export type Validated<S extends z.ZodType> =
  { data: z.output<S>; errors?: undefined } | { data?: undefined; errors: FieldErrors };

/** Checks form values; on failure returns one message per field (the first problem found). */
export function validate<S extends z.ZodType>(schema: S, values: unknown): Validated<S> {
  const result = schema.safeParse(values);
  if (result.success) return { data: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "");
    errors[field] ??= issue.message;
  }
  return { errors };
}

// ── files ───────────────────────────────────────────────────────────────────

const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const MAX_FILE_MB = 10;

/** Returns a message when the file cannot be uploaded, otherwise undefined. */
export function checkFile(file: FormDataEntryValue | null): string | undefined {
  if (!(file instanceof File) || file.size === 0) return "Choose a file to upload.";
  if (!FILE_TYPES.includes(file.type))
    return "Only PDF, JPG, PNG or WEBP files are allowed.";
  if (file.size > MAX_FILE_MB * 1024 * 1024)
    return `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_FILE_MB} MB.`;
}
