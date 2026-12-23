import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthHeading, NewPasswordForm } from "@/components/auth/forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const { email } = await requireUser();
  return (
    <AuthShell>
      <AuthHeading title="Choose a new password">For {email}</AuthHeading>
      <NewPasswordForm redirectTo="/dashboard" />
    </AuthShell>
  );
}
