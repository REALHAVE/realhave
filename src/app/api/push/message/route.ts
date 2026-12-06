import { NextResponse, type NextRequest } from "next/server";
import { sendPush } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";

// 채팅 메시지가 저장되면 DB(트리거)가 { id } 만 보내 옴 → 서버가 그 메시지를 직접 다시 읽어 상대방 휴대폰에 알림
// 누가 이 주소를 직접 불러도: 실제로 방금(2분 안) 저장된 메시지여야 하고, 한 메시지에 한 번만 보냄
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FRESH_MS = 2 * 60 * 1000;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { id?: unknown };
  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) return NextResponse.json({ ok: false }, { status: 400 });

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ ok: false, reason: "server key missing" }, { status: 500 });
  }

  const { data: m } = await admin
    .from("messages")
    .select("id, room_id, sender_id, body, image_path, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!m || Date.now() - new Date(m.created_at).getTime() > FRESH_MS) return NextResponse.json({ ok: true, skipped: "stale" });

  // 한 메시지에 한 번만 (이미 기록돼 있으면 중단)
  const { error: dupErr } = await admin.from("push_sent").insert({ message_id: m.id });
  if (dupErr) return NextResponse.json({ ok: true, skipped: "duplicate" });

  const { data: room } = await admin
    .from("chat_rooms")
    .select("id, seller_id, buyer_id")
    .eq("id", m.room_id)
    .maybeSingle();
  if (!room) return NextResponse.json({ ok: true, skipped: "no room" });
  const recipient = room.seller_id === m.sender_id ? room.buyer_id : room.seller_id;

  const [{ data: sender }, { data: tokens }] = await Promise.all([
    admin.from("profiles").select("nickname").eq("id", m.sender_id).maybeSingle(),
    admin.from("push_tokens").select("token").eq("user_id", recipient),
  ]);
  const list = (tokens ?? []).map((t) => t.token as string);
  if (list.length === 0) return NextResponse.json({ ok: true, skipped: "no device" });

  const text = (m.body ?? "").trim();
  const result = await sendPush(list, {
    title: sender?.nickname ?? "리얼해브",
    body: text ? (text.length > 80 ? `${text.slice(0, 80)}…` : text) : "사진을 보냈어요",
    url: `/chat/${room.id}`,
    group: room.id,
  });
  if (result.dead.length) await admin.from("push_tokens").delete().in("token", result.dead);
  return NextResponse.json({ ok: true, sent: result.sent });
}
