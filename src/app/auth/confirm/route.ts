import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change", "invite", "magiclink"];

/** Landing point for links in confirmation and password-reset emails. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = TYPES.find((value) => value === params.get("type"));
  const code = params.get("code");
  const next = safePath(params.get("next"), type === "recovery" ? "/reset-password" : "/dashboard");

  let confirmed = false;
  if ((tokenHash && type) || code) {
    const supabase = await createClient();
    const { error } = tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : await supabase.auth.exchangeCodeForSession(code!);
    confirmed = !error;
  }
  return NextResponse.redirect(new URL(confirmed ? next : "/auth/error", siteUrl));
}
