import { NextResponse, type NextRequest } from "next/server";
import { randomToken, startRedirect } from "@/lib/auth/server-login";

// 네이버 로그인 시작: 위조 방지값(state)을 쿠키에 저장하고 네이버 로그인 화면으로 보냄
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const clientId = process.env.NAVER_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=social&reason=naver-not-configured", url.origin));
  }

  const state = randomToken();
  const authorize = new URL("https://nid.naver.com/oauth2.0/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}/auth/naver/callback`);
  authorize.searchParams.set("state", state);
  return startRedirect(request, "naver", authorize, { state });
}
