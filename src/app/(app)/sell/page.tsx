import { redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { getSellOptions } from "@/lib/catalog";
import { getMyStory } from "@/lib/stories";
import SellForm from "./SellForm";
import styles from "./sell.module.css";

export const metadata = { title: "상품등록 · Real HAVE" };

// 로그인한 회원만 (proxy.ts가 먼저 막음)
async function SellContent({ searchParams }: { searchParams: PageProps<"/sell">["searchParams"] }) {
  const [user, sp] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) redirect("/login?next=/sell");
  // 소셜 가입 후 휴대폰번호·약관 동의를 안 했으면 먼저 입력
  if (user.needsOnboarding) redirect("/signup/complete?next=/sell");

  if (user.status === "suspended") {
    return (
      <p className={styles.blocked}>
        이용이 제한된 계정이라 상품을 등록할 수 없어요.
        <br />
        고객센터로 문의해 주세요.
      </p>
    );
  }

  // 마이스토리에서 [판매하기]로 왔으면 그 기록(사진·영수증·상품명·구매처)을 불러옴
  const storyId = typeof sp.story === "string" ? sp.story : "";
  const [options, story] = await Promise.all([getSellOptions(), storyId ? getMyStory(storyId) : null]);
  const linked = story && (story.status === "pending" || story.status === "on_sale" || story.status === "sold");
  const fromStory =
    story && !linked
      ? {
          id: story.id,
          title: story.title,
          placeCode: story.placeCode,
          photos: story.photos.map((x) => x.url).filter(Boolean),
          receipts: story.receipts.map((x) => x.url).filter(Boolean),
        }
      : undefined;
  // key: 다른 스토리(또는 일반 등록)로 들어오면 입력 화면을 새로 시작 — 이전에 불러온 사진이 남지 않게
  return <SellForm key={fromStory?.id ?? "new"} options={options} fromStory={fromStory} />;
}

export default function SellPage(props: PageProps<"/sell">) {
  return (
    <>
      <SubTopBar title="상품등록" fallback="/" />
      <Suspense fallback={<p className={styles.blocked}>불러오는 중…</p>}>
        <SellContent searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
