import Link from "next/link";

// 회원가입 동의 문구 (이메일 가입·소셜 가입 공통). 약관은 새 창으로 열어 입력 내용이 유지되게 함
export default function AgreeLabel() {
  return (
    <span>
      <Link href="/terms" target="_blank" style={{ textDecoration: "underline" }}>이용약관</Link> 및{" "}
      <Link href="/privacy" target="_blank" style={{ textDecoration: "underline", fontWeight: 700 }}>
        개인정보처리방침
      </Link>
      에 동의하며, 만 14세 이상입니다
    </span>
  );
}
