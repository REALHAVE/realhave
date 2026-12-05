"use client";

import { useState } from "react";
import { SOCIAL_PROVIDERS, type SocialProvider } from "@/lib/auth/social";
import { isNativeApp, startAppSocialLogin } from "@/lib/native-app";
import { createClient } from "@/lib/supabase/client";
import styles from "../auth.module.css";

// 소셜 로그인 버튼. direct 인 것(네이버·Google)은 리얼해브 서버(/auth/<id>/start)로, 아니면(카카오) Supabase를 거쳐 /auth/callback 으로
// 앱 안에서는 direct 인 것만 가능(휴대폰 브라우저에서 로그인 → 앱으로 복귀)
export default function SocialButtons({ next }: { next: string }) {
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [error, setError] = useState("");

  async function start(provider: SocialProvider, direct?: boolean) {
    setBusy(provider);
    setError("");
    // 리얼해브 앱 안: Google 등은 앱 안 화면 로그인을 막으므로 휴대폰 브라우저에서 로그인하고 앱으로 돌아옴
    if (isNativeApp()) {
      if (!direct) {
        setBusy(null);
        setError("앱에서는 이 로그인을 준비 중이에요. 이메일로 로그인해 주세요.");
        return;
      }
      const opened = await startAppSocialLogin(provider, next).catch(() => false);
      setBusy(null); // 브라우저에서 돌아오면 다시 누를 수 있게
      if (!opened) setError("로그인 창을 열지 못했어요. 앱을 최신 버전으로 업데이트해 주세요.");
      return;
    }
    // 네이버·Google(·전환 후 카카오)은 Supabase를 거치지 않고 리얼해브 서버가 직접 연결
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
