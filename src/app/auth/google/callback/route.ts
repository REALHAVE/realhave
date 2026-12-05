import type { NextRequest } from "next/server";
import { afterLogin, callbackHelpers, loginByVerifiedEmail } from "@/lib/auth/server-login";

type GoogleProfile = {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  given_name?: string;
};

// Google 로그인에서 돌아오는 주소
//  1) 위조 방지값 확인 → 2) Google에서 회원 정보(이메일·이름) 받기
//  3) 같은 이메일의 리얼해브 회원을 찾거나 새로 만들고 → 4) 로그인 처리 (쿠키)
// 예전(Supabase 경유)에 Google로 가입한 회원도 같은 이메일이라 그대로 같은 계정으로 로그인됨
export async function GET(request: NextRequest) {
  const { url, saved, next, done, fail, checkState } = callbackHelpers(request, "google", ["state", "verifier"]);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error")) return fail(url.searchParams.get("error") ?? "cancelled");
  const stateErr = checkState(state, code);
  if (stateErr) return fail(stateErr);
  if (!saved.verifier) return fail("verifier missing");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("not configured");

  // 2) Google 토큰 → 회원 정보
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: code!,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${url.origin}/auth/google/callback`,
      code_verifier: saved.verifier,
    }),
    cache: "no-store",
  });
  const token = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!token.access_token) return fail(token.error_description ?? token.error ?? "token error");

  const meRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  const profile = (await meRes.json().catch(() => ({}))) as GoogleProfile;
  const email = profile.email?.trim().toLowerCase();
  if (!profile.sub || !email) return fail("email not provided");
  // 확인 안 된 이메일로 남의 계정에 들어가는 것을 막음
  if (profile.email_verified !== true) return fail("email not verified");

  // 3)·4) 회원 찾기·만들기 + 로그인
  const result = await loginByVerifiedEmail(email, {
    nickname: profile.name || profile.given_name || "",
    provider: "google",
    google_id: profile.sub,
  });
  if (!result.ok) return fail(result.reason);
  return done(afterLogin(url.origin, next, result.needsOnboarding));
}
