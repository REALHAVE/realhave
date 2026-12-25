"use client";

import { useState } from "react";
import { FRAUD_CHECK_SITES } from "@/lib/fraud-check";
import styles from "../chat.module.css";

// 상대가 보낸 메시지에 계좌번호·전화번호가 있으면 그 아래에 뜨는 안내
export default function FraudCheck({ numbers }: { numbers: string[] }) {
  const [copied, setCopied] = useState("");

  async function copy(n: string) {
    try {
      await navigator.clipboard.writeText(n);
      setCopied(n);
      setTimeout(() => setCopied((c) => (c === n ? "" : c)), 2000);
    } catch {
      setCopied("");
    }
  }

  return (
    <div className={styles.fraudCard}>
      <b>⚠️ 입금 전 사기 피해 신고 이력을 꼭 조회하세요</b>
      <div className={styles.fraudNums}>
        {numbers.map((n) => (
          <button key={n} type="button" onClick={() => copy(n)}>
            {n} · {copied === n ? "복사됨 ✓" : "번호 복사"}
          </button>
        ))}
      </div>
      <div className={styles.fraudLinks}>
        {FRAUD_CHECK_SITES.map((s) => (
          <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer">
            {s.name} 조회 ↗
          </a>
        ))}
      </div>
      <small>번호를 복사한 뒤 조회 화면에 붙여 넣으세요. 이력이 없어도 100% 안전한 것은 아니에요.</small>
    </div>
  );
}
