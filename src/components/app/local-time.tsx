"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Shows UTC in the server HTML, then the reader's own time zone once loaded. */
export function LocalTime({ value, time = false }: { value: string; time?: boolean }) {
  const local = useSyncExternalStore(subscribe, () => true, () => false);
  const text = new Intl.DateTimeFormat("en", {
    dateStyle: "medium", ...(time ? { timeStyle: "short" } : {}), ...(local ? {} : { timeZone: "UTC" }),
  }).format(new Date(value));
  return <time dateTime={value}>{text}</time>;
}
