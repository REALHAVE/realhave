import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { productImageUrl } from "@/lib/catalog-url";

// 검색엔진·공유 미리보기용 상품 정보: 로그인 없이 공개된 상품만 (판매자 정보는 넣지 않음)
export type ProductSeo = {
  id: string;
  title: string;
  brandEn: string;
  brandKo: string | null;
  category: string | null;
  grade: string;
  price: number;
  status: string;
  image: string | null;
};

export async function getProductSeo(id: string): Promise<ProductSeo | null> {
  "use cache";
  cacheLife("minutes");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("product_cards")
      .select("id, title, brand_name, brand_name_ko, category_name, condition_grade, price, status, auth_status, thumb_path")
      .eq("id", id)
      .maybeSingle();
    if (!data || data.auth_status !== "approved") return null;
    return {
      id: data.id as string,
      title: data.title as string,
      brandEn: data.brand_name as string,
      brandKo: (data.brand_name_ko as string | null) ?? null,
      category: (data.category_name as string | null) ?? null,
      grade: data.condition_grade as string,
      price: Number(data.price),
      status: data.status as string,
      image: data.thumb_path ? productImageUrl(data.thumb_path as string) : null,
    };
  } catch {
    return null;
  }
}
