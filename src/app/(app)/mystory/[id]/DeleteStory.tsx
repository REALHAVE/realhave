"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import styles from "../mystory.module.css";

// 스토리 삭제 (사진까지) — 브라우저 확인창 대신 그 자리에서 한 번 더 확인
export default function DeleteStory({ storyId }: { storyId: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data: imgs } = await supabase.from("story_images").select("storage_path").eq("story_id", storyId);
    const { error: err } = await supabase.from("stories").delete().eq("id", storyId);
    if (err) {
      setBusy(false);
      setError("삭제하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    const paths = ((imgs ?? []) as { storage_path: string }[]).map((i) => i.storage_path);
    if (paths.length) await supabase.storage.from("story-images").remove(paths);
    router.replace("/mystory");
    router.refresh();
  }

  if (!asking) {
    return (
      <button type="button" className={styles.lineBtn} onClick={() => setAsking(true)}>
        스토리 삭제
      </button>
    );
  }
  return (
    <div className={styles.confirm} role="dialog" aria-label="삭제 확인">
      <p>
        이 스토리와 사진·영수증을 모두 삭제할까요? 삭제하면 되돌릴 수 없어요.
        <br />
        (이미 등록한 판매 상품은 그대로 남아요)
      </p>
      {error && <p className={styles.err}>{error}</p>}
      <div className={styles.confirmBtns}>
        <button type="button" disabled={busy} onClick={() => setAsking(false)}>
          취소
        </button>
        <button type="button" disabled={busy} onClick={remove} data-danger>
          {busy ? "삭제 중…" : "삭제하기"}
        </button>
      </div>
    </div>
  );
}
