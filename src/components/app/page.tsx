import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PageHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export function Stats({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
      {items.map(({ label, value }) => (
        <div key={label} className="flex flex-col-reverse justify-end bg-card p-4 sm:p-5">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-heading text-2xl font-semibold sm:text-3xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center rounded-xl border border-dashed border-input bg-card px-6 py-14 text-center">
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="mt-1 mb-5 max-w-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4 text-sm">
      {page > 1 ? <Button asChild variant="outline"><Link href={href(page - 1)}>Previous</Link></Button> : <Button variant="outline" disabled>Previous</Button>}
      <span className="text-muted-foreground tabular-nums">Page {page} of {pages}</span>
      {page < pages ? <Button asChild variant="outline"><Link href={href(page + 1)}>Next</Link></Button> : <Button variant="outline" disabled>Next</Button>}
    </nav>
  );
}

export const pageNumber = (value: unknown) => Math.min(Math.max(1, Math.floor(Number(value)) || 1), 1_000_000);
