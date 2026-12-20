import { redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { getMyBlocks } from "@/lib/blocks";
import { ymdLabel as ymd } from "@/lib/format";
import BlockButton from "./BlockButton";
import support from "../support/support.module.css";
import styles from "./blocks.module.css";

export const metadata = { title: "차단 관리 · Real HAVE" };

async function Content() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/blocks");
  const blocks = await getMyBlocks();

  return (
    <>
      <p className={styles.help}>
        차단한 회원과는 서로의 상품이 보이지 않고 채팅을 주고받을 수 없어요. 차단한 사실은 상대방에게 알리지 않아요.
      </p>
      {blocks.length === 0 ? (
        <p className={support.empty}>
          차단한 회원이 없어요.
          <br />
          채팅방 위쪽의 <b>차단</b> 버튼으로 회원을 차단할 수 있어요.
        </p>
      ) : (
        <ul className={support.list}>
          {blocks.map((b) => (
            <li key={b.user_id} className={styles.row}>
              <div>
                <span className={styles.name}>{b.nickname ?? "(알 수 없음)"}</span>
                <span className={styles.date}>{ymd(b.blocked_at)} 차단</span>
              </div>
              <BlockButton userId={b.user_id} nickname={b.nickname ?? ""} blocked className={styles.pill} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function BlocksPage() {
  return (
    <>
      <SubTopBar title="차단 관리" fallback="/mypage" />
      <Suspense fallback={<p className={support.empty}>불러오는 중…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
