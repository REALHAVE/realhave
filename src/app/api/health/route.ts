import { connection } from "next/server";
import { serverKeyDiagnostics } from "@/lib/supabase/admin";
import { envDiagnostics } from "@/lib/supabase/env";

// 배포 사이트 설정 점검용: 환경변수가 "있는지/모양이 맞는지"만 알려줌 (값은 절대 안 보여줌)
export async function GET() {
  await connection(); // 요청 때마다 새로 확인
  return Response.json({
    // 지금 떠 있는 배포가 어느 커밋인지 (Vercel이 자동으로 넣어주는 값, 비밀 아님)
    version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
    environment: process.env.VERCEL_ENV ?? "local",
    supabase: envDiagnostics(),
    server: serverKeyDiagnostics(),
  });
}
