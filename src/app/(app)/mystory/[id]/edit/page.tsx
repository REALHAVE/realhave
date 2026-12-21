import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import { getMyStory, getPlaces } from "@/lib/stories";
import sell from "../../../sell/sell.module.css";
import StoryForm from "../../new/StoryForm";

export const metadata = { title: "나의옷장 기록 수정 · Real HAVE" };

async function Content({ params }: { params: PageProps<"/mystory/[id]/edit">["params"] }) {
  const [{ id }, user] = await Promise.all([params, getSessionUser()]);
  if (!user) redirect(`/login?next=/mystory/${id}/edit`);
  const [story, places] = await Promise.all([getMyStory(id), getPlaces()]);
  if (!story) notFound();
  return (
    // key: 다른 기록을 수정하러 오면 입력 화면을 새로 시작
    <StoryForm
      key={story.id}
      places={places}
      initial={{
        id: story.id,
        title: story.title,
        purchaseDate: story.purchaseDate,
        placeCode: story.placeCode,
        photos: story.photos,
        receipts: story.receipts,
      }}
    />
  );
}

export default function EditStoryPage(props: PageProps<"/mystory/[id]/edit">) {
  return (
    <>
      <SubTopBar title="나의옷장 기록 수정" fallback="/mystory" />
      <Suspense fallback={<p className={sell.blocked}>불러오는 중…</p>}>
        <Content params={props.params} />
      </Suspense>
    </>
  );
}
