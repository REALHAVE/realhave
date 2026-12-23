import type { Metadata, Viewport } from "next";
import { Fraunces, Noto_Sans_KR, Playfair_Display } from "next/font/google";
import AppBridge from "@/components/AppBridge";
import "./globals.css";

// 목업과 같은 폰트 3종 (Google Fonts를 우리 서버에서 직접 제공)
const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  preload: false, // 한글 글꼴은 용량이 커서 미리 받지 않고 필요한 글자만 받음
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700", "900"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.realhave.co.kr"),
  // 검색 결과 제목: 한글 이름을 앞에 (네이버 "리얼해브" 검색)
  title: "리얼해브 Real HAVE - 정품인증 중고명품 거래",
  description:
    "리얼해브는 백화점·정식 매장에서 구입한 명품만 정품인증 후 거래하는 중고명품 개인간 거래 서비스입니다.",
  // 검색 결과·카카오톡·네이버 공유 미리보기
  openGraph: {
    type: "website",
    siteName: "리얼해브 Real HAVE",
    title: "리얼해브 Real HAVE - 정품인증 중고명품 거래",
    description:
      "리얼해브는 백화점·정식 매장에서 구입한 명품만 정품인증 후 거래하는 중고명품 개인간 거래 서비스입니다.",
    url: "/",
    locale: "ko_KR",
  },
  applicationName: "리얼해브",
  // 아이폰 "홈 화면에 추가" 시 앱처럼 열리게
  appleWebApp: { capable: true, title: "리얼해브", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // 검색엔진 사이트 소유 확인 (공개 값)
  verification: {
    google: "IixTuzdv7ixvwnJecqDe5k2tpCjI0cO2v_VwPOfBxxY",
    other: { "naver-site-verification": "65b67a8b4cf669483f7df20c429128b697d75135" },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4D1437",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${notoSansKr.variable} ${fraunces.variable} ${playfair.variable}`}
    >
      <body>
        {children}
        <AppBridge />
      </body>
    </html>
  );
}
