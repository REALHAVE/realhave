import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { ymdLabel as ymd } from "@/lib/format";
import { getMyStory, STORY_STATUS_LABEL } from "@/lib/stories";
import support from "../../support/support.module.css";
import styles from "../mystory.module.css";
import DeleteStory from "./DeleteStory";

export const metadata = { title: "나의옷장 · Real HAVE" };

async function Content({ params, searchParams }: PageProps<"/mystory/[id]">) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, getSessionUser()]);
  if (!user) redirect(`/login?next=/mystory/${id}`);
  const s = await getMyStory(id);
  if (!s) notFound();

  // 판매 중이거나 끝난 물건은 다시 판매하기 대신 상품으로 이동
  const linked = s.status === "pending" || s.status === "on_sale" || s.status === "sold";

  return (
    <>
      {sp.created === "1" && <p className={styles.flash}>나의옷장에 저장했어요. 이 기록은 나만 볼 수 있어요.</p>}
      {sp.updated === "1" && <p className={styles.flash}>기록을 수정했어요.</p>}

      <div className={styles.gallery}>
        {s.photos.map((p) => (
          <a key={p.path} href={p.url} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" />
          </a>
        ))}
      </div>

      <dl className={styles.info} style={{ marginTop: 14 }}>
        <div>
          <dt>상품명</dt>
          <dd>{s.title}</dd>
        </div>
        <div>
          <dt>구매일자</dt>
          <dd>{ymd(s.purchaseDate)}</dd>
        </div>
        <div>
          <dt>구매처</dt>
          <dd>{s.placeName ?? "-"}</dd>
        </div>
        <div>
          <dt>상태</dt>
          <dd>{STORY_STATUS_LABEL[s.status]}</dd>
        </div>
      </dl>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>구매영수증 · 보증서</h2>
        {s.receipts.length === 0 ? (
          <p className={support.empty} style={{ padding: "16px 0" }}>등록한 영수증이 없어요.</p>
        ) : (
          <div className={`${styles.gallery} ${styles.receipts}`} style={{ padding: "0 0 6px" }}>
            {s.receipts.map((p) => (
              <a key={p.path} href={p.url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="구매영수증" />
              </a>
            ))}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        {linked && s.productId ? (
          <Link href={`/products/${s.productId}`} className={styles.sellBtn}>
            판매 상품 보기 ({STORY_STATUS_LABEL[s.status]})
          </Link>
        ) : (
          <Link href={`/sell?story=${s.id}`} className={styles.sellBtn}>
            판매하기
          </Link>
        )}
        <Link href={`/mystory/${s.id}/edit`} className={styles.lineBtn}>
          기록 수정
        </Link>
        <DeleteStory storyId={s.id} />
      </div>
    </>
  );
}

export default function StoryPage(props: PageProps<"/mystory/[id]">) {
  return (
    <>
      <SubTopBar title="나의옷장" fallback="/mystory" />
      <Suspense fallback={<p className={support.empty}>불러오는 중…</p>}>
        <Content {...props} />
      </Suspense>
    </>
  );
}
