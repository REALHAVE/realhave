import Link from "next/link";
import { COMPANY, isPlaceholderBizInfo } from "@/lib/company";
import styles from "./SiteFooter.module.css";

// 사이트 아래쪽 사업자 정보 (전자상거래법상 표시 사항) + 통신판매중개자 고지
export default function SiteFooter() {
  const bizNo = COMPANY.bizNumber.replace(/-/g, "");
  return (
    <footer className={styles.footer}>
      <nav className={styles.links}>
        <Link href="/terms">이용약관</Link>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className={styles.privacy}>개인정보처리방침</Link>
        <span aria-hidden="true">·</span>
        <Link href="/notices">공지사항</Link>
        <span aria-hidden="true">·</span>
        <Link href="/support">고객센터</Link>
      </nav>

      <p className={styles.notice}>
        리얼해브는 통신판매중개자로서 거래 당사자가 아니며, 판매자가 등록한 상품 정보와 거래에 대한
        책임은 판매자에게 있습니다. 리얼해브의 정품인증 심사는 판매자가 제출한 구매 증빙을 확인하는 절차로,
        상품의 정품 여부를 보증하지 않습니다. 리얼해브는 대금 결제에 관여하지 않습니다.
      </p>

      <dl className={styles.info}>
        <div><dt>상호</dt><dd>{COMPANY.name}</dd></div>
        <div><dt>대표자</dt><dd>{COMPANY.ceo}</dd></div>
        <div>
          <dt>사업자등록번호</dt>
          <dd>
            {COMPANY.bizNumber}
            {!isPlaceholderBizInfo && (
              <>
                {" "}
                <a href={`https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${bizNo}`} target="_blank" rel="noreferrer">
                  사업자정보확인
                </a>
              </>
            )}
          </dd>
        </div>
        <div><dt>통신판매업 신고</dt><dd>{COMPANY.mailOrderNumber}</dd></div>
        <div><dt>주소</dt><dd>{COMPANY.address}</dd></div>
        <div>
          <dt>고객센터</dt>
          <dd>
            {COMPANY.phone}
            {COMPANY.csHours && ` (${COMPANY.csHours})`}
            {COMPANY.email && ` · ${COMPANY.email}`}
          </dd>
        </div>
        <div><dt>개인정보 보호책임자</dt><dd>{COMPANY.privacyOfficer}</dd></div>
        <div><dt>호스팅 제공</dt><dd>{COMPANY.hosting}</dd></div>
      </dl>
      <p className={styles.copy}>© {COMPANY.name}. All rights reserved.</p>
    </footer>
  );
}
