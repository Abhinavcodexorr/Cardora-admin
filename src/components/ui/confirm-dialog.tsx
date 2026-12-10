"use client";

import { CircleHelp, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { Portal } from "./portal";

export type ConfirmOptions = {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" is for deleting things: red icon and red button. */
  tone?: "danger" | "default";
};

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

/**
 * A friendly replacement for window.confirm:
 *   const [dialog, confirm] = useConfirm();   // render {dialog} once in the view
 *   if (!(await confirm({ title: "Delete this?", tone: "danger" }))) return;
 */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => setPending({ ...options, resolve })),
    [],
  );

  const answer = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const dialog = pending ? <ConfirmDialog {...pending} onAnswer={answer} /> : null;
  return [dialog, confirm] as const;
}

function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onAnswer,
}: ConfirmOptions & { onAnswer: (ok: boolean) => void }) {
  const titleId = useId();
  const messageId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const danger = tone === "danger";
  const Icon = danger ? Trash2 : CircleHelp;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    cancelButton.current?.focus(); // the safe choice is focused first
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onAnswer(false);
      if (e.key !== "Tab") return;
      // keep the keyboard inside the dialog
      const buttons = panel.current?.querySelectorAll("button");
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [onAnswer]);

  return (
    <Portal>
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div
          className="animate-backdrop absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          onClick={() => onAnswer(false)}
          aria-hidden
        />
        <div
          ref={panel}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={message ? messageId : undefined}
          className="animate-pop bg-surface border-line relative w-full max-w-md rounded-2xl border p-6 shadow-2xl"
        >
          <div className="flex gap-4">
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-full ${
                danger ? "bg-red-500/15 text-red-500" : "bg-brand-50 text-brand-700"
              }`}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg leading-snug font-semibold">
                {title}
              </h2>
              {message && (
                <p id={messageId} className="text-muted mt-1.5 text-sm leading-relaxed">
                  {message}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
            <Button ref={cancelButton} onClick={() => onAnswer(false)}>
              {cancelLabel}
            </Button>
            <Button
              variant={danger ? "danger" : "primary"}
              onClick={() => onAnswer(true)}
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
