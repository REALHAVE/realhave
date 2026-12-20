"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { blockUser, unblockUser } from "./actions";

// 차단 / 차단 해제 버튼 — 브라우저 확인창 대신 버튼 자리에서 한 번 더 확인
export default function BlockButton({
  userId,
  nickname,
  blocked,
  roomId,
  className,
  confirmClassName,
}: {
  userId: string;
  nickname: string;
  blocked: boolean;
  roomId?: string;
  className?: string;
  confirmClassName?: string;
}) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = () =>
    start(async () => {
      const r = blocked ? await unblockUser(userId, roomId) : await blockUser(userId, roomId);
      if (r.error) {
        setError(r.error);
        return;
      }
      setAsking(false);
      setError("");
      router.refresh();
    });

  if (blocked) {
    return (
      <button type="button" className={className} disabled={pending} onClick={run}>
        {pending ? "해제 중…" : "차단 해제"}
      </button>
    );
  }

  if (!asking) {
    return (
      <button type="button" className={className} onClick={() => setAsking(true)}>
        차단
      </button>
    );
  }

  return (
    <div className={confirmClassName} role="dialog" aria-label="차단 확인">
      <p>
        <b>{nickname}</b>님을 차단할까요?
        <br />
        서로의 상품이 보이지 않고, 채팅을 주고받을 수 없어요. 마이페이지 &gt; 차단 관리에서 언제든 해제할 수 있어요.
      </p>
      {error && <p style={{ color: "var(--wine)", fontWeight: 700 }}>{error}</p>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button type="button" onClick={() => setAsking(false)} disabled={pending}>
          취소
        </button>
        <button type="button" onClick={run} disabled={pending} data-primary>
          {pending ? "차단 중…" : "차단하기"}
        </button>
      </div>
    </div>
  );
}
