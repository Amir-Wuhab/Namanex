import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { siteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

/** Where links in confirmation and password-reset emails land. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const code = q.get("code"), tokenHash = q.get("token_hash"), type = q.get("type");
  const supabase = await createClient();
  let ok = false;
  if (tokenHash && (type === "email" || type === "recovery")) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }
  return NextResponse.redirect(new URL(ok ? safeNext(q.get("next")) : "/login?link=failed", siteUrl));
}
