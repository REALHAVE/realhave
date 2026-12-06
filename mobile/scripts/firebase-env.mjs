// Firebase 서비스 계정 키(JSON 파일)를 .env.local 의 FIREBASE_SERVICE_ACCOUNT=<base64 한 줄> 로 넣는 도구
// 비밀 내용은 화면에 출력하지 않음. 사용: node mobile/scripts/firebase-env.mjs <키 JSON 경로> <.env.local 경로>
import fs from "node:fs";

const [jsonPath, envPath] = process.argv.slice(2);
if (!jsonPath || !envPath) {
  console.error("사용법: node firebase-env.mjs <서비스계정.json> <.env.local>");
  process.exit(1);
}
const sa = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
if (sa.type !== "service_account" || !sa.project_id || !sa.client_email || !sa.private_key) {
  console.error("서비스 계정 키 파일이 아닙니다.");
  process.exit(1);
}
const line = `FIREBASE_SERVICE_ACCOUNT=${Buffer.from(JSON.stringify(sa)).toString("base64")}`;
let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
if (/^FIREBASE_SERVICE_ACCOUNT=.*$/m.test(env)) {
  env = env.replace(/^FIREBASE_SERVICE_ACCOUNT=.*$/m, line);
} else {
  if (env && !env.endsWith("\n")) env += "\n";
  env += `\n# 푸시 알림 (Firebase 서비스 계정 키, base64) — 서버 전용 비밀\n${line}\n`;
}
fs.writeFileSync(envPath, env);
console.log(`ok: project=${sa.project_id}, 길이=${line.length}자 (내용은 표시하지 않음)`);
