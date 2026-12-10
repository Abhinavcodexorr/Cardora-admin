/** "2026-12-05" or an ISO timestamp -> "Dec 5, 2026". Plain dates are not shifted by time zone. */
export function formatDate(value?: string) {
  if (!value) return "—";
  const plainDate = value.length === 10;
  return new Date(plainDate ? `${value}T00:00:00Z` : value).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: plainDate ? "UTC" : undefined,
  });
}

export const formatKm = (km?: number) =>
  km === undefined ? "—" : `${km.toLocaleString()} km`;

export function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
