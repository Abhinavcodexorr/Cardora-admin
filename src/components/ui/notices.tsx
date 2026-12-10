import { cn } from "@/lib/utils";

export function ErrorNote({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={cn("rounded-lg bg-red-50 p-3 text-sm text-red-700", className)}
    >
      {children}
    </p>
  );
}

export function LoadingBlock({ className }: { className?: string }) {
  return (
    <div
      aria-busy
      className={cn("h-64 animate-pulse rounded-2xl bg-zinc-100", className)}
    />
  );
}

export function Pager({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const btn =
    "border-line h-9 rounded-xl border px-3 text-sm font-medium hover:bg-zinc-50 disabled:opacity-40";
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">
        {total} result{total === 1 ? "" : "s"} · page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button
          className={btn}
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
