-- =====================================================================
-- 23. 앱 푸시 알림 (14-4)
--   · push_tokens : 휴대폰마다 받은 알림 주소(FCM 토큰) — 회원은 함수로만 등록/해제, 직접 읽기·쓰기 불가
--   · push_sent   : 같은 메시지 알림을 두 번 보내지 않게 기록 (서버 전용)
--   · 채팅 메시지가 저장되면 DB가 리얼해브 서버(/api/push/message)에 "메시지 id"만 알려줌
--     → 서버가 비밀 키로 그 메시지를 직접 다시 읽어 상대방에게 알림 (가짜 요청으로 내용을 꾸밀 수 없음)
-- =====================================================================

create extension if not exists pg_net;

-- 1) 알림 주소 --------------------------------------------------------------
create table if not exists public.push_tokens (
  token      text primary key check (char_length(token) between 20 and 4096),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  platform   text not null check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
-- 정책 없음 = 회원·방문자 직접 접근 불가 (서버 비밀 키와 아래 함수만 사용)
revoke all on public.push_tokens from anon, authenticated;

-- 2) 보낸 알림 기록 (중복 방지) ---------------------------------------------
create table if not exists public.push_sent (
  message_id uuid primary key,
  sent_at    timestamptz not null default now()
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;

-- 3) 내 휴대폰 알림 주소 등록 (같은 휴대폰에 다른 계정으로 로그인하면 새 계정으로 옮김) ---------
create or replace function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception '로그인이 필요해요';
  end if;
  if p_token is null or char_length(p_token) not between 20 and 4096 then
    raise exception '알림 주소가 올바르지 않아요';
  end if;
  if p_platform not in ('android', 'ios') then
    raise exception '지원하지 않는 기기예요';
  end if;
  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;
revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- 4) 내 휴대폰 알림 주소 해제 (로그아웃할 때) --------------------------------------
create or replace function public.unregister_push_token(p_token text)
returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;

-- 5) 채팅 메시지가 저장되면 서버에 알림 요청 -----------------------------------
create or replace function private.push_new_message()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://www.realhave.co.kr/api/push/message',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- 알림 요청이 실패해도 메시지 저장은 막지 않음
  return new;
end;
$$;

drop trigger if exists messages_push_after on public.messages;
create trigger messages_push_after
  after insert on public.messages
  for each row execute function private.push_new_message();
