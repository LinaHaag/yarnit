import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/lib/supabase-auth";

/** Rückkehr aus Mail-Links (Bestätigen, Passwort zurücksetzen) und von Apple / Google. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const weiter = searchParams.get("weiter") ?? "/";
  const ziel = weiter.startsWith("/") && !weiter.startsWith("//") ? weiter : "/";
  if (code) {
    const supabase = await authClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${ziel}`);
  }
  return NextResponse.redirect(`${origin}/login?fehler=link`);
}
