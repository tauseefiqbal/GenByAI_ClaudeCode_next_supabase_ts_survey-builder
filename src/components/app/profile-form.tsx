"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { updateProfile } from "@/app/(app)/actions";
import { FormError, TextField } from "@/components/auth/fields";
import { Button } from "@/components/ui/button";
import { profileSchema, type ProfileInput } from "@/lib/auth-schema";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema), defaultValues: { fullName },
  });
  const submit = handleSubmit(async (values) => {
    const result = await updateProfile(values);
    if ("error" in result) setError("root", { message: result.error });
    else toast.success("Profile saved");
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <FormError>{errors.root?.message}</FormError>
      <TextField label="Full name" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
      <TextField label="Email" value={email} readOnly className="bg-muted" />
      <Button className="justify-self-start" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save profile"}</Button>
    </form>
  );
}
