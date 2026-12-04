// 소셜 로그인 버튼 설정.
// 각 회사(카카오·네이버·Apple·Google) 개발자 사이트와 Supabase(또는 서버) 설정을 마친 것만 enabled: true 로 켬
// 네이버는 Supabase 기본 지원이 없어 리얼해브 서버가 직접 연결 (/auth/naver/start)
export type SocialProvider = "kakao" | "naver" | "apple" | "google";

export const SOCIAL_PROVIDERS: { id: SocialProvider; label: string; enabled: boolean }[] = [
  { id: "kakao", label: "카카오로 시작하기", enabled: true }, // 2026-11-29 설정 완료
  { id: "naver", label: "네이버로 시작하기", enabled: true }, // 2026-12-05 설정 완료 (네이버 검수 전: 테스트 ID만 로그인)
  { id: "apple", label: "Apple로 시작하기", enabled: false },
  { id: "google", label: "Google로 시작하기", enabled: true }, // 2026-11-28 설정 완료 (Google 앱은 '테스트 중' — 13단계에서 게시)
];
