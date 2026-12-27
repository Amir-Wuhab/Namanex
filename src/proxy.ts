import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** Keeps the session fresh and sends signed-out visitors to sign in. Pages still check access themselves. */
export async function proxy(request: NextRequest) {
  const isPrivate = /^\/(dashboard|admin|receipts)(\/|$)/.test(request.nextUrl.pathname);
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  const toLogin = () => {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  };
  if (!isConfigured || !hasSession) return isPrivate ? toLogin() : NextResponse.next();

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
  const { data } = await supabase.auth.getUser();
  return !data.user && isPrivate ? toLogin() : response;
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
