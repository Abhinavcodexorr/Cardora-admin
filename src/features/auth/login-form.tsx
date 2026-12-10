"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputCls } from "@/components/ui/field";
import { useFormValidation } from "@/hooks/use-form-validation";
import { loginSchema } from "@/lib/validation";

export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { errors, check, props } = useFormValidation(loginSchema);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const values = check(e.currentTarget);
    if (!values) return;
    setBusy(true);
    try {
      const res = await fetch("/api/session/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!body.success) {
        setError(
          res.status === 429
            ? "Too many sign-in attempts. Please wait a minute and try again."
            : (body.message ?? "Could not sign in. Please try again."),
        );
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Cannot reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={submit} {...props}>
      <Field label="Work email" error={errors.email}>
        {(id, aria) => (
          <div className="relative">
            <Mail className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              id={id}
              name="email"
              type="email"
              autoComplete="username"
              {...aria}
              className={`${inputCls} h-11 pl-9`}
            />
          </div>
        )}
      </Field>
      <Field label="Password" error={errors.password}>
        {(id, aria) => (
          <div className="relative">
            <Lock className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              id={id}
              name="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              {...aria}
              className={`${inputCls} h-11 px-9`}
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow((s) => !s)}
              className="text-muted absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 hover:bg-zinc-100"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        )}
      </Field>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        disabled={busy}
        className="shadow-brand-500/25 h-11 w-full text-base shadow-lg"
      >
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
