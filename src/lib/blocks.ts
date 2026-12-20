import { isUuid } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export type BlockedUser = { user_id: string; nickname: string | null; blocked_at: string };
export type RoomBlockState = "none" | "i_blocked" | "blocked";

// 내가 차단한 회원 목록 (나에게만 보임)
export async function getMyBlocks(): Promise<BlockedUser[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_blocks");
  return (data ?? []) as BlockedUser[];
}

// 채팅방 차단 상태: 내가 차단함 / 상대가 차단함(이유는 밝히지 않음) / 없음
export async function getRoomBlockState(roomId: string): Promise<RoomBlockState> {
  if (!isUuid(roomId)) return "none";
  const supabase = await createClient();
  const { data } = await supabase.rpc("room_block_state", { p_room_id: roomId });
  return data === "i_blocked" || data === "blocked" ? data : "none";
}
