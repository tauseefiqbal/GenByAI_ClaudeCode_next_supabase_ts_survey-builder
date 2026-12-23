"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { forgotSchema, loginSchema, passwordSchema, signupSchema, type ForgotInput, type LoginInput, type PasswordInput, type SignupInput } from "@/lib/auth-schema";
import { FormError, PasswordField, TextField } from "./fields";

const link = "font-medium text-primary underline-offset-4 hover:underline";

export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 grid gap-2">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}

function CheckInbox({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div role="status">
      <MailCheck className="mb-4 size-9 text-primary" aria-hidden="true" />
      <AuthHeading title="Check your email">{children} <strong className="break-all text-foreground">{email}</strong>.</AuthHeading>
      <p className="text-sm text-muted-foreground">
        Nothing after a few minutes? Look in your spam folder. <Link className={link} href="/login">Back to sign in</Link>
      </p>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" },
  });
  const submit = handleSubmit(async (values) => {
    const result = await signIn(values, next);
    if (result && "error" in result) setError("root", { message: result.error });
  });
  return (
    <>
      <AuthHeading title="Sign in">Pick up where you left off.</AuthHeading>
      <form method="post" onSubmit={submit} noValidate className="grid gap-5">
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <div className="grid gap-2">
          <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
          <Link href="/forgot-password" className={`${link} justify-self-end text-sm`}>Forgot password?</Link>
        </div>
        <Button size="lg" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">New here? <Link href="/signup" className={link}>Create a free account</Link></p>
    </>
  );
}

export function SignupForm() {
  const [sentTo, setSentTo] = useState("");
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "", terms: false },
  });
  const submit = handleSubmit(async (values) => {
    const result = await signUp(values);
    if (!result) return;
    if ("error" in result) setError("root", { message: result.error });
    else setSentTo(values.email);
  });
  if (sentTo) return <CheckInbox email={sentTo}>To finish creating your account, open the link we sent to</CheckInbox>;
  return (
    <>
      <AuthHeading title="Create your free account">Every feature is included. There is nothing to buy.</AuthHeading>
      <form method="post" onSubmit={submit} noValidate className="grid gap-5">
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number."
          error={errors.password?.message} {...register("password")} />
        <PasswordField label="Confirm password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        <div className="grid gap-1.5">
          <div className="flex items-start gap-2.5 text-sm">
            <Controller control={control} name="terms" render={({ field }) => (
              <Checkbox id="terms" className="mt-0.5" checked={field.value} onCheckedChange={(value) => field.onChange(value === true)}
                onBlur={field.onBlur} ref={field.ref} aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? "terms-error" : undefined} />
            )} />
            <label htmlFor="terms">
              I agree to the <Link href="/terms" target="_blank" className={link}>terms</Link> and{" "}
              <Link href="/privacy" target="_blank" className={link}>privacy policy</Link>.
            </label>
          </div>
          {errors.terms && <p id="terms-error" className="text-sm text-destructive">{errors.terms.message}</p>}
        </div>
        <Button size="lg" disabled={isSubmitting}>{isSubmitting ? "Creating account…" : "Create account"}</Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">Already have an account? <Link href="/login" className={link}>Sign in</Link></p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ForgotInput>({
    resolver: zodResolver(forgotSchema), defaultValues: { email: "" },
  });
  const submit = handleSubmit(async (values) => {
    const result = await requestPasswordReset(values);
    if ("error" in result) setError("root", { message: result.error });
    else setSentTo(values.email);
  });
  if (sentTo) return <CheckInbox email={sentTo}>If an account exists, we sent a password reset link to</CheckInbox>;
  return (
    <>
      <AuthHeading title="Reset your password">Enter your account email and we&apos;ll send you a reset link.</AuthHeading>
      <form method="post" onSubmit={submit} noValidate className="grid gap-5">
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Button size="lg" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send reset link"}</Button>
      </form>
      <p className="mt-6 text-sm"><Link href="/login" className={link}>Back to sign in</Link></p>
    </>
  );
}

export function NewPasswordForm({ redirectTo }: { redirectTo?: "/dashboard" }) {
  const router = useRouter();
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<PasswordInput>({
    resolver: zodResolver(passwordSchema), defaultValues: { password: "", confirmPassword: "" },
  });
  const submit = handleSubmit(async (values) => {
    const result = await updatePassword(values);
    if ("error" in result) return setError("root", { message: result.error });
    toast.success("Password changed");
    reset();
    if (redirectTo) router.replace(redirectTo);
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <FormError>{errors.root?.message}</FormError>
      <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number."
        error={errors.password?.message} {...register("password")} />
      <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
      <Button className="justify-self-start" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Change password"}</Button>
    </form>
  );
}
