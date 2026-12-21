import { redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { getPlaces } from "@/lib/stories";
import sell from "../../sell/sell.module.css";
import StoryForm from "./StoryForm";

export const metadata = { title: "내스토리 등록 · Real HAVE" };

async function Content() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/mystory/new");
  if (user.needsOnboarding) redirect("/signup/complete?next=/mystory/new");
  if (user.status === "suspended") {
    return <p className={sell.blocked}>이용이 제한된 계정이라 등록할 수 없어요.</p>;
  }
  return <StoryForm places={await getPlaces()} />;
}

export default function NewStoryPage() {
  return (
    <>
      <SubTopBar title="내스토리 등록" fallback="/mystory" />
      <Suspense fallback={<p className={sell.blocked}>불러오는 중…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
