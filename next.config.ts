import type { NextConfig } from "next";

// 브라우저 보안 설정 (13-4 보안 점검)
const securityHeaders = [
  // 다른 사이트가 리얼해브를 몰래 틀(iframe) 안에 넣어 클릭을 유도하는 공격 방지
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // 파일 종류를 속이는 공격 방지
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 다른 사이트로 이동할 때 리얼해브 주소 전체(검색어 등)를 넘기지 않음
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 쓰지 않는 기기 기능은 막음 (카메라는 사진 올리기에 필요할 수 있어 리얼해브에만 허용)
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  // 항상 https(암호화)로만 접속
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false, // 서버 종류(Next.js)를 응답에 드러내지 않음
  headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
