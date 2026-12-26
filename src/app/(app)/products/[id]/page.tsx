import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import BackButton from "@/components/BackButton";
import { getLatestRejectReason } from "@/lib/admin-data";
import { getSessionUser } from "@/lib/auth/session";
import { getProductDetail, isUuid } from "@/lib/catalog";
import { formatPrice, sizeLabel } from "@/lib/format";
import { getProductSeo } from "@/lib/seo";
import PhotoSlider from "./PhotoSlider";
import ViewCounter from "./ViewCounter";
import DetailActions from "./DetailActions";
import { didIBuy, isWished } from "@/lib/chat";
import styles from "./detail.module.css";

// 검색 결과·공유 미리보기 제목 (회원이 쓴 제목은 그대로, 브랜드와 "- 리얼해브"만 덧붙여 자동 생성)
export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = isUuid(id) ? await getProductSeo(id) : null;
  // 공개되지 않은 상품(심사중·반려·삭제·없음)은 검색 결과에서 제외
  if (!p || p.status === "deleted") {
    return { title: "상품 상세 · 리얼해브", robots: { index: false, follow: true } };
  }
  const title = `${p.brandEn} ${p.title} - 리얼해브`;
  const description = [
    p.brandKo ?? p.brandEn,
    p.category,
    p.grade === "NEW" ? "새상품" : `상태 ${p.grade}`,
    p.status === "sold" ? "판매완료" : formatPrice(p.price),
    "구매증빙 확인 완료 중고명품",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.id}` },
    // 판매완료 상품은 검색 결과에서 빼고, 링크 공유 미리보기는 유지
    robots: p.status === "sold" ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      siteName: "리얼해브 Real HAVE",
      title,
      description,
      url: `/products/${p.id}`,
      locale: "ko_KR",
      images: p.image ? [{ url: p.image }] : undefined,
    },
  };
}

const AUTH_NOTICE: Record<string, string> = {
  pending: "정품인증 심사 중이에요. 승인 전까지 다른 회원에게는 보이지 않아요.",
  rejected: "정품인증이 반려되었어요. 아래 사유를 확인해 주세요. (상품 수정 후 재심사 요청은 9단계에서 연결)",
};

async function Detail({ params }: { params: PageProps<"/products/[id]">["params"] }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [p, user] = await Promise.all([getProductDetail(id), getSessionUser()]);
  if (!p || p.status === "deleted") notFound();

  const isMine = user?.id === p.seller_id;
  const rejectReason =
    isMine && p.auth_status === "rejected" ? await getLatestRejectReason(p.id) : null;
  const loginHref = `/login?next=${encodeURIComponent(`/products/${p.id}`)}`;
  const [wished, bought] = await Promise.all([
    isMine ? false : isWished(p.id, user?.id),
    p.status === "sold" ? didIBuy(p.id, user?.id) : false,
  ]);

  return (
    <>
      <div className={styles.topbar}>
        <BackButton className={styles.iconBtn} fallback="/" />
        {!isMine && (
          <Link href={`/report?product=${p.id}`} className={styles.reportBtn}>
            신고
          </Link>
        )}
      </div>

      <PhotoSlider paths={p.images} brand={p.brand_name} />
      <ViewCounter productId={p.id} />

      {isMine && AUTH_NOTICE[p.auth_status] && (
        <p className={styles.notice}>
          {AUTH_NOTICE[p.auth_status]}
          {rejectReason && (
            <>
              <br />
              <b>반려 사유:</b> {rejectReason}
            </>
          )}
        </p>
      )}

      <div className={styles.main}>
        <div className={styles.brand}>{p.brand_name}</div>
        <h1 className={styles.name}>{p.title}</h1>
        <div className={styles.price}>{formatPrice(p.price)}</div>
      </div>

      <dl className={styles.info}>
        <Row k="브랜드" v={p.brand_name} />
        <Row k="카테고리" v={`${p.top_category_name} > ${p.category_name}`} />
        <Row k="구매처" v={p.purchase_place_name} />
        <Row k="사이즈" v={sizeLabel(p.size)} />
        <Row k="거래방식" v={p.tradeMethods.join(", ") || "-"} />
        <Row k="상태등급" v={p.condition_grade} />
        <Row
          k="색상"
          v={
            <>
              {p.colors.join(", ") || "-"}{" "}
              <span className={styles.caveat}>(등록상품과 다를 수 있음)</span>
            </>
          }
        />
        <Row k="판매가격" v={formatPrice(p.price)} />
      </dl>

      <section className={styles.desc}>
        <h2>내용</h2>
        <p>{p.description || "등록된 설명이 없어요."}</p>
      </section>

      <footer className={styles.footer}>
        {p.status === "sold" ? (
          <div className={styles.done}>{bought ? "구매완료한 상품이에요" : "거래완료"}</div>
        ) : isMine ? (
          <Link href="/chat" className={styles.btnFill}>
            메시지
          </Link>
        ) : (
          <DetailActions
            productId={p.id}
            userId={user?.id ?? null}
            initialWished={wished}
            loginHref={loginHref}
            needsOnboarding={user?.needsOnboarding ?? false}
          />
        )}
      </footer>
    </>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

export default function ProductPage(props: PageProps<"/products/[id]">) {
  return (
    <Suspense fallback={<div className={styles.loading}>불러오는 중…</div>}>
      <Detail params={props.params} />
    </Suspense>
  );
}
