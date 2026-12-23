import type { MetadataRoute } from "next";

const SITE = "https://www.realhave.co.kr";

// 검색엔진(네이버·구글) 수집 규칙: 공개 화면만 수집, 로그인·관리자·개인 화면은 제외
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api",
          "/auth",
          "/sell",
          "/wishlist",
          "/chat",
          "/sales",
          "/purchases",
          "/withdraw",
          "/support",
          "/report",
          "/mystory",
          "/mypage",
          "/blocks",
          "/login",
          "/signup",
          "/forgot",
        ],
      },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
