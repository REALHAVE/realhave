import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { ymdLabel as ymd } from "@/lib/format";
import { listMyStories, STORY_LIMIT, STORY_STATUS_LABEL } from "@/lib/stories";
import support from "../support/support.module.css";
import styles from "./mystory.module.css";

export const metadata = { title: "나의옷장 · Real HAVE" };

async function Content() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/mystory");
  const stories = await listMyStories();

  return (
    <>
      <p className={styles.intro}>
        🔒 나만 볼 수 있는 구매 기록이에요. 구입한 날 영수증과 사진을 남겨 두고, 나중에 <b>판매하기</b>로 바로
        상품을 등록할 수 있어요.
      </p>
      {stories.length >= STORY_LIMIT ? (
        <p className={styles.limit}>
          나의옷장에는 최대 {STORY_LIMIT}개까지 기록할 수 있어요. 새로 기록하려면 기존 기록을 삭제해 주세요.
        </p>
      ) : (
        <Link href="/mystory/new" className={styles.addBtn}>
          + 나의옷장에 기록하기
        </Link>
      )}
      <p className={styles.count}>
        기록 {stories.length} / {STORY_LIMIT}
      </p>
      {stories.length === 0 ? (
        <p className={support.empty}>아직 나의옷장에 기록한 상품이 없어요.</p>
      ) : (
        <div className={styles.grid}>
          {stories.map((s) => (
            <Link key={s.id} href={`/mystory/${s.id}`} className={styles.card}>
              <div className={styles.thumb}>
                {s.thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.thumb} alt="" />
                )}
                <span className={`${styles.badge} ${s.status !== "none" && s.status !== "deleted" ? styles.badgeOn : ""}`}>
                  {STORY_STATUS_LABEL[s.status]}
                </span>
              </div>
              <p className={styles.cardTitle}>{s.title}</p>
              <p className={styles.cardMeta}>
                {ymd(s.purchaseDate)}
                {s.placeName && ` · ${s.placeName}`}
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export default function MyStoryPage() {
  return (
    <>
      <SubTopBar title="나의옷장" fallback="/mypage" />
      <Suspense fallback={<p className={support.empty}>불러오는 중…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
