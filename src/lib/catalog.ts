import "server-only";
import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------
// 화면에서 쓰는 상품·브랜드·카테고리 조회 (모두 RLS가 적용된 일반 권한으로 조회)
// ---------------------------------------------------------------------

export type ProductCard = {
  id: string;
  seller_id: string;
  title: string;
  price: number;
  condition_grade: string;
  size: string | null;
  status: "on_sale" | "sold" | "deleted";
  auth_status: "pending" | "approved" | "rejected";
  bumped_at: string;
  is_new: boolean;
  brand_id: string;
  brand_name: string;
  category_id: string;
  category_name: string;
  top_category_id: string;
  top_category_name: string;
  purchase_place_name: string;
  thumb_path: string | null;
  view_count: number;
  sold_at: string | null;
};

export type Brand = {
  id: string;
  name_en: string;
  name_ko: string | null;
  origin_country: string | null;
  index_letter: string;
  logo_path: string | null;
};

export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  sort_order: number;
};

const CARD_COLUMNS =
  "id, seller_id, title, price, condition_grade, size, status, auth_status, bumped_at, is_new, " +
  "brand_id, brand_name, category_id, category_name, top_category_id, top_category_name, " +
  "purchase_place_name, thumb_path, view_count, sold_at";

export const LIST_LIMIT = 60;

// 홈 "인기브랜드" (관리자가 정한 순서)
export async function getPopularBrands(): Promise<Brand[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("brands")
    .select("id, name_en, name_ko, origin_country, index_letter, logo_path")
    .eq("is_active", true)
    .eq("is_popular", true)
    .order("popular_order", { ascending: true, nullsFirst: false })
    .limit(9);
  return data ?? [];
}

// A-Z 전체 브랜드
export async function getAllBrands(): Promise<Brand[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("brands")
    .select("id, name_en, name_ko, origin_country, index_letter, logo_path")
    .eq("is_active", true)
    .order("index_letter")
    .order("name_en");
  return data ?? [];
}

export async function getBrand(id: string): Promise<Brand | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("brands")
    .select("id, name_en, name_ko, origin_country, index_letter, logo_path")
    .eq("id", id)
    .maybeSingle();
  return data;
}

// 카테고리 (대분류 + 소분류)
export async function getCategoryTree() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, parent_id, name, sort_order")
    .eq("is_active", true)
    .order("sort_order")
    .order("created_at"); // 순서가 같으면 먼저 만든 것부터 (관리자 화면과 같게)
  const all = (data ?? []) as Category[];
  return all
    .filter((c) => !c.parent_id)
    .map((top) => ({ ...top, children: all.filter((c) => c.parent_id === top.id) }));
}

export async function getCategory(id: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, parent_id, name, parent:categories!parent_id(name)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const parent = Array.isArray(data.parent) ? data.parent[0] : data.parent;
  return {
    id: data.id as string,
    isTop: !data.parent_id,
    name: data.name as string,
    fullName: parent ? `${parent.name} > ${data.name}` : (data.name as string),
  };
}

// 공개 목록: 정품인증 승인 + 판매중 상품만, 최신순(끌어올리기 반영)
type ListFilter = {
  categoryId?: string;
  brandId?: string;
  query?: string;
  limit?: number;
};

export async function listProducts(filter: ListFilter = {}) {
  const supabase = await createClient();
  // 회원 화면용 목록: 차단 관계인 회원의 상품은 관리자 계정이어도 빠짐
  let q = supabase
    .from("member_product_cards")
    .select(CARD_COLUMNS, { count: "exact" })
    .eq("auth_status", "approved")
    .eq("status", "on_sale");

  if (filter.categoryId) {
    // .or() 안에 값을 넣으므로 uuid 형식만 허용 (필터 조작 방지)
    if (!isUuid(filter.categoryId)) return { items: [], count: 0 };
    q = q.or(`category_id.eq.${filter.categoryId},top_category_id.eq.${filter.categoryId}`);
  }
  if (filter.brandId) q = q.eq("brand_id", filter.brandId);
  if (filter.query) {
    // 띄어쓰기로 나눈 단어가 모두 들어간 상품 (예: "에르메스 버킨백")
    const words = filter.query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
    for (const w of words) q = q.ilike("search_text", `%${w.replace(/[\\%_]/g, "\\$&")}%`);
  }

  const { data, count, error } = await q
    .order("bumped_at", { ascending: false })
    .limit(filter.limit ?? LIST_LIMIT);

  if (error) console.error("[listProducts]", error.message);
  return { items: (data ?? []) as unknown as ProductCard[], count: count ?? 0 };
}

