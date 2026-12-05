import "server-only";
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 리얼해브 서버가 직접 연결하는 소셜 로그인(카카오·네이버·Google) 공용 처리
// 흐름(웹): start(위조 방지값 쿠키 → 회사 로그인 화면) → callback(값 확인 → 회원 정보 → 회원 찾기·만들기 → 로그인)
// 흐름(앱): 앱이 휴대폰 브라우저로 start?app=<확인값> 을 엶 → callback 에서 로그인 대신 "앱 로그인 코드"를 만들어
//          앱으로 돌려보냄(kr.co.realhave.app://auth?code=…) → 앱 화면이 /auth/app-login 으로 코드를 내고 로그인
//          코드는 3분 안에 1번, 로그인을 시작한 그 앱(쿠키에 든 비밀값)에서만 쓸 수 있음

export type DirectProvider = "kakao" | "naver" | "google";

const COOKIE_MAX_AGE = 600; // 10분 안에 로그인을 마쳐야 함
export const APP_SCHEME = "kr.co.realhave.app";
export const APP_NONCE_COOKIE = "app_login_nonce"; // 앱 화면(WebView)에만 있는 비밀값
const APP_CODE_TTL_MS = 3 * 60 * 1000;
const B64URL_43 = /^[A-Za-z0-9_-]{43}$/; // sha256 을 base64url 로 쓴 길이

export function randomToken(bytes = 16) {
  return randomBytes(bytes).toString("base64url");
}

// PKCE: 로그인 도중 코드를 가로채도 쓸 수 없게 하는 값
export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

// 시작: 쿠키에 위조 방지값·돌아갈 주소(·앱 확인값)를 저장하고 회사 로그인 화면으로 보냄
export function startRedirect(
  request: NextRequest,
  provider: DirectProvider,
  authorize: URL,
  values: Record<string, string>,
) {
  const url = request.nextUrl;
  const res = NextResponse.redirect(authorize);
  const cookie = { httpOnly: true, secure: url.protocol === "https:", sameSite: "lax" as const, path: "/", maxAge: COOKIE_MAX_AGE };
  res.cookies.set(`${provider}_next`, safeNext(url.searchParams.get("next"), "/"), cookie);
  for (const [k, v] of Object.entries(values)) res.cookies.set(`${provider}_${k}`, v, cookie);
  // 앱에서 시작한 로그인: 앱이 만든 확인값(비밀값의 sha256)을 기억
  const app = url.searchParams.get("app");
  if (app && B64URL_43.test(app)) res.cookies.set(`${provider}_app`, app, cookie);
  else res.cookies.delete(`${provider}_app`);
  return res;
}

// 돌아왔을 때: 쿠키 읽기 + 성공/실패 처리 (쿠키는 항상 지움)
export function callbackHelpers(request: NextRequest, provider: DirectProvider, keys: string[]) {
  const url = request.nextUrl;
  const allKeys = [...keys, "next", "app"];
  const saved = Object.fromEntries(keys.map((k) => [k, request.cookies.get(`${provider}_${k}`)?.value]));
  const next = safeNext(request.cookies.get(`${provider}_next`)?.value, "/");
  const appChallenge = request.cookies.get(`${provider}_app`)?.value;
  const isApp = Boolean(appChallenge && B64URL_43.test(appChallenge));

  const clear = <T extends NextResponse>(res: T) => {
    for (const k of allKeys) res.cookies.delete(`${provider}_${k}`);
    return res;
  };
  const done = (to: URL) => clear(NextResponse.redirect(to));
  const fail = (reason: string) => {
    console.error(`[auth/${provider}]`, reason);
    const r = `${provider}: ${reason}`.slice(0, 200);
    // 앱에서 시작했으면 오류도 앱으로 돌려보냄 (브라우저에 남지 않게)
    if (isApp) return clear(appReturnPage(`${APP_SCHEME}://auth?error=${encodeURIComponent(r)}`, "로그인을 마치지 못했어요."));
    const to = new URL("/login", url.origin);
    to.searchParams.set("error", "social");
    to.searchParams.set("reason", r);
    return done(to);
  };
  // 위조 방지값 확인. 원인 구분: 쿠키 없음(다른 브라우저·앱으로 돌아옴/10분 초과) vs 값 다름(버튼을 두 번 누름 등)
  const checkState = (state: string | null, code: string | null): string | null => {
    if (!code || !state) return "state mismatch (no code)";
    if (!saved.state) return `state mismatch (no cookie @ ${url.host})`;
    if (state !== saved.state) return "state mismatch (different)";
    return null;
  };

  // 회사가 확인해 준 이메일로 로그인 마무리 (웹: 바로 로그인 / 앱: 앱 로그인 코드를 만들어 앱으로)
  const finish = async (email: string, metadata: Record<string, string>) => {
    const ensured = await ensureUser(email, metadata);
    if (!ensured.ok) return fail(ensured.reason);
    if (isApp) {
      const code = sealAppCode({ e: email, c: appChallenge!, n: next, x: Date.now() + APP_CODE_TTL_MS });
      if (!code) return fail("server key missing");
      return clear(appReturnPage(`${APP_SCHEME}://auth?code=${encodeURIComponent(code)}`, "로그인되었어요."));
    }
    const result = await signInByEmail(email);
    if (!result.ok) return fail(result.reason);
    return done(afterLogin(url.origin, next, result.needsOnboarding));
  };

  return { url, saved, next, done, fail, checkState, finish };
}

