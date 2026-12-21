"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { prepareImage, randomId } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import sell from "../../sell/sell.module.css";

type Photo = { key: string; preview: string; file: File };
type Place = { code: string; region: "domestic" | "overseas"; name: string };

const MAX_PHOTOS = 10;
const MAX_RECEIPTS = 3;

// 오늘 날짜 (한국 기준, YYYY-MM-DD)
function todayKst() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
}

// 마이스토리 등록: 상품명 · 구매일자 · 구매처 · 상품 사진 · 구매영수증
export default function StoryForm({ places }: { places: Place[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKst);
  const [place, setPlace] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [receipts, setReceipts] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);

  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function addFiles(list: FileList | null, max: number, current: number): Photo[] {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    return files.slice(0, Math.max(0, max - current)).map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: randomId(), file, preview };
    });
  }

  function fail(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  async function submit() {
    if (title.trim().length < 2) return fail("상품명을 2자 이상 입력해주세요.");
    if (!date) return fail("구매일자를 선택해주세요.");
    if (date > todayKst()) return fail("구매일자는 오늘 이후로 할 수 없어요.");
    if (photos.length === 0) return fail("상품 사진을 1장 이상 올려주세요.");
    setError("");

    const supabase = createClient();
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) {
      router.push("/login?next=/mystory/new");
      return;
    }

    const sid = crypto.randomUUID();
    const uploaded: string[] = [];
    let created = false;
    try {
      setBusy("저장하는 중…");
      const { error: insErr } = await supabase.from("stories").insert({
        id: sid,
        owner_id: uid,
        title: title.trim(),
        purchase_date: date,
        purchase_place_code: place || null,
      });
      if (insErr) throw new Error(/[가-힣]/.test(insErr.message) ? insErr.message : "저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      created = true;

      const rows: { story_id: string; kind: string; storage_path: string; sort_order: number }[] = [];
      const all = [
        ...photos.map((p, i) => ({ p, kind: "photo", i })),
        ...receipts.map((p, i) => ({ p, kind: "receipt", i })),
      ];
      let n = 0;
      for (const { p, kind, i } of all) {
        setBusy(`사진 올리는 중… (${++n}/${all.length})`);
        // 영수증은 글씨가 읽히도록 크게
        const img = await prepareImage(p.file, kind === "receipt" ? { maxSide: 2200, quality: 0.9 } : undefined);
        const path = `${uid}/${sid}/${kind[0]}${i}-${randomId()}.${img.ext}`;
        const { error: upErr } = await supabase.storage
          .from("story-images")
          .upload(path, img.blob, { contentType: img.type, upsert: false });
        if (upErr) throw new Error("사진을 올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
        uploaded.push(path);
        rows.push({ story_id: sid, kind, storage_path: path, sort_order: i });
      }
      const { error: imgErr } = await supabase.from("story_images").insert(rows);
      if (imgErr) throw new Error("사진 정보를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");

      router.replace(`/mystory/${sid}?created=1`);
      router.refresh();
    } catch (e) {
      // 실패하면 만든 기록·사진 정리
      if (uploaded.length) await supabase.storage.from("story-images").remove(uploaded);
      if (created) await supabase.from("stories").delete().eq("id", sid);
      setBusy("");
      fail(e instanceof Error ? e.message : "저장하지 못했어요.");
    }
  }

  return (
    <>
      <div className={sell.wrap}>
        {error && (
          <p ref={errorRef} className={sell.error}>
            {error}
          </p>
        )}

        <p className={sell.hint} style={{ marginBottom: 16 }}>
          🔒 마이스토리는 <b>나만 볼 수 있어요.</b> 구입한 날 영수증과 사진을 남겨 두면, 나중에 판매할 때 그대로 불러올
          수 있어요.
        </p>

        <section className={sell.group}>
          <h2 className={sell.label}>
            상품 사진 <span className={sell.req}>필수</span>
          </h2>
          <div className={sell.photoRow}>
            {photos.map((p, i) => (
              <div key={p.key} className={sell.slot}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" />
                {i === 0 && <span className={sell.main}>대표</span>}
                <button type="button" className={sell.remove} aria-label="삭제"
                  onClick={() => setPhotos((l) => l.filter((x) => x.key !== p.key))}>×</button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className={sell.add}>
                <input type="file" accept="image/*" multiple hidden
                  onChange={(e) => {
                    const added = addFiles(e.target.files, MAX_PHOTOS, photos.length);
                    setPhotos((l) => [...l, ...added]);
                    e.target.value = "";
                  }} />
                +<span>{photos.length}/{MAX_PHOTOS}</span>
              </label>
            )}
          </div>
          <p className={sell.hint}>정면·뒷면·로고·안쪽 택·구성품(더스트백·보증서 등)을 찍어 두세요.</p>
        </section>

        <section className={sell.group}>
          <h2 className={sell.label}>구매영수증</h2>
          <div className={sell.photoRow}>
            {receipts.map((p) => (
              <div key={p.key} className={`${sell.slot} ${sell.certSlot}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" />
                <button type="button" className={sell.remove} aria-label="삭제"
                  onClick={() => setReceipts((l) => l.filter((x) => x.key !== p.key))}>×</button>
              </div>
            ))}
            {receipts.length < MAX_RECEIPTS && (
              <label className={`${sell.add} ${sell.addCert}`}>
                <input type="file" accept="image/*" multiple hidden
                  onChange={(e) => {
                    const added = addFiles(e.target.files, MAX_RECEIPTS, receipts.length);
                    setReceipts((l) => [...l, ...added]);
                    e.target.value = "";
                  }} />
                +<span>영수증</span>
              </label>
            )}
          </div>
          <p className={sell.hint}>영수증·인보이스·보증서 (최대 {MAX_RECEIPTS}장). 판매할 때 정품인증 사진으로 쓸 수 있어요.</p>
        </section>

        <section className={sell.group}>
          <label className={sell.label} htmlFor="title">상품명</label>
          <input id="title" className={sell.input} value={title} maxLength={60}
            placeholder="예) 샤넬 클래식 미디엄 캐비어 블랙" onChange={(e) => setTitle(e.target.value)} />
        </section>

        <section className={sell.group}>
          <label className={sell.label} htmlFor="date">구매일자</label>
          <input id="date" type="date" className={sell.input} value={date} max={todayKst()}
            onChange={(e) => setDate(e.target.value)} />
        </section>

        <section className={sell.group}>
          <h2 className={sell.label}>구매처</h2>
          {(["domestic", "overseas"] as const).map((region) => (
            <div key={region} className={sell.placeGroup}>
              <div className={sell.placeLabel}>{region === "domestic" ? "국내" : "해외"}</div>
              <div className={`${sell.chips} ${region === "domestic" ? sell.grid3 : sell.grid4}`}>
                {places.filter((p) => p.region === region).map((p) => (
                  <button key={p.code} type="button"
                    className={`${sell.chip} ${place === p.code ? sell.sel : ""}`}
                    aria-pressed={place === p.code} onClick={() => setPlace(place === p.code ? "" : p.code)}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>

      <div className={sell.footer}>
        <button type="button" className={sell.submit} disabled={Boolean(busy)} onClick={submit}>
          {busy || "마이스토리에 저장"}
        </button>
      </div>
    </>
  );
}
