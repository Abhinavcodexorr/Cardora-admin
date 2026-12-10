"use client";

import { LogOut } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { useApi } from "@/lib/api-client";

type Me = { user: { name: string; email: string; role: string } };

/** The signed-in admin, with a sign-out button. */
export function SidebarUser() {
  const { data } = useApi<Me>("me");
  const name = data?.user.name ?? "Admin";

  async function signOut() {
    await fetch("/api/session/logout", { method: "POST" });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload clears all signed-in state
    window.location.assign("/login");
  }

  return (
    <div className="flex items-center gap-3 rounded-xl p-2 hover:bg-zinc-50">
      <Avatar name={name} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="text-muted truncate text-xs capitalize">{data?.user.role ?? " "}</p>
      </div>
      <button
        type="button"
        onClick={signOut}
        aria-label="Sign out"
        className="text-muted hover:text-foreground rounded-lg p-2 hover:bg-zinc-100"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
