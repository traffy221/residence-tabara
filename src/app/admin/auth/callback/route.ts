import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";

/** Retour du lien magique Supabase : échange du code contre une session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const url = request.nextUrl.clone();
  url.search = "";
  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/admin/login";
  url.searchParams.set("error", "link");
  return NextResponse.redirect(url);
}
