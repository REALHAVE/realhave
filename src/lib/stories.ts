import "server-only";
import { isUuid } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

// 마이스토리: 본인만 볼 수 있는 구매 기록 (사진은 비공개 저장소 → 잠깐 쓰는 주소로 보여 줌)
export type StoryStatus = "none" | "pending" | "on_sale" | "sold" | "rejected" | "deleted";

export type StoryCard = {
  id: string;
  title: string;
  purchaseDate: string;
  placeName: string | null;
  thumb: string | null;
  status: StoryStatus;
};

export type StoryImage = { path: string; url: string };

export type StoryDetail = StoryCard & {
  placeCode: string | null;
  productId: string | null;
  photos: StoryImage[];
  receipts: StoryImage[];
};

type Row = {
  id: string;
  title: string;
  purchase_date: string;
  purchase_place_code: string | null;
  product_id: string | null;
  purchase_places: { name: string } | null;
  products: { status: string; auth_status: string } | null;
  story_images: { kind: string; storage_path: string; sort_order: number }[];
};

const COLUMNS =
  "id, title, purchase_date, purchase_place_code, product_id, purchase_places(name), " +
  "products(status, auth_status), story_images(kind, storage_path, sort_order)";

function statusOf(r: Row): StoryStatus {
  const p = r.products;
  if (!r.product_id || !p) return "none";
  if (p.status === "deleted") return "deleted";
  if (p.status === "sold") return "sold";
  if (p.auth_status === "rejected") return "rejected";
  if (p.auth_status === "pending") return "pending";
  return "on_sale";
}

function sorted(r: Row, kind: string) {
  return r.story_images
    .filter((i) => i.kind === kind)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((i) => i.storage_path);
}

async function sign(paths: string[], seconds = 3600) {
  if (paths.length === 0) return new Map<string, string>();
  const supabase = await createClient();
  const { data } = await supabase.storage.from("story-images").createSignedUrls(paths, seconds);
  return new Map((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path as string, d.signedUrl]));
}

export async function listMyStories(): Promise<StoryCard[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("stories")
    .select(COLUMNS)
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as unknown as Row[];
  const thumbs = rows.map((r) => sorted(r, "photo")[0]).filter(Boolean) as string[];
  const urls = await sign(thumbs);
  return rows.map((r) => {
    const t = sorted(r, "photo")[0];
    return {
      id: r.id,
      title: r.title,
      purchaseDate: r.purchase_date,
      placeName: r.purchase_places?.name ?? null,
      thumb: t ? (urls.get(t) ?? null) : null,
      status: statusOf(r),
    };
  });
}

export async function getMyStory(id: string): Promise<StoryDetail | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("stories").select(COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;
  const photoPaths = sorted(r, "photo");
  const receiptPaths = sorted(r, "receipt");
  const urls = await sign([...photoPaths, ...receiptPaths]);
  const img = (p: string) => ({ path: p, url: urls.get(p) ?? "" });
  return {
    id: r.id,
    title: r.title,
    purchaseDate: r.purchase_date,
    placeName: r.purchase_places?.name ?? null,
    placeCode: r.purchase_place_code,
    productId: r.product_id,
    thumb: photoPaths[0] ? (urls.get(photoPaths[0]) ?? null) : null,
    status: statusOf(r),
    photos: photoPaths.map(img),
    receipts: receiptPaths.map(img),
  };
}

export const STORY_STATUS_LABEL: Record<StoryStatus, string> = {
  none: "보관중",
  pending: "판매 심사중",
  on_sale: "판매중",
  sold: "판매완료",
  rejected: "판매 반려",
  deleted: "보관중",
};

// 구매처 목록 (마이스토리 등록 화면용)
export async function getPlaces() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("purchase_places")
    .select("code, region, name")
    .eq("is_active", true)
    .order("sort_order");
  return (data ?? []) as { code: string; region: "domestic" | "overseas"; name: string }[];
}

// 회원 1명당 마이스토리 최대 개수 (DB 규칙과 같게)
export const STORY_LIMIT = 30;

export async function countMyStories() {
  const supabase = await createClient();
  const { count } = await supabase.from("stories").select("id", { count: "exact", head: true });
  return count ?? 0;
}
