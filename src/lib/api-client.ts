"use client";

import { useCallback, useEffect, useState } from "react";
import type { Pagination } from "@/types/api";
import { humanizeMessage } from "./validation";

/** A failed API call. `fieldErrors` maps a field name to its message (for forms). */
export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Options = { method?: string; json?: unknown; form?: FormData };
export type ApiResult<T> = { data: T; pagination?: Pagination; message: string };

/** Calls the backend through our own /api/admin proxy (which adds the admin's token). */
export async function api<T>(
  path: string,
  { method = "GET", json, form }: Options = {},
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`/api/admin/${path}`, {
      method,
      headers: json === undefined ? undefined : { "content-type": "application/json" },
      body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
    });
  } catch {
    throw new ApiRequestError(
      "Cannot reach the server. Check your connection.",
      0,
      "NETWORK",
    );
  }

  const body = await res.json().catch(() => null);
  if (res.status === 401) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload clears all signed-in state
    window.location.assign("/login");
    throw new ApiRequestError("Your session has ended.", 401, "UNAUTHORIZED");
  }
  if (!body?.success) {
    const fieldErrors: Record<string, string> = {};
    for (const e of body?.errors ?? [])
      fieldErrors[e.field] ??= humanizeMessage(e.field, e.message);
    throw new ApiRequestError(
      Object.keys(fieldErrors).length > 0
        ? "Please check the highlighted fields."
        : (body?.message ?? "Something went wrong. Please try again."),
      res.status,
      body?.code ?? "ERROR",
      fieldErrors,
    );
  }
  return {
    data: body.data as T,
    pagination: body.meta?.pagination,
    message: body.message,
  };
}

/** Loads `path` (pass null to wait) and again whenever it changes or `reload()` is called. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{
    result?: ApiResult<T>;
    error?: string;
    loading: boolean;
  }>({
    loading: path !== null,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (path === null) return;
    let stale = false;
    api<T>(path)
      .then((result) => !stale && setState({ result, loading: false }))
      .catch(
        (e: Error) =>
          !stale && setState((s) => ({ ...s, error: e.message, loading: false })),
      );
    return () => {
      stale = true;
    };
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return {
    data: state.result?.data,
    pagination: state.result?.pagination,
    error: state.error,
    loading: state.loading,
    reload,
  };
}
