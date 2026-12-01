import type { MetadataRoute } from "next";

// 휴대폰 "홈 화면에 추가" 정보 (PWA)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "리얼해브 Real HAVE",
    short_name: "리얼해브",
    description: "정품인증 중고명품 개인간 거래",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFDF9",
    theme_color: "#4D1437",
    lang: "ko",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
