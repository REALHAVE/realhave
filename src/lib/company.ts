// 리얼해브 사업자 정보 — 사이트 아래쪽 사업자 정보, 이용약관, 개인정보처리방침에 함께 쓰임.
// ⚠️ 실제 번호를 받으면 여기만 바꾸면 사이트 전체에 반영됨
//    (2026-12-02 기준 사업자등록번호·통신판매업 신고번호는 임시값 — 오픈 전 반드시 교체)
export const COMPANY = {
  name: "리얼해브",
  ceo: "김민집",
  bizNumber: "000-00-00000", // 사업자등록번호 (임시값)
  mailOrderNumber: "00000000000", // 통신판매업 신고번호 (임시값)
  address: "서울특별시 강남구 삼성동 00-00",
  phone: "02-6416-8888",
  email: "", // 고객센터·개인정보 문의 이메일 (생기면 입력)
  csHours: "", // 고객센터 운영 시간 (예: 평일 10:00~18:00, 생기면 입력)
  privacyOfficer: "김민집", // 개인정보 보호책임자
  domain: "www.realhave.co.kr",
  hosting: "Vercel Inc.", // 호스팅 서비스 제공자 (전자상거래법상 표시 사항)
  termsEffectiveDate: "2027-01-01", // 이용약관 시행일
  privacyEffectiveDate: "2027-01-01", // 개인정보처리방침 시행일
};

// 사업자등록번호가 임시값(0만)인지
export const isPlaceholderBizInfo =
  /^[0-]+$/.test(COMPANY.bizNumber) || /^0+$/.test(COMPANY.mailOrderNumber);
