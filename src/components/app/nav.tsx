"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Tab-style links with the current page marked. */
export function NavTabs({ items, label }: { label: string; items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="-mb-px flex gap-1 overflow-x-auto">
      {items.map(({ href, label: text }) => {
        const current = pathname === href;
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}
            className={cn("border-b-2 px-3 py-3 text-sm font-medium whitespace-nowrap outline-none focus-visible:bg-secondary",
              current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
