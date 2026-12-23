import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/forms";

export const metadata: Metadata = {
  title: "Create a free account",
  description: "Sign up to create unlimited surveys, collect responses and analyze results for free.",
};

export default function SignupPage() {
  return <SignupForm />;
}
