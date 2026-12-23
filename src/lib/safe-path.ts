/** Only same-site paths are followed after sign-in; anything else falls back. */
export function safePath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, "http://internal.invalid");
    if (url.host !== "internal.invalid" || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
