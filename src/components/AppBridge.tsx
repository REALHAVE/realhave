"use client";

import { useEffect } from "react";
import { registerAppUrlHandler } from "@/lib/native-app";

// 리얼해브 앱 안에서만 동작: 휴대폰 브라우저에서 로그인하고 앱으로 돌아오는 링크를 받아 처리
// 일반 브라우저에서는 아무것도 하지 않음
export default function AppBridge() {
  useEffect(() => registerAppUrlHandler(), []);
  return null;
}
