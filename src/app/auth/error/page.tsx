import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthHeading } from "@/components/auth/forms";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Link expired", robots: { index: false } };

export default function AuthErrorPage() {
  return (
    <AuthShell>
      <AuthHeading title="This link no longer works">
        It may have expired or already been used. If you were confirming your email, try signing in: it may already be confirmed.
      </AuthHeading>
      <div className="flex flex-wrap gap-3">
        <Button asChild><Link href="/login">Sign in</Link></Button>
        <Button asChild variant="outline"><Link href="/forgot-password">Request a new reset link</Link></Button>
      </div>
    </AuthShell>
  );
}
