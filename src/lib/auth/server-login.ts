import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 리얼해브 서버가 직접 연결하는 소셜 로그인(네이버·Google) 공용 처리
// 흐름: start(위조 방지값 쿠키 저장 → 회사 로그인 화면) → callback(값 확인 → 회원 정보 → 회원 찾기·만들기 → 로그인)

type Provider = "naver" | "google";

const COOKIE_MAX_AGE = 600; // 10분 안에 로그인을 마쳐야 함

export function randomToken(bytes = 16) {
  return randomBytes(bytes).toString("base64url");
}

// PKCE: 로그인 도중 코드를 가로채도 쓸 수 없게 하는 값 (Google)
export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

// 시작: 쿠키에 위조 방지값·돌아갈 주소를 저장하고 회사 로그인 화면으로 보냄
export function startRedirect(
  request: NextRequest,
  provider: Provider,
  authorize: URL,
  values: Record<string, string>,
) {
  const url = request.nextUrl;
  const res = NextResponse.redirect(authorize);
  const cookie = { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax" as const, path: "/", maxAge: COOKIE_MAX_AGE };
  res.cookies.set(`${provider}_next`, safeNext(url.searchParams.get("next"), "/"), cookie);
  for (const [k, v] of Object.entries(values)) res.cookies.set(`${provider}_${k}`, v, cookie);
  return res;
}

// 돌아왔을 때: 쿠키 읽기 + 성공/실패 이동 (쿠키는 항상 지움)
export function callbackHelpers(request: NextRequest, provider: Provider, keys: string[]) {
  const url = request.nextUrl;
  const saved = Object.fromEntries(keys.map((k) => [k, request.cookies.get(`${provider}_${k}`)?.value]));
  const next = safeNext(request.cookies.get(`${provider}_next`)?.value, "/");

  const done = (to: URL) => {
    const res = NextResponse.redirect(to);
    for (const k of [...keys, "next"]) res.cookies.delete(`${provider}_${k}`);
    return res;
  };
  const fail = (reason: string) => {
    console.error(`[auth/${provider}]`, reason);
    const to = new URL("/login", url.origin);
    to.searchParams.set("error", "social");
    to.searchParams.set("reason", `${provider}: ${reason}`.slice(0, 200));
    return done(to);
  };
  // 위조 방지값 확인. 원인 구분: 쿠키 없음(다른 브라우저·앱으로 돌아옴/10분 초과) vs 값 다름(버튼을 두 번 누름 등)
  const checkState = (state: string | null, code: string | null): string | null => {
    if (!code || !state) return "state mismatch (no code)";
    if (!saved.state) return `state mismatch (no cookie @ ${url.host})`;
    if (state !== saved.state) return "state mismatch (different)";
    return null;
  };
  return { url, saved, next, done, fail, checkState };
}

// 회사가 확인해 준 이메일로 리얼해브 회원을 찾거나 만들고 로그인 처리(쿠키)까지 함
// 같은 이메일의 기존 회원이 있으면 그 계정으로 로그인 (이메일 가입·다른 소셜 가입 모두 같은 계정)
export async function loginByVerifiedEmail(
  email: string,
  metadata: Record<string, string>,
): Promise<{ ok: true; needsOnboarding: boolean } | { ok: false; reason: string }> {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "server key missing" };
  }
  const { error: createErr } = await admin.auth.admin.createUser({
    email,
    email_confirm: true, // 로그인 회사가 확인한 이메일
    user_metadata: metadata,
  });
  if (createErr && !/already|exists|registered/i.test(createErr.message)) {
    return { ok: false, reason: createErr.message };
  }

  // 일회용 로그인 토큰을 만들어 바로 사용 (메일은 보내지 않음)
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkErr || !tokenHash) return { ok: false, reason: linkErr?.message ?? "link error" };

  const supabase = await createClient();
  const { error: verifyErr } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (verifyErr) return { ok: false, reason: verifyErr.message };

  // 처음 가입이면 추가 정보 입력(휴대폰번호·약관 동의)
  const { data } = await supabase.rpc("my_profile_status");
  const status = (Array.isArray(data) ? data[0] : data) as { needs_onboarding: boolean } | null;
  return { ok: true, needsOnboarding: Boolean(status?.needs_onboarding) };
}

// 로그인 후 이동할 곳
export function afterLogin(origin: string, next: string, needsOnboarding: boolean) {
  return needsOnboarding
    ? new URL(`/signup/complete?next=${encodeURIComponent(next)}`, origin)
    : new URL(next, origin);
}
