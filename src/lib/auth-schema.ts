import { z } from "zod";

const email = z.email("Enter an email address like name@example.com.").max(254);
export const fullName = z.string().trim().min(1, "Enter your name.").max(100, "Keep your name under 100 characters.");
const newPassword = z.string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .regex(/[a-z]/i, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const matches = (value: { password: string; confirmPassword: string }) => value.password === value.confirmPassword;
const mismatch = { path: ["confirmPassword"], message: "The passwords don't match." };

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) });
export const signupSchema = z.object({
  fullName, email, password: newPassword, confirmPassword: z.string(),
  terms: z.boolean().refine(Boolean, "Accept the terms to create an account."),
}).refine(matches, mismatch);
export const forgotSchema = z.object({ email });
export const passwordSchema = z.object({ password: newPassword, confirmPassword: z.string() }).refine(matches, mismatch);
export const profileSchema = z.object({ fullName });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotInput = z.infer<typeof forgotSchema>;
export type PasswordInput = z.infer<typeof passwordSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
