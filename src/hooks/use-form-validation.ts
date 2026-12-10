"use client";

import { useState } from "react";
import type { z } from "zod";
import { type FieldErrors, validate } from "@/lib/validation";

/** The name of the form control an event came from ("" for anything else). */
const nameOf = (target: EventTarget) => ("name" in target ? String(target.name) : "");

const valuesOf = (form: HTMLFormElement) =>
  Object.fromEntries(
    [...new FormData(form)].filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );

/**
 * Inline form validation:
 *  - `check(form)` validates everything on submit, shows the messages and focuses the first bad field;
 *  - a field is re-checked when the user leaves it, and its message disappears as soon as they type;
 *  - `setErrors` takes the field errors returned by the API.
 * Spread `props` on the <form> (it turns off the browser's own bubbles).
 */
export function useFormValidation<S extends z.ZodObject>(schema: S) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const setField = (name: string, message?: string) =>
    setErrors((prev) => {
      if (prev[name] === message) return prev;
      const next = { ...prev };
      if (message) next[name] = message;
      else delete next[name];
      return next;
    });

  /** Returns the cleaned values, or null (after showing what is wrong). */
  function check(form: HTMLFormElement): z.output<S> | null {
    const result = validate(schema, valuesOf(form));
    if (!result.errors) {
      setErrors({});
      return result.data;
    }
    setErrors(result.errors);
    const first = [...form.elements].find(
      (el): el is HTMLInputElement => "name" in el && String(el.name) in result.errors,
    );
    first?.focus();
    return null;
  }

  const props = {
    noValidate: true,
    onBlur(e: React.FocusEvent<HTMLFormElement>) {
      const name = nameOf(e.target);
      if (!name || !(name in schema.shape)) return;
      setField(name, validate(schema, valuesOf(e.currentTarget)).errors?.[name]);
    },
    onInput(e: React.FormEvent<HTMLFormElement>) {
      const name = nameOf(e.target);
      if (name) setField(name);
    },
  } as const;

  return { errors, setErrors, check, props };
}
