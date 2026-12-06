import "server-only";
import { createSign } from "node:crypto";

// 앱 푸시 알림 보내기 (Firebase Cloud Messaging HTTP v1)
// 환경변수 FIREBASE_SERVICE_ACCOUNT = Firebase "서비스 계정 비공개 키" JSON 파일 내용을 base64 로 바꾼 한 줄
// (서버 전용 비밀 — 화면 코드에서는 쓸 수 없음)

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    const text = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const j = JSON.parse(text) as Partial<ServiceAccount>;
    if (!j.project_id || !j.client_email || !j.private_key) return null;
    return { project_id: j.project_id, client_email: j.client_email, private_key: j.private_key.replace(/\\n/g, "\n") };
  } catch {
    return null;
  }
}

// Google 접근 토큰 (약 1시간 유효 → 50분 동안 재사용)
let cached: { token: string; until: number } | null = null;

async function accessToken(sa: ServiceAccount): Promise<string | null> {
  if (cached && Date.now() < cached.until) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number };
  if (!j.access_token) {
    console.error("[push] google token error", res.status);
    return null;
  }
  cached = { token: j.access_token, until: Date.now() + Math.min(j.expires_in ?? 3600, 3000) * 1000 };
  return j.access_token;
}

export type PushMessage = {
  title: string;
  body: string;
  url: string; // 알림을 누르면 열 화면 (예: /chat/방ID)
  group?: string; // 같은 대화방 알림은 하나로 묶음
};

// 한 사람의 여러 휴대폰으로 보냄. 더 이상 쓰지 않는 알림 주소 목록을 돌려줌(지우도록)
export async function sendPush(tokens: string[], msg: PushMessage): Promise<{ sent: number; dead: string[] }> {
  const sa = serviceAccount();
  if (!sa || tokens.length === 0) return { sent: 0, dead: [] };
  const token = await accessToken(sa);
  if (!token) return { sent: 0, dead: [] };

  const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const dead: string[] = [];
  let sent = 0;
  await Promise.all(
    tokens.map(async (to) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token: to,
            notification: { title: msg.title, body: msg.body },
            data: { url: msg.url },
            android: {
              priority: "high",
              notification: { channel_id: "chat", tag: msg.group, sound: "default" },
            },
            apns: { payload: { aps: { sound: "default", "thread-id": msg.group } } },
          },
        }),
        cache: "no-store",
      });
      if (res.ok) {
        sent++;
        return;
      }
      const err = (await res.json().catch(() => ({}))) as { error?: { status?: string; details?: { errorCode?: string }[] } };
      const code = err.error?.details?.find((d) => d.errorCode)?.errorCode ?? err.error?.status;
      if (res.status === 404 || code === "UNREGISTERED" || code === "INVALID_ARGUMENT") dead.push(to);
      else console.error("[push] send error", res.status, code);
    }),
  );
  return { sent, dead };
}
