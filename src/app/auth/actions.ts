"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { forgotSchema, loginSchema, passwordSchema, signupSchema, type ForgotInput, type LoginInput, type PasswordInput, type SignupInput } from "@/lib/auth-schema";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { createClient } from "@/lib/supabase/server";

export type AuthResult = { error: string } | { ok: true };

const NOT_CONFIGURED = { error: "This site isn't connected to Supabase yet. Follow the setup steps in README.md." };
const INVALID = { error: "Check the form and try again." };

function describe(error: AuthError): { error: string } {
  switch (error.code) {
    case "invalid_credentials": return { error: "That email and password don't match an account." };
    case "email_not_confirmed": return { error: "Confirm your email first. Use the link we sent when you signed up." };
    case "weak_password": return { error: "Choose a stronger password." };
    case "same_password": return { error: "Choose a password you haven't used here before." };
    case "user_already_exists":
    case "email_exists": return { error: "An account with this email already exists. Sign in instead." };
    case "over_email_send_rate_limit":
    case "over_request_rate_limit": return { error: "Too many attempts. Wait a few minutes and try again." };
  }
  console.error("Supabase auth error", error.code, error.message);
  return { error: "Something went wrong on our side. Try again in a moment." };
}

export async function signIn(input: LoginInput, next?: string): Promise<AuthResult> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return describe(error);
  redirect(safePath(next));
}

export async function signUp(input: SignupInput): Promise<AuthResult> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const { email, password, fullName } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: {
      data: { full_name: fullName, terms_accepted_at: new Date().toISOString() },
      emailRedirectTo: `${siteUrl}/auth/confirm`,
    },
  });
  if (error) return describe(error);
  // A session comes back only when email confirmation is turned off in Supabase.
  if (data.session) redirect("/dashboard");
  return { ok: true };
}

export async function requestPasswordReset(input: ForgotInput): Promise<AuthResult> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/confirm?next=/reset-password`,
  });
  return error ? describe(error) : { ok: true };
}

export async function updatePassword(input: PasswordInput): Promise<AuthResult> {
  if (!isSupabaseConfigured) return NOT_CONFIGURED;
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Your reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  return error ? describe(error) : { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
