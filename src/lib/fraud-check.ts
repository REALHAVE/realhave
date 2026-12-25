// 사기 피해 신고 이력 조회 (외부 사이트 바로가기 — 리얼해브는 번호를 외부로 보내지 않음)
export const FRAUD_CHECK_SITES = [
  { name: "더치트", url: "https://thecheat.co.kr/rb/?mod=_search" },
  { name: "경찰청", url: "https://www.police.go.kr/www/security/cyber/cyber04.jsp" },
] as const;

// 채팅 메시지에서 계좌번호·전화번호로 보이는 숫자 찾기
//  - 휴대폰: 010-1234-5678, 01012345678, 010 1234 5678
//  - 계좌번호 등: 숫자(하이픈·공백 구분 가능)가 10~16자리
//  가격(12,000,000)·날짜(2026-12-25)·짧은 숫자는 제외
export function findPayNumbers(text: string | null | undefined): string[] {
  if (!text) return [];
  const found: string[] = [];
  const re = /(?<![\d,.])\d[\d -]{7,22}\d(?![\d,.])/g;
  for (const m of text.matchAll(re)) {
    const raw = m[0].trim();
    if (/\s{2,}|--| -|- /.test(raw)) continue; // 숫자 여러 개가 공백으로 나열된 경우 제외
    const digits = raw.replace(/\D/g, "");
    const isMobile = /^01[016789]\d{7,8}$/.test(digits);
    if (!isMobile && (digits.length < 10 || digits.length > 16)) continue;
    if (!found.includes(digits)) found.push(digits);
    if (found.length >= 3) break;
  }
  return found;
}
