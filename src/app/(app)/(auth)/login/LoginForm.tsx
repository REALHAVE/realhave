"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { login, type FormState } from "../actions";
import styles from "../auth.module.css";
import SocialButtons from "./SocialButtons";

// "아이디 저장": 이 기기(브라우저)에만 이메일을 기억. 비밀번호는 저장하지 않음
//  → 비밀번호는 휴대폰·브라우저의 비밀번호 관리자(Google 비밀번호 관리자, 아이폰 암호)가 안전하게 저장·자동 입력
const SAVED_EMAIL_KEY = "rh_saved_email";

export default function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const [remember, setRemember] = useState(false);

  // 저장해 둔 이메일 불러오기 (화면이 뜬 뒤, 이 기기에서만)
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(SAVED_EMAIL_KEY);
    } catch {}
    if (!saved) return;
    if (emailRef.current && !emailRef.current.value) emailRef.current.value = saved;
    setRemember(true); // eslint-disable-line react-hooks/set-state-in-effect -- 기기에 저장된 값은 화면이 뜬 뒤에만 읽을 수 있음
  }, [state]);

  // 로그인 버튼을 누를 때 체크 여부에 따라 저장/삭제
  const rememberEmail = (e: React.FormEvent<HTMLFormElement>) => {
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    try {
      if (remember && email) localStorage.setItem(SAVED_EMAIL_KEY, email);
      else localStorage.removeItem(SAVED_EMAIL_KEY);
    } catch {}
  };

  return (
    <div className={styles.wrap}>
      <Link href="/" className={styles.logo}>
        <span className={styles.rAccent}>R</span>eal HAVE
      </Link>

      {next !== "/" && !state.error && (
        <p className={styles.message}>로그인이 필요한 메뉴예요. 로그인 후 이동합니다.</p>
      )}
      {params.get("error") === "social" && !state.error && (
        <p className={styles.error}>
          소셜 로그인을 마치지 못했어요. 다시 시도하거나 이메일로 로그인해 주세요.
          {params.get("reason") && (
            <small style={{ display: "block", marginTop: 4, fontWeight: 500, wordBreak: "break-all" }}>
              (원인: {params.get("reason")})
            </small>
          )}
        </p>
      )}
      {state.error && <p className={styles.error}>{state.error}</p>}

      <form action={action} onSubmit={rememberEmail} key={state.values?.email ?? ""}>
        <input type="hidden" name="next" value={next} />
        <div className={styles.form}>
          <input
            className={styles.input}
            type="email"
            name="email"
            placeholder="이메일"
            autoComplete="username"
            ref={emailRef}
            defaultValue={state.values?.email}
            required
          />
          <input
            className={styles.input}
            type="password"
            name="password"
            placeholder="비밀번호"
            autoComplete="current-password"
            required
          />
        </div>
        <div className={styles.loginOptions}>
          <label className={styles.remember}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            아이디 저장
          </label>
          <Link href="/forgot" className={styles.linkInline}>
            비밀번호를 잊으셨나요?
          </Link>
        </div>
        <button className={styles.btnFull} disabled={pending}>
          {pending ? "로그인 중…" : "로그인"}
        </button>
      </form>

      <div className={styles.divider}>또는</div>
      <SocialButtons next={next} />

      <p className={styles.foot}>
        아직 회원이 아니신가요? <Link href="/signup">회원가입</Link>
      </p>
    </div>
  );
}
