import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";

// 네이버 로그인 시작: 위조 방지값(state)을 만들어 쿠키에 저장하고 네이버 로그인 화면으로 보냄
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const clientId = process.env.NAVER_CLIENT_ID;
  const next = safeNext(url.searchParams.get("next"), "/");
  if (!clientId) {
    return NextResponse.redirect(new URL("/login?error=social&reason=naver-not-configured", url.origin));
  }

  const state = randomBytes(16).toString("hex");
  const authorize = new URL("https://nid.naver.com/oauth2.0/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}/auth/naver/callback`);
  authorize.searchParams.set("state", state);

  const res = NextResponse.redirect(authorize);
  const cookie = { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax" as const, path: "/", maxAge: 600 };
  res.cookies.set("naver_state", state, cookie);
  res.cookies.set("naver_next", next, cookie);
  return res;
}
