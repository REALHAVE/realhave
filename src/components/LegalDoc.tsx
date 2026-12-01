import styles from "./LegalDoc.module.css";

// 이용약관·개인정보처리방침 공통 틀
export function LegalDoc({ title, effective, children }: { title: string; effective: string; children: React.ReactNode }) {
  return (
    <article className={styles.doc}>
      <h1>{title}</h1>
      <p className={styles.effective}>시행일: {effective}</p>
      {children}
    </article>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Table({ head, rows }: { head: string[]; rows: (string | React.ReactNode)[][] }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
