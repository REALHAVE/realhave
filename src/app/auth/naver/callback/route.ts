import type { NextRequest } from "next/server";
import { afterLogin, callbackHelpers, loginByVerifiedEmail } from "@/lib/auth/server-login";

type NaverProfile = {
  id: string;
  email?: string;
  nickname?: string;
  name?: string;
  mobile?: string;
};

// 네이버 로그인에서 돌아오는 주소
//  1) 위조 방지값 확인 → 2) 네이버에서 회원 정보(이메일·별명·휴대폰) 받기
//  3) 같은 이메일의 리얼해브 회원을 찾거나 새로 만들고 → 4) 로그인 처리 (쿠키)
export async function GET(request: NextRequest) {
  const { url, next, done, fail, checkState } = callbackHelpers(request, "naver", ["state"]);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error")) return fail(url.searchParams.get("error_description") ?? "cancelled");
  const stateErr = checkState(state, code);
  if (stateErr) return fail(stateErr);

  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("not configured");

  // 2) 네이버 토큰 → 회원 정보
  const tokenUrl = new URL("https://nid.naver.com/oauth2.0/token");
  tokenUrl.searchParams.set("grant_type", "authorization_code");
  tokenUrl.searchParams.set("client_id", clientId);
  tokenUrl.searchParams.set("client_secret", clientSecret);
  tokenUrl.searchParams.set("code", code!);
  tokenUrl.searchParams.set("state", state!);
  const tokenRes = await fetch(tokenUrl, { method: "POST", cache: "no-store" });
  const token = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!token.access_token) return fail(token.error_description ?? "token error");

  const meRes = await fetch("https://openapi.naver.com/v1/nid/me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  const me = (await meRes.json().catch(() => ({}))) as { response?: NaverProfile };
  const profile = me.response;
  const email = profile?.email?.trim().toLowerCase();
  if (!profile?.id || !email) return fail("email not provided (네이버 개발자센터에서 이메일을 필수 제공 항목으로 설정)");

  // 3)·4) 회원 찾기·만들기 + 로그인 (휴대폰번호는 추가 정보 입력 화면에 미리 채워짐)
  const result = await loginByVerifiedEmail(email, {
    nickname: profile.nickname || profile.name || "",
    phone: profile.mobile || "",
    provider: "naver",
    naver_id: profile.id,
  });
  if (!result.ok) return fail(result.reason);
  return done(afterLogin(url.origin, next, result.needsOnboarding));
}
