"use client";

import { useState } from "react";
import { SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/auth/social";
import { createClient } from "@/lib/supabase/client";
import styles from "../auth.module.css";

// 소셜 로그인 버튼. 카카오는 Supabase를 거쳐 /auth/callback 으로, 네이버·Google은 리얼해브 서버(/auth/<id>/start)로 연결
export default function SocialButtons({ next }: { next: string }) {
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [error, setError] = useState("");

  async function start(provider: SocialProvider, direct?: boolean) {
    setBusy(provider);
    setError("");
    // 네이버(·전환 후 Google)는 Supabase를 거치지 않고 리얼해브 서버가 직접 연결
    if (direct) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- 서버 주소로 전체 이동(로그인 회사로 다시 넘어감)
      window.location.assign(`/auth/${provider}/start?next=${encodeURIComponent(next)}`);
      return;
    }
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error: err } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (err) {
      setBusy(null);
      setError("지금은 이 방법으로 로그인할 수 없어요. 이메일로 로그인해 주세요.");
    }
    // 성공하면 브라우저가 해당 회사 로그인 화면으로 이동함
  }

  return (
    <div className={styles.social}>
      {error && <p className={styles.error}>{error}</p>}
      {SOCIAL_PROVIDERS.map((p) =>
        p.enabled ? (
          <button key={p.id} type="button" className={`${styles.soc} ${styles[`soc_${p.id}`]}`}
            disabled={busy !== null} onClick={() => start(p.id, p.direct)}>
            {busy === p.id ? "이동 중…" : p.label}
          </button>
        ) : (
          <div key={p.id} className={styles.soc}>{p.label} (준비 중)</div>
        ),
      )}
    </div>
  );
}
