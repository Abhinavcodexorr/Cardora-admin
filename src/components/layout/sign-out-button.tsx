"use client";

import { LogOut } from "lucide-react";

export function SignOutButton() {
  async function signOut() {
    await fetch("/api/session/logout", { method: "POST" });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload clears all signed-in state
    window.location.assign("/login");
  }
  return (
    <button
      type="button"
      onClick={signOut}
      aria-label="Sign out"
      title="Sign out"
      className="rounded-xl p-2.5 hover:bg-zinc-100"
    >
      <LogOut className="size-5" strokeWidth={1.75} />
    </button>
  );
}
