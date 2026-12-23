import type { Metadata } from "next";
import { PageHeading } from "@/components/app/page";
import { ProfileForm } from "@/components/app/profile-form";
import { NewPasswordForm } from "@/components/auth/forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const { supabase, userId, email } = await requireUser();
  const { data, error } = await supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
      <PageHeading title="Account settings" />
      <div className="grid gap-6">
        <section className="rounded-xl border bg-card p-5 sm:p-6"><h2 className="mb-5 text-xl font-semibold">Profile</h2><ProfileForm fullName={data?.full_name ?? ""} email={email} /></section>
        <section className="rounded-xl border bg-card p-5 sm:p-6"><h2 className="mb-5 text-xl font-semibold">Password</h2><NewPasswordForm /></section>
      </div>
    </main>
  );
}
