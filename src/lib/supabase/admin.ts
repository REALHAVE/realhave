import "server-only";
import { createClient } from "@supabase/supabase-js";

// ⚠️ 모든 보안 규칙을 통과하는 "비밀 키" 연결. 서버 전용(server-only)이라 화면 코드에서는 불러올 수 없음.
// 지금은 서버 직접 소셜 로그인(카카오·네이버·Google·앱 로그인, src/lib/auth/server-login.ts)과 푸시 알림(/api/push/message)에만 사용. 다른 곳에 함부로 쓰지 말 것.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_SECRET_KEY 환경변수가 없습니다");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// 점검용: 비밀 키·네이버 키가 들어 있는지만 확인 (값은 절대 내보내지 않음)
export function serverKeyDiagnostics() {
  const secret = process.env.SUPABASE_SECRET_KEY ?? "";
  return {
    SUPABASE_SECRET_KEY: !secret
      ? "missing"
      : secret.startsWith("sb_secret_") || secret.startsWith("eyJ")
        ? "ok"
        : "bad_format",
    NAVER_CLIENT_ID: process.env.NAVER_CLIENT_ID ? "ok" : "missing",
    NAVER_CLIENT_SECRET: process.env.NAVER_CLIENT_SECRET ? "ok" : "missing",
    GOOGLE_CLIENT_ID: !process.env.GOOGLE_CLIENT_ID
      ? "missing"
      : process.env.GOOGLE_CLIENT_ID.trim().endsWith(".apps.googleusercontent.com")
        ? "ok"
        : "bad_format",
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? "ok" : "missing",
    KAKAO_REST_API_KEY: process.env.KAKAO_REST_API_KEY ? "ok" : "missing",
    KAKAO_CLIENT_SECRET: process.env.KAKAO_CLIENT_SECRET ? "ok" : "missing (카카오에서 Client Secret 을 안 켰으면 정상)",
    FIREBASE_SERVICE_ACCOUNT: !process.env.FIREBASE_SERVICE_ACCOUNT ? "missing" : firebaseOk() ? "ok" : "bad_format",
  };
}

// 푸시 알림용 Firebase 서비스 계정(base64 JSON) 모양만 확인
function firebaseOk() {
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT!.trim();
    const j = JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
    return Boolean(j.project_id && j.client_email && j.private_key);
  } catch {
    return false;
  }
}
