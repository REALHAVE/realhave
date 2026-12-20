-- =====================================================================
-- 27. 차단 보완 (2026-12-20)
--   · 관리자 계정도 회원 화면(홈·검색·상세·찜)에서는 차단한/차단당한 회원의 상품이 안 보이게
--     → 회원 화면 전용 목록(member_product_cards) 추가. 관리자 페이지는 기존 목록 그대로(전체 보임)
--   · 차단된 사이에서 "메시지"를 누르면 채팅방으로 이동하지 않고 바로 안내
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

-- 1) 회원 화면 전용 상품 목록: 기존 목록에서 차단 관계인 판매자 상품만 뺌 (내 상품은 그대로)
create or replace view public.member_product_cards
with (security_invoker = true) as
select c.*
  from public.product_cards c
 where c.seller_id = (select auth.uid())
    or not private.is_blocked_pair((select auth.uid()), c.seller_id);

grant select on public.member_product_cards to anon, authenticated, service_role;

-- 2) 내가 상대를 차단했는지 (안내 문구 구분용)
create or replace function private.has_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_blocks where blocker_id = a and blocked_id = b);
$$;

-- 3) 채팅 시작: 차단된 사이면 바로 안내 (기존 방이 있어도)
create or replace function public.start_chat(p_product_id uuid)
returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  rid uuid;
  sid uuid;
begin
  if auth.uid() is null then
    raise exception '로그인이 필요합니다';
  end if;

  select seller_id into sid from public.products where id = p_product_id;
  if sid is not null and private.is_blocked_pair(auth.uid(), sid) then
    if private.has_blocked(auth.uid(), sid) then
      raise exception '차단한 회원이에요. 마이페이지 > 차단 관리에서 해제하면 대화할 수 있어요';
    end if;
    raise exception '대화할 수 없는 상대예요';
  end if;

  select id into rid from public.chat_rooms
   where product_id = p_product_id and buyer_id = auth.uid();
  if rid is not null then
    return rid;
  end if;

  if sid = auth.uid() then
    raise exception '내 상품에는 채팅을 시작할 수 없어요';
  end if;

  insert into public.chat_rooms (product_id, buyer_id, seller_id)
  values (p_product_id, auth.uid(), auth.uid())  -- seller_id 는 트리거가 상품 정보로 바꿈
  returning id into rid;
  return rid;
end $$;
