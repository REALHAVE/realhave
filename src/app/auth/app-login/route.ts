import { NextResponse, type NextRequest } from "next/server";
import { afterLogin, APP_NONCE_COOKIE, openAppCode, signInByEmail } from "@/lib/auth/server-login";

// 앱 전용: 휴대폰 브라우저에서 소셜 로그인을 마치고 돌아온 "앱 로그인 코드"를 앱 화면(WebView)에서 내고 로그인
// 코드는 3분 안에, 로그인을 시작한 그 앱 화면의 비밀값(쿠키)과 맞을 때만 통과 → 다른 앱이 가로채도 못 씀
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const nonce = request.cookies.get(APP_NONCE_COOKIE)?.value;

  const finish = (to: URL) => {
    const res = NextResponse.redirect(to);
    res.cookies.delete(APP_NONCE_COOKIE); // 한 번 쓰면 끝
    return res;
  };
  const fail = (reason: string) => {
    console.error("[auth/app-login]", reason);
    const to = new URL("/login", url.origin);
    to.searchParams.set("error", "social");
    to.searchParams.set("reason", `app: ${reason}`.slice(0, 200));
    return finish(to);
  };

  // 브라우저 쪽에서 실패해 오류만 들고 돌아온 경우
  const error = url.searchParams.get("error");
  if (error) return fail(error);

  const code = url.searchParams.get("code");
  if (!code) return fail("no code");
  const opened = openAppCode(code, nonce);
  if (!opened.ok) return fail(opened.reason);

  const result = await signInByEmail(opened.email);
  if (!result.ok) return fail(result.reason);
  return finish(afterLogin(url.origin, opened.next, result.needsOnboarding));
}
