// 리얼해브 앱(Capacitor) 안에서 열렸을 때만 쓰는 도우미 (일반 브라우저에서는 아무것도 안 함)
// 앱은 www.realhave.co.kr 을 그대로 띄우고, Capacitor 가 window.Capacitor 로 앱 기능(브라우저 열기 등)을 넣어 줌
// → 웹 코드에 앱 라이브러리를 추가하지 않고 window.Capacitor.Plugins 로 바로 호출

type Listener = { remove: () => Promise<void> };
type CapacitorGlobal = {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    SplashScreen?: { hide: (o?: { fadeOutDuration?: number }) => Promise<void> };
    Browser?: { open: (o: { url: string; presentationStyle?: string }) => Promise<void>; close: () => Promise<void> };
    App?: {
      addListener: (event: "appUrlOpen", cb: (e: { url: string }) => void) => Promise<Listener> | Listener;
      getLaunchUrl: () => Promise<{ url?: string } | undefined>;
    };
    // @capacitor-firebase/messaging (앱 푸시 알림)
    FirebaseMessaging?: {
      requestPermissions: () => Promise<{ receive: string }>;
      getToken: () => Promise<{ token: string }>;
      createChannel?: (o: { id: string; name: string; description?: string; importance?: number; visibility?: number }) => Promise<void>;
      addListener: (
        event: "notificationActionPerformed" | "tokenReceived",
        cb: (e: { token?: string; notification?: { data?: Record<string, unknown> } }) => void,
      ) => Promise<Listener> | Listener;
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

// ── 푸시 알림 ─────────────────────────────────────────────────────────────
// 로그인한 회원이 앱을 열면: 알림 권한 요청 → 이 휴대폰의 알림 주소를 내 계정에 등록
// 알림을 누르면: 그 채팅방으로 이동. 로그아웃하면 서버가 push_token 쿠키로 이 휴대폰 주소를 해제
export const PUSH_TOKEN_COOKIE = "push_token";

type RegisterFn = (token: string, platform: "android" | "ios") => Promise<boolean>;

export function registerPushHandlers(register: RegisterFn): () => void {
  const c = cap();
  const fm = c?.Plugins?.FirebaseMessaging;
  if (!c || !fm) return () => {};
  const platform = c.getPlatform?.() === "ios" ? "ios" : "android";
  const listeners: Listener[] = [];
  let removed = false;
  const keep = (l: Promise<Listener> | Listener) =>
    Promise.resolve(l).then((x) => {
      if (removed) void x.remove();
      else listeners.push(x);
    });

  const save = async (token: string | undefined) => {
    if (!token) return;
    if (await register(token, platform)) {
      document.cookie = `${PUSH_TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=31536000; Secure; SameSite=Lax`;
    }
  };

  keep(
    fm.addListener("notificationActionPerformed", (e) => {
      const url = e.notification?.data?.url;
      // 우리 사이트 안의 채팅 화면만 (외부 주소로 보내는 알림은 무시)
      if (typeof url === "string" && /^\/chat\/[0-9a-f-]{36}$/i.test(url)) location.assign(url);
    }),
  );
  keep(fm.addListener("tokenReceived", (e) => void save(e.token)));

  (async () => {
    try {
      await fm.createChannel?.({ id: "chat", name: "채팅", description: "새 채팅 메시지 알림", importance: 4, visibility: 1 });
      const perm = await fm.requestPermissions();
      if (perm.receive !== "granted") return;
      const { token } = await fm.getToken();
      await save(token);
    } catch {
      // 알림을 못 켜도 앱 사용에는 지장 없음
    }
  })();

  return () => {
    removed = true;
    listeners.forEach((l) => l.remove());
  };
}

// 앱 시작 화면(와인색 R 로고)을 화면이 다 뜬 뒤에 닫기 (안 불려도 5초 뒤 자동으로 닫힘)
export function hideSplash() {
  void cap()?.Plugins?.SplashScreen?.hide({ fadeOutDuration: 250 }).catch(() => {});
}
