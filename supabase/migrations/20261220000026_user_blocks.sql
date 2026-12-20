-- =====================================================================
-- 26. 회원 차단 (2026-12-20)
--   · 회원 A가 회원 B를 차단하면 (서로에게 적용)
--       - A와 B는 서로의 상품을 볼 수 없음 (목록·검색·상세·찜 목록 모두)
--       - 새 채팅을 열 수 없고, 기존 채팅방에서도 메시지를 보낼 수 없음 (지난 대화 내용은 그대로 보임)
--   · 차단 목록은 차단한 본인만 볼 수 있음 (차단당한 사람에게는 알리지 않음)
--   · 차단·해제는 함수로만 (표를 직접 고칠 수 없음)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

-- 1) 차단 목록 --------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);
alter table public.user_blocks enable row level security;
-- 정책 없음 = 회원·방문자 직접 접근 불가 (아래 함수만 사용)
revoke all on public.user_blocks from anon, authenticated;

-- 2) 두 회원 사이에 차단이 있는지 (어느 쪽이든) ---------------------------------
create or replace function private.is_blocked_pair(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select a is not null and b is not null and exists (
    select 1 from public.user_blocks
     where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- 3) 상품 조회 규칙에 차단 반영 (공개 상품만 해당 — 내 상품·관리자 조회는 그대로) ----
drop policy if exists "products: 공개·본인·상품관리자 조회" on public.products;
create policy "products: 공개·본인·상품관리자 조회" on public.products
  for select to anon, authenticated
  using (
    (auth_status = 'approved' and status in ('on_sale', 'sold')
      and exists (select 1 from public.profiles s where s.id = seller_id and s.status = 'active')
      and not private.is_blocked_pair((select auth.uid()), seller_id))
    or seller_id = (select auth.uid())
    or private.is_admin('product')
  );

-- 4) 채팅: 차단된 사이에는 새 방 개설·메시지 전송 불가 ------------------------------
drop policy if exists "chat_rooms: 활동회원이 구매자로 개설" on public.chat_rooms;
create policy "chat_rooms: 활동회원이 구매자로 개설" on public.chat_rooms
  for insert to authenticated
  with check (buyer_id = (select auth.uid()) and private.is_active_user()
              and not private.is_blocked_pair(buyer_id, seller_id));

create or replace function private.is_room_blocked(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chat_rooms r
     where r.id = rid and private.is_blocked_pair(r.seller_id, r.buyer_id)
  );
$$;

drop policy if exists "messages: 당사자 전송" on public.messages;
create policy "messages: 당사자 전송" on public.messages
  for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.is_active_user()
              and private.is_room_participant(room_id)
              and not private.is_room_blocked(room_id));

-- 5) 차단하기 / 차단 해제 ---------------------------------------------------
create or replace function public.block_user(p_user_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요해요';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception '나 자신은 차단할 수 없어요';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception '회원을 찾을 수 없어요';
  end if;
  insert into public.user_blocks (blocker_id, blocked_id)
  values (auth.uid(), p_user_id)
  on conflict do nothing;
end;
$$;
revoke all on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

create or replace function public.unblock_user(p_user_id uuid)
returns void
language sql security definer set search_path = '' as $$
  delete from public.user_blocks where blocker_id = auth.uid() and blocked_id = p_user_id;
$$;
revoke all on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

-- 6) 내 차단 목록 (닉네임 포함) ---------------------------------------------
create or replace function public.my_blocks()
returns table (user_id uuid, nickname text, blocked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select b.blocked_id, p.nickname, b.created_at
    from public.user_blocks b
    join public.profiles p on p.id = b.blocked_id
   where b.blocker_id = auth.uid()
   order by b.created_at desc;
$$;
revoke all on function public.my_blocks() from public, anon;
grant execute on function public.my_blocks() to authenticated;

-- 7) 채팅방 차단 상태 (대화 당사자만): 'i_blocked' 내가 차단함 / 'blocked' 상대가 차단함 / 'none'
--    상대가 나를 차단했다는 사실은 화면에서 "대화할 수 없는 상대"로만 표시
create or replace function public.room_block_state(p_room_id uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
    when r.id is null then 'none'
    when exists (select 1 from public.user_blocks b
                  where b.blocker_id = auth.uid()
                    and b.blocked_id = case when r.seller_id = auth.uid() then r.buyer_id else r.seller_id end)
      then 'i_blocked'
    when private.is_blocked_pair(r.seller_id, r.buyer_id) then 'blocked'
    else 'none'
  end
  from (select 1) one
  left join public.chat_rooms r
    on r.id = p_room_id and auth.uid() in (r.seller_id, r.buyer_id);
$$;
revoke all on function public.room_block_state(uuid) from public, anon;
grant execute on function public.room_block_state(uuid) to authenticated;
