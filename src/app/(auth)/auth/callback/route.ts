import { type NextRequest, NextResponse } from "next/server";

import { afterSignIn } from "@/core/auth/after-sign-in";
import { loginUrlWithError, toOAuthError } from "@/core/auth/oauth";
import { safeNextPath } from "@/core/auth/route-guard";
import { createSupabaseServerClient } from "@/core/auth/supabase-server";

/**
 * End of "Sign in with Google": Supabase redirects here with a one-time `code` (or an error). The code is
 * exchanged for a session with the PKCE verifier kept in a cookie, so it only works in the browser that
 * started the sign-in. The user then goes to the (validated) page they wanted.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = searchParams.get("next");
  const code = searchParams.get("code");
  const failTo = (error: Parameters<typeof loginUrlWithError>[0]) =>
    NextResponse.redirect(new URL(loginUrlWithError(error, next), origin));

  if (!code) {
    return failTo(toOAuthError(searchParams));
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("Could not finish the Google sign-in", error);
    return failTo("oauthFailed");
  }

  await afterSignIn(data.user.id);
  return NextResponse.redirect(new URL(safeNextPath(next), origin));
}
