import type { Metadata } from "next";
import { NavTabs } from "@/components/app/nav";
import { UserMenu } from "@/components/app/user-menu";
import { Logo } from "@/components/site/logo";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { robots: { index: false } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, userId, email } = await requireUser();
  const { data } = await supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  return (
    <div className="flex flex-1 flex-col bg-muted">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 sm:px-6">
          <div className="py-3"><Logo href="/dashboard" /></div>
          <div className="order-last w-full self-end sm:order-none sm:w-auto sm:flex-1">
            <NavTabs label="Main" items={[{ href: "/dashboard", label: "Dashboard" }, { href: "/surveys", label: "Surveys" }]} />
          </div>
          <div className="ml-auto"><UserMenu name={data?.full_name ?? ""} email={email} /></div>
        </div>
      </header>
      {children}
    </div>
  );
}
