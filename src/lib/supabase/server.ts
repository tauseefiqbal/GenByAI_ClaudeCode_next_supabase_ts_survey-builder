import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";

function assertConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and fill in your project's URL and publishable key.",
    );
  }
}

/** Client acting as the signed-in user. Row Level Security applies to every query. */
export async function createClient() {
  // Read cookies first: it marks the page as dynamic, so builds work without settings.
  const cookieStore = await cookies();
  assertConfigured();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot write cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Session-less client for public survey pages. Can only call the public database functions. */
export function createPublicClient() {
  assertConfigured();
  return createPlainClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
