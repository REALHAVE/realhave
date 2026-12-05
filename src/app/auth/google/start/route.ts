import { NextResponse, type NextRequest } from "next/server";
import { pkceChallenge, randomToken, startRedirect } from "@/lib/auth/server-login";

// Google 로그인 시작 (리얼해브 서버가 직접 연결 → Google 화면에 "realhave.co.kr(으)로 이동"으로 표시)
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=social&reason=google-not-configured", url.origin));
  }

  const state = randomToken();
  const verifier = randomToken(32);
  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}/auth/google/callback`);
  authorize.searchParams.set("scope", "openid email profile");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("code_challenge", pkceChallenge(verifier));
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("prompt", "select_account"); // 여러 Google 계정 중 고르기
  return startRedirect(request, "google", authorize, { state, verifier });
}