// 같은 이메일의 회원이 없으면 만듦 (이메일 가입·다른 소셜 가입과 같은 이메일이면 같은 계정)
async function ensureUser(
  email: string,
  metadata: Record<string, string>,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "server key missing" };
  }
  const { error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true, // 로그인 회사가 확인한 이메일
    user_metadata: metadata,
  });
  if (error && !/already|exists|registered/i.test(error.message)) return { ok: false, reason: error.message };
  return { ok: true };
}

// 이 요청의 브라우저(또는 앱 화면)를 그 이메일 회원으로 로그인시킴 (쿠키)
export async function signInByEmail(
  email: string,
): Promise<{ ok: true; needsOnboarding: boolean } | { ok: false; reason: string }> {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return { ok: false, reason: "server key missing" };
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

// ── 앱 로그인 코드 (암호화된 짧은 증표: 이메일·앱 확인값·돌아갈 주소·만료시각) ──────────────
type AppCode = { e: string; c: string; n: string; x: number };

function appCodeKey(): Buffer | null {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return null;
  return Buffer.from(hkdfSync("sha256", secret, "realhave-app-login", "v1", 32));
}

function sealAppCode(payload: AppCode): string | null {
  const key = appCodeKey();
  if (!key) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

// 앱 화면에서 받은 코드를 풀고, 그 앱의 비밀값과 맞는지·만료됐는지 확인
export function openAppCode(code: string, nonce: string | undefined): { ok: true; email: string; next: string } | { ok: false; reason: string } {
  const key = appCodeKey();
  if (!key) return { ok: false, reason: "server key missing" };
  let payload: AppCode;
  try {
    const raw = Buffer.from(code, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    payload = JSON.parse(text) as AppCode;
  } catch {
    return { ok: false, reason: "bad code" };
  }
  if (!payload.x || Date.now() > payload.x) return { ok: false, reason: "code expired" };
  if (!nonce) return { ok: false, reason: "no app nonce" };
  const expected = Buffer.from(payload.c);
  const actual = Buffer.from(pkceChallenge(nonce));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return { ok: false, reason: "nonce mismatch" };
  return { ok: true, email: payload.e, next: safeNext(payload.n, "/") };
}

// 휴대폰 브라우저에 잠깐 보이는 "앱으로 돌아가기" 화면 (자동으로 앱을 열고, 안 열리면 버튼)
function appReturnPage(deepLink: string, title: string) {
  const href = deepLink.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>리얼해브</title>
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;
font-family:-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;background:#FBF8F3;color:#2A1A22;text-align:center;padding:24px;box-sizing:border-box}
h1{font-family:Georgia,serif;color:#4A1A35;margin:0;font-size:26px}p{margin:0;color:#6B5A62}
a{display:inline-block;padding:14px 28px;border-radius:12px;background:#4A1A35;color:#fff;text-decoration:none;font-weight:700}</style>
</head><body><h1>Real HAVE</h1><p>${title}</p><a href="${href}">리얼해브 앱으로 돌아가기</a>
<script>location.href=${JSON.stringify(deepLink).replace(/</g, "\\u003c")};</script></body></html>`;
  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
