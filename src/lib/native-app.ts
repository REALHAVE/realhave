// 리얼해브 앱(Capacitor) 안에서 열렸을 때만 쓰는 도우미 (일반 브라우저에서는 아무것도 안 함)
// 앱은 www.realhave.co.kr 을 그대로 띄우고, Capacitor 가 window.Capacitor 로 앱 기능(브라우저 열기 등)을 넣어 줌
// → 웹 코드에 앱 라이브러리를 추가하지 않고 window.Capacitor.Plugins 로 바로 호출

type Listener = { remove: () => Promise<void> };
type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Browser?: { open: (o: { url: string; presentationStyle?: string }) => Promise<void>; close: () => Promise<void> };
    App?: {
      addListener: (event: "appUrlOpen", cb: (e: { url: string }) => void) => Promise<Listener> | Listener;
      getLaunchUrl: () => Promise<{ url?: string } | undefined>;
    };
  };
};

function cap(): CapacitorGlobal | null {
  if (typeof window === "undefined") return null;
  const c = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return c?.isNativePlatform?.() ? c : null;
}

export function isNativeApp() {
  return cap() !== null;
}

export const APP_SCHEME = "kr.co.realhave.app";
const NONCE_COOKIE = "app_login_nonce";

function base64url(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// 앱에서 소셜 로그인 시작: 앱 화면에만 비밀값을 남기고(쿠키), 그 sha256 을 들고 휴대폰 브라우저로 로그인하러 감
export async function startAppSocialLogin(provider: string, next: string): Promise<boolean> {
  const c = cap();
  const browser = c?.Plugins?.Browser;
  if (!browser) return false;
  const nonce = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce))));
  document.cookie = `${NONCE_COOKIE}=${nonce}; Path=/; Max-Age=600; Secure; SameSite=Lax`;
  const url = `${location.origin}/auth/${provider}/start?next=${encodeURIComponent(next)}&app=${challenge}`;
  await browser.open({ url, presentationStyle: "popover" });
  return true;
}

// 브라우저에서 로그인을 마치고 kr.co.realhave.app://auth?code=… 로 돌아오면 앱 화면에서 로그인 마무리
function handleAppUrl(raw: string | undefined) {
  if (!raw || !raw.startsWith(`${APP_SCHEME}://auth`)) return false;
  let params: URLSearchParams;
  try {
    params = new URL(raw).searchParams;
  } catch {
    return false;
  }
  const q = new URLSearchParams();
  const code = params.get("code");
  const error = params.get("error");
  if (code) q.set("code", code);
  else if (error) q.set("error", error);
  else return false;
  cap()?.Plugins?.Browser?.close().catch(() => {}); // iPhone: 열려 있는 로그인 창 닫기 (Android 는 자동)
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 서버 라우트(로그인 쿠키 설정)로 전체 이동
  location.assign(`/auth/app-login?${q.toString()}`);
  return true;
}

// 앱이 켜질 때 한 번 등록 (루트 레이아웃의 AppBridge 에서 호출)
export function registerAppUrlHandler(): () => void {
  const app = cap()?.Plugins?.App;
  if (!app) return () => {};
  let listener: Listener | null = null;
  let removed = false;
  Promise.resolve(app.addListener("appUrlOpen", (e) => handleAppUrl(e.url))).then((l) => {
    if (removed) l.remove();
    else listener = l;
  });
  // 로그인 중에 앱이 꺼졌다가 링크로 다시 켜진 경우
  app.getLaunchUrl().then((r) => handleAppUrl(r?.url)).catch(() => {});
  return () => {
    removed = true;
    listener?.remove();
  };
}
