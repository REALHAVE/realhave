import type { NextRequest } from "next/server";
import { callbackHelpers } from "@/lib/auth/server-login";

type KakaoUser = {
  id?: number;
  kakao_account?: {
    email?: string;
    is_email_valid?: boolean;
    is_email_verified?: boolean;
    profile?: { nickname?: string };
  };
};

// 카카오 로그인에서 돌아오는 주소
//  1) 위조 방지값 확인 → 2) 카카오에서 회원 정보(이메일·별명) 받기
//  3) 같은 이메일의 리얼해브 회원을 찾거나 새로 만들고 → 4) 로그인 처리(앱이면 앱으로)
// 예전(Supabase 경유)에 카카오로 가입한 회원도 같은 이메일이라 그대로 같은 계정으로 로그인됨
export async function GET(request: NextRequest) {
  const { url, fail, checkState, finish } = callbackHelpers(request, "kakao", ["state"]);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error")) return fail(url.searchParams.get("error_description") ?? "cancelled");
  const stateErr = checkState(state, code);
  if (stateErr) return fail(stateErr);

  const clientId = process.env.KAKAO_REST_API_KEY;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET; // 카카오에서 Client Secret 을 켠 경우만
  if (!clientId) return fail("not configured");

  // 2) 카카오 토큰 → 회원 정보
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: clientId,
    redirect_uri: `${url.origin}/auth/kakao/callback`,
    code: code!,
  });
  if (clientSecret) body.set("client_secret", clientSecret);
  const tokenRes = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body,
    cache: "no-store",
  });
  const token = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!token.access_token) return fail(token.error_description ?? token.error ?? "token error");

  const meRes = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  const me = (await meRes.json().catch(() => ({}))) as KakaoUser;
  const account = me.kakao_account;
  const email = account?.email?.trim().toLowerCase();
  if (!me.id || !email) return fail("email not provided (카카오 동의항목에서 카카오계정(이메일)을 필수로)");
  // 확인 안 된 이메일로 남의 계정에 들어가는 것을 막음
  if (account?.is_email_valid === false || account?.is_email_verified !== true) return fail("email not verified");

  // 3)·4) 회원 찾기·만들기 + 로그인(앱이면 앱으로)
  return finish(email, {
    nickname: account?.profile?.nickname || "",
    provider: "kakao",
    kakao_id: String(me.id),
  });
}
