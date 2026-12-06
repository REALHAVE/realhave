"use client";

import { useEffect } from "react";
import { hideSplash, isNativeApp, registerAppUrlHandler, registerPushHandlers } from "@/lib/native-app";
import { createClient } from "@/lib/supabase/client";

// 리얼해브 앱 안에서만 동작 (일반 브라우저에서는 아무것도 하지 않음)
//  · 휴대폰 브라우저에서 로그인하고 앱으로 돌아오는 링크 처리
//  · 로그인한 회원이면 푸시 알림 권한 요청 + 이 휴대폰 알림 주소 등록, 알림 누르면 채팅방 열기
export default function AppBridge() {
  useEffect(() => {
    hideSplash();
    return registerAppUrlHandler();
  }, []);

  useEffect(() => {
    if (!isNativeApp()) return;
    let cleanup = () => {};
    let cancelled = false;
    const supabase = createClient();
    supabase.auth.getUser().then((res: { data: { user: unknown } }) => {
      if (cancelled || !res.data.user) return; // 로그인 전에는 알림 권한을 묻지 않음
      cleanup = registerPushHandlers(async (token, platform) => {
        const { error } = await supabase.rpc("register_push_token", { p_token: token, p_platform: platform });
        return !error;
      });
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  return null;
}
