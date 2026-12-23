import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/forms";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  return <LoginForm next={safePath((await searchParams).next)} />;
}
