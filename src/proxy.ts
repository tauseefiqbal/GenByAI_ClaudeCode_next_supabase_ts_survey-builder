import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";

const GUEST_ONLY = ["/login", "/signup", "/forgot-password"];

/** Refreshes the Supabase session cookie and guards signed-in routes. */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const guestOnly = GUEST_ONLY.includes(pathname);
  if (!isSupabaseConfigured) {
    return guestOnly ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  if (signedIn !== guestOnly) return response;

  const target = new URL(signedIn ? "/dashboard" : "/login", request.url);
  if (!signedIn) target.searchParams.set("next", pathname + search);
  const redirect = NextResponse.redirect(target);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = {
  matcher: [
    "/dashboard/:path*", "/surveys/:path*", "/settings/:path*",
    "/reset-password", "/login", "/signup", "/forgot-password",
  ],
};
