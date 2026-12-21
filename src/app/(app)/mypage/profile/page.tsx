import { redirect } from "next/navigation";
import { Suspense } from "react";
import SubTopBar from "@/components/SubTopBar";
import { getSessionUser } from "@/lib/auth/session";
import ProfileForm from "./ProfileForm";

export const metadata = { title: "프로필 수정 · Real HAVE" };

const DAY = 24 * 60 * 60 * 1000;

// 닉네임을 30일 안에 바꿨으면 다음 변경 가능일(한국 날짜), 아니면 null
function nextChange(changedAt: string | null): string | null {
  if (!changedAt) return null;
  const next = new Date(new Date(changedAt).getTime() + 30 * DAY);
  if (next.getTime() <= Date.now()) return null;
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(next);
}

async function Content() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/mypage/profile");
  if (user.needsOnboarding) redirect("/signup/complete?next=/mypage/profile");
  return (
    <ProfileForm
      userId={user.id}
      nickname={user.nickname}
      avatarPath={user.avatarPath}
      nextChangeLabel={nextChange(user.nicknameChangedAt)}
    />
  );
}

export default function ProfilePage() {
  return (
    <>
      <SubTopBar title="프로필 수정" fallback="/mypage" />
      <Suspense fallback={null}>
        <Content />
      </Suspense>
    </>
  );
}
