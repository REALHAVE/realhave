"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { avatarUrl } from "@/lib/catalog-url";
import { prepareImage, randomId } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import auth from "../../(auth)/auth.module.css";
import styles from "./profile.module.css";

type Check = "" | "checking" | "ok" | "taken" | "invalid";

function friendly(message: string | undefined, fallback: string) {
  return message && /[가-힣]/.test(message) ? message : fallback;
}

// 내 프로필 수정: 사진(바로 저장) · 닉네임(중복 확인 후 저장, 30일에 1번)
export default function ProfileForm({
  userId,
  nickname,
  avatarPath,
  nextChangeLabel,
}: {
  userId: string;
  nickname: string;
  avatarPath: string | null;
  nextChangeLabel: string | null; // 아직 못 바꾸면 "2027-01-20" 같은 다음 가능일
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatar, setAvatar] = useState(avatarPath);
  const [photoBusy, setPhotoBusy] = useState("");
  const [photoMsg, setPhotoMsg] = useState("");
  const [photoErr, setPhotoErr] = useState("");

  const [nick, setNick] = useState(nickname);
  // 서버 중복 확인 결과 (어떤 이름을 확인했는지 함께 기억)
  const [result, setResult] = useState<{ name: string; available: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [nickErr, setNickErr] = useState("");
  const [nickMsg, setNickMsg] = useState("");
  const [current, setCurrent] = useState(nickname);

  const trimmed = nick.trim();
  const locked = nextChangeLabel !== null;
  const changed = trimmed !== current;
  const lengthOk = trimmed.length >= 2 && trimmed.length <= 20;

  const check: Check =
    locked || !changed
      ? ""
      : !lengthOk
        ? "invalid"
        : result?.name === trimmed
          ? result.available
            ? "ok"
            : "taken"
          : "checking";

  // 입력을 멈추면 0.4초 뒤 중복 확인
  useEffect(() => {
    if (locked || !changed || !lengthOk) return;
    let alive = true;
    const t = setTimeout(async () => {
      const { data } = await createClient().rpc("is_nickname_available", { p_nickname: trimmed });
      // 대소문자만 바꾸는 경우(내 닉네임)는 사용 가능
      const mine = trimmed.toLowerCase() === current.toLowerCase();
      if (alive) setResult({ name: trimmed, available: data === true || mine });
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [trimmed, changed, locked, lengthOk, current]);

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoErr("");
    setPhotoMsg("");
    setPhotoBusy("사진 올리는 중…");
    const supabase = createClient();
    try {
      const { blob, ext, type } = await prepareImage(file, { maxSide: 600, quality: 0.85 });
      if (!["jpg", "png", "webp"].includes(ext)) throw new Error("JPG 또는 PNG 사진으로 다시 시도해 주세요.");
      const path = `${userId}/${randomId()}.${ext}`;
      const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: type, upsert: false });
      if (up.error) throw new Error("사진을 올리지 못했어요. 잠시 후 다시 시도해 주세요.");
      const { error } = await supabase.rpc("set_avatar", { p_path: path });
      if (error) {
        await supabase.storage.from("avatars").remove([path]);
        throw new Error(friendly(error.message, "사진을 저장하지 못했어요."));
      }
      if (avatar) await supabase.storage.from("avatars").remove([avatar]); // 예전 사진 정리
      setAvatar(path);
      setPhotoMsg("프로필 사진을 바꿨어요.");
      router.refresh();
    } catch (err) {
      setPhotoErr(err instanceof Error ? err.message : "사진을 올리지 못했어요.");
    } finally {
      setPhotoBusy("");
    }
  }

  async function removePhoto() {
    if (!avatar) return;
    setPhotoErr("");
    setPhotoMsg("");
    setPhotoBusy("삭제 중…");
    const supabase = createClient();
    const { error } = await supabase.rpc("set_avatar", { p_path: null });
    if (error) {
      setPhotoErr(friendly(error.message, "사진을 삭제하지 못했어요."));
    } else {
      await supabase.storage.from("avatars").remove([avatar]);
      setAvatar(null);
      setPhotoMsg("기본 이미지로 바꿨어요.");
      router.refresh();
    }
    setPhotoBusy("");
  }

  async function saveNick(e: React.FormEvent) {
    e.preventDefault();
    if (locked || !changed || check !== "ok") return;
    setSaving(true);
    setNickErr("");
    setNickMsg("");
    const { error } = await createClient().rpc("change_nickname", { p_nickname: trimmed });
    setSaving(false);
    if (error) {
      setNickErr(friendly(error.message, "닉네임을 바꾸지 못했어요. 잠시 후 다시 시도해 주세요."));
      if (/사용 중/.test(error.message)) setResult({ name: trimmed, available: false });
      return;
    }
    setCurrent(trimmed);
    setNickMsg("닉네임을 바꿨어요. 다음 변경은 30일 뒤에 할 수 있어요.");
    router.refresh();
  }

  return (
    <div className={auth.body}>
      {/* 프로필 사진 */}
      <div className={styles.photoBox}>
        <div className={styles.avatar}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl(avatar)} alt="내 프로필 사진" />
          ) : (
            <span aria-hidden>{current.slice(0, 1)}</span>
          )}
        </div>
        <div className={styles.photoBtns}>
          <button type="button" className={styles.pill} disabled={!!photoBusy} onClick={() => fileRef.current?.click()}>
            {photoBusy || "사진 변경"}
          </button>
          {avatar && !photoBusy && (
            <button type="button" className={styles.pillGhost} onClick={removePhoto}>
              기본 이미지로
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden onChange={onPhoto} />
        {photoErr && <p className={auth.error}>{photoErr}</p>}
        {photoMsg && <p className={styles.ok}>{photoMsg}</p>}
      </div>

      {/* 닉네임 */}
      <form onSubmit={saveNick} className={auth.form}>
        <div>
          <label className={auth.label} htmlFor="nickname">닉네임</label>
          <input
            id="nickname"
            className={auth.input}
            value={nick}
            onChange={(e) => {
              setNick(e.target.value);
              setNickErr("");
              setNickMsg("");
            }}
            maxLength={20}
            disabled={locked || saving}
            autoComplete="nickname"
          />
          {locked ? (
            <p className={auth.hint}>닉네임은 30일에 한 번 바꿀 수 있어요. {nextChangeLabel}부터 다시 바꿀 수 있어요.</p>
          ) : check === "checking" ? (
            <p className={auth.hint}>확인 중…</p>
          ) : check === "ok" ? (
            <p className={styles.ok}>사용할 수 있는 닉네임이에요.</p>
          ) : check === "taken" ? (
            <p className={auth.error}>이미 사용 중인 닉네임이에요.</p>
          ) : check === "invalid" ? (
            <p className={auth.error}>닉네임은 2~20자로 입력해주세요.</p>
          ) : (
            <p className={auth.hint}>2~20자. 바꾸면 30일 동안 다시 바꿀 수 없어요.</p>
          )}
        </div>
        {nickErr && <p className={auth.error}>{nickErr}</p>}
        {nickMsg && <p className={styles.ok}>{nickMsg}</p>}
        {!locked && (
          <button type="submit" className={auth.btnFull} disabled={!changed || check !== "ok" || saving}>
            {saving ? "저장 중…" : "닉네임 저장"}
          </button>
        )}
      </form>
    </div>
  );
}
