import { NextResponse, type NextRequest } from "next/server";
import { randomToken, startRedirect } from "@/lib/auth/server-login";

// 카카오 로그인 시작 (리얼해브 서버가 직접 연결 — 앱에서도 쓸 수 있게)
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const clientId = process.env.KAKAO_REST_API_KEY;
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=social&reason=kakao-not-configured", url.origin));
  }

  const state = randomToken();
  const authorize = new URL("https://kauth.kakao.com/oauth/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}/auth/kakao/callback`);
  authorize.searchParams.set("state", state);
  return startRedirect(request, "kakao", authorize, { state });
}