// 상품 상세
// admin: 관리자 심사 화면용 — 차단 관계와 상관없이 전체 상품에서 찾음
export async function getProductDetail(id: string, { admin = false }: { admin?: boolean } = {}) {
  const supabase = await createClient();

  const [card, extra, images, colors, trades] = await Promise.all([
    supabase.from(admin ? "product_cards" : "member_product_cards").select(CARD_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("products").select("description").eq("id", id).maybeSingle(),
    supabase
      .from("product_images")
      .select("storage_path, sort_order")
      .eq("product_id", id)
      .order("sort_order"),
    supabase.from("product_colors").select("colors(name, sort_order)").eq("product_id", id),
    supabase
      .from("product_trade_methods")
      .select("trade_methods(name, sort_order)")
      .eq("product_id", id),
  ]);

  if (!card.data) return null;

  type Named = { name: string; sort_order: number };
  const pick = (rows: unknown[] | null, key: string) =>
    ((rows ?? []) as Record<string, Named | Named[] | null>[])
      .map((r) => {
        const v = r[key];
        return Array.isArray(v) ? v[0] : v;
      })
      .filter((v): v is Named => Boolean(v))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((v) => v.name);

  return {
    ...(card.data as unknown as ProductCard),
    description: (extra.data?.description as string | undefined) ?? "",
    images: (images.data ?? []).map((i) => i.storage_path as string),
    colors: pick(colors.data, "colors"),
    tradeMethods: pick(trades.data, "trade_methods"),
  };
}

export { productImageUrl } from "./catalog-url";

// 상품등록 화면에 필요한 선택지 전부
export type SellOptions = Awaited<ReturnType<typeof getSellOptions>>;

export async function getSellOptions() {
  const supabase = await createClient();
  const [brands, cats, places, colors, trades] = await Promise.all([
    getAllBrands(),
    supabase
      .from("categories")
      .select("id, parent_id, name, size_type, sort_order")
      .eq("is_active", true)
      .order("sort_order")
      .order("created_at"),
    supabase
      .from("purchase_places")
      .select("code, region, name")
      .eq("is_active", true)
      .order("sort_order"),
    supabase.from("colors").select("code, name, hex").eq("is_active", true).order("sort_order"),
    supabase.from("trade_methods").select("code, name").order("sort_order"),
  ]);

  type Cat = Category & { size_type: "none" | "clothing" | "shoes" | "kids" };
  const all = (cats.data ?? []) as Cat[];
  const categories = all
    .filter((c) => !c.parent_id)
    .map((top) => ({
      id: top.id,
      name: top.name,
      sizeType: top.size_type,
      children: all.filter((c) => c.parent_id === top.id).map((c) => ({ id: c.id, name: c.name })),
    }));

  return {
    brands,
    categories,
    places: (places.data ?? []) as { code: string; region: "domestic" | "overseas"; name: string }[],
    colors: (colors.data ?? []) as { code: string; name: string; hex: string | null }[],
    trades: (trades.data ?? []) as { code: string; name: string }[],
  };
}

// 내 상품 (판매내역). 삭제된 것 제외, 최근 순
export async function listMyProducts(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_cards")
    .select(CARD_COLUMNS)
    .eq("seller_id", userId)
    .neq("status", "deleted")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) console.error("[listMyProducts]", error.message);
  return (data ?? []) as unknown as ProductCard[];
}

// uuid 형식 검사 (주소창에 이상한 값이 들어와도 DB 오류가 나지 않게)
export function isUuid(v: unknown): v is string {
  return (
    typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
  );
}

// 게시글 수정 화면에 채울 기존 값 (판매자 본인만, RLS가 확인)
export type EditInitial = NonNullable<Awaited<ReturnType<typeof getEditData>>>;

export async function getEditData(id: string, userId: string) {
  if (!isUuid(id)) return null;
  const supabase = await createClient();

  const { data: p } = await supabase
    .from("products")
    .select(
      "id, seller_id, title, brand_id, category_id, purchase_place_code, size, condition_grade, " +
        "price, description, status, auth_status, category:categories!category_id(parent_id)",
    )
    .eq("id", id)
    .maybeSingle();

  const row = p as unknown as {
    id: string; seller_id: string; title: string; brand_id: string; category_id: string;
    purchase_place_code: string; size: string | null; condition_grade: string; price: number;
    description: string; status: string; auth_status: string;
    category: { parent_id: string } | { parent_id: string }[] | null;
  } | null;
  if (!row || row.seller_id !== userId || row.status !== "on_sale") return null;

  const [images, certs, colors, trades, brand] = await Promise.all([
    supabase.from("product_images").select("storage_path").eq("product_id", id).order("sort_order"),
    supabase.from("product_cert_images").select("storage_path, kind").eq("product_id", id).order("created_at"),
    supabase.from("product_colors").select("color_code").eq("product_id", id),
    supabase.from("product_trade_methods").select("trade_method_code").eq("product_id", id),
    getBrand(row.brand_id),
  ]);

  const certRows = (certs.data ?? []) as { storage_path: string; kind: string }[];
  const signed = certRows.length
    ? await supabase.storage.from("cert-docs").createSignedUrls(certRows.map((c) => c.storage_path), 3600)
    : { data: [] };
  const cat = Array.isArray(row.category) ? row.category[0] : row.category;

  return {
    id: row.id,
    authStatus: row.auth_status,
    title: row.title,
    brand,
    topCategoryId: cat?.parent_id ?? "",
    categoryId: row.category_id,
    placeCode: row.purchase_place_code,
    size: row.size ?? "",
    grade: row.condition_grade,
    price: String(row.price),
    description: row.description,
    imagePaths: (images.data ?? []).map((i) => i.storage_path as string),
    certs: certRows.map((c, i) => ({
      path: c.storage_path,
      kind: c.kind,
      url: signed.data?.[i]?.signedUrl ?? "",
    })),
    colors: (colors.data ?? []).map((c) => c.color_code as string),
    trades: (trades.data ?? []).map((t) => t.trade_method_code as string),
  };
}
