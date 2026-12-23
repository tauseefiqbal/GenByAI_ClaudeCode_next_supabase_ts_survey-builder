import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-48 bg-border" /><Skeleton className="mt-7 h-28 bg-border" /><Skeleton className="mt-6 h-72 bg-border" />
    </div>
  );
}
