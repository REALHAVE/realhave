import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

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
  const url = request.nextUrl;
  const savedState = request.cookies.get("naver_state")?.value;
  const next = safeNext(request.cookies.get("naver_next")?.value, "/");

  const done = (to: URL) => {
    const res = NextResponse.redirect(to);
    res.cookies.delete("naver_state");
    res.cookies.delete("naver_next");
    return res;
  };
  const fail = (reason: string) => {
    console.error("[auth/naver]", reason);
    const to = new URL("/login", url.origin);
    to.searchParams.set("error", "social");
    to.searchParams.set("reason", `naver: ${reason}`.slice(0, 200));
    return done(to);
  };

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error")) return fail(url.searchParams.get("error_description") ?? "cancelled");
  // 원인 구분: 쿠키 없음(다른 브라우저·앱으로 돌아옴/10분 초과) vs 값 다름(로그인 버튼을 두 번 누름 등)
  if (!code || !state) return fail("state mismatch (no code)");
  if (!savedState) return fail(`state mismatch (no cookie @ ${url.host})`);
  if (state !== savedState) return fail("state mismatch (different)");

  const clientId = process.env.NAVER_CLIENT_ID;
  const clientSecret = process.env.NAVER_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("not configured");

  // 2) 네이버 토큰 → 회원 정보
  const tokenUrl = new URL("https://nid.naver.com/oauth2.0/token");
  tokenUrl.searchParams.set("grant_type", "authorization_code");
  tokenUrl.searchParams.set("client_id", clientId);
  tokenUrl.searchParams.set("client_secret", clientSecret);
  tokenUrl.searchParams.set("code", code);
  tokenUrl.searchParams.set("state", state);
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

  // 3) 회원 찾기·만들기 (같은 이메일이면 기존 회원으로 로그인)
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return fail("server key missing");
  }
  const { error: createErr } = await admin.auth.admin.createUser({
    email,
    email_confirm: true, // 네이버가 확인한 이메일
    user_metadata: {
      nickname: profile.nickname || profile.name || "",
      phone: profile.mobile || "",
      provider: "naver",
      naver_id: profile.id,
    },
  });
  if (createErr && !/already|exists|registered/i.test(createErr.message)) return fail(createErr.message);

  // 4) 로그인 처리: 일회용 로그인 토큰을 만들어 바로 사용 (메일은 보내지 않음)
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkErr || !tokenHash) return fail(linkErr?.message ?? "link error");

  const supabase = await createClient();
  const { error: verifyErr } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (verifyErr) return fail(verifyErr.message);

  // 처음 가입이면 추가 정보 입력 (휴대폰번호는 네이버 값으로 미리 채워짐)
  const { data } = await supabase.rpc("my_profile_status");
  const status = (Array.isArray(data) ? data[0] : data) as { needs_onboarding: boolean } | null;
  if (status?.needs_onboarding) {
    return done(new URL(`/signup/complete?next=${encodeURIComponent(next)}`, url.origin));
  }
  return done(new URL(next, url.origin));
}
