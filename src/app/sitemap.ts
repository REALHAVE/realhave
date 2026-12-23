import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";

const SITE = "https://www.realhave.co.kr";

// 공개 상품 목록 (로그인 없이 보이는 것만, 1시간마다 새로)
async function publicProducts() {
  "use cache";
  cacheLife("hours");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return [];
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("product_cards")
      .select("id, bumped_at")
      .eq("auth_status", "approved")
      .eq("status", "on_sale")
      .order("bumped_at", { ascending: false })
      .limit(5000);
    return (data ?? []) as { id: string; bumped_at: string }[];
  } catch {
    return [];
  }
}

// 검색엔진에 알려 줄 주소 목록 (/sitemap.xml)
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE}/category`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/designers`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/notices`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${SITE}/terms`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${SITE}/privacy`, changeFrequency: "monthly", priority: 0.2 },
  ];
  const products = (await publicProducts()).map((p) => ({
    url: `${SITE}/products/${p.id}`,
    lastModified: new Date(p.bumped_at),
    changeFrequency: "daily" as const,
    priority: 0.6,
  }));
  return [...fixed, ...products];
}
