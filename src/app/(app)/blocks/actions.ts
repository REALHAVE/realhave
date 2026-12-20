"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export type BlockResult = { error?: string; message?: string };

function friendly(message: string, fallback: string) {
  return /[가-힣]/.test(message) ? message : fallback;
}

// 회원 차단: 서로의 상품이 안 보이고, 채팅을 주고받을 수 없음 (DB 규칙이 처리)
export async function blockUser(userId: string, roomId?: string): Promise<BlockResult> {
  if (!isUuid(userId)) return { error: "잘못된 요청입니다." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("block_user", { p_user_id: userId });
  if (error) return { error: friendly(error.message, "차단하지 못했어요. 다시 시도해 주세요.") };
  if (roomId && isUuid(roomId)) revalidatePath(`/chat/${roomId}`);
  revalidatePath("/blocks");
  revalidatePath("/");
  return { message: "차단했어요." };
}

export async function unblockUser(userId: string, roomId?: string): Promise<BlockResult> {
  if (!isUuid(userId)) return { error: "잘못된 요청입니다." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("unblock_user", { p_user_id: userId });
  if (error) return { error: friendly(error.message, "차단을 해제하지 못했어요. 다시 시도해 주세요.") };
  if (roomId && isUuid(roomId)) revalidatePath(`/chat/${roomId}`);
  revalidatePath("/blocks");
  revalidatePath("/");
  return { message: "차단을 해제했어요." };
}
