import { Logo } from "@/components/site/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-muted">
      <header className="px-5 py-5 sm:px-8"><Logo /></header>
      <main className="mx-auto w-full max-w-md flex-1 px-5 pt-6 pb-16 sm:pt-12">
        <div className="rounded-2xl border bg-card p-6 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
