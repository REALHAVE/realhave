-- =====================================================================
-- 28. 내 프로필 수정 (2026-12-21) — 프로필 사진 · 닉네임
--   · 닉네임: 2~20자, 중복 불가(대소문자 구분 없이), 30일에 1번만 변경
--             운영자로 오인될 수 있는 이름(리얼해브·관리자·운영자 등) 사용 불가
--   · 프로필 사진: avatars 저장소(공개), 경로 {회원ID}/{파일}, 5MB 이하 JPG·PNG·WEBP
--   · 회원이 profiles 를 직접 고쳐서 제한을 피하지 못하도록 아래 함수로만 변경
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

-- 1) 마지막 닉네임 변경 시각 (가입 때 정한 닉네임은 해당 없음)
alter table public.profiles add column if not exists nickname_changed_at timestamptz;

-- 2) 대소문자만 다른 닉네임도 중복으로 막기 (동시에 같은 이름으로 바꾸는 경우까지)
create unique index if not exists profiles_nickname_lower_key on public.profiles (lower(nickname));

-- 3) 회원 본인이 닉네임·사진을 직접 고치지 못하게 (함수 안에서는 허용)
create or replace function private.guard_profiles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.is_trusted() then return new; end if;

  if new.id <> old.id or new.created_at <> old.created_at then
    raise exception '변경할 수 없는 항목입니다';
  end if;

  if old.id = auth.uid() then
    if new.status <> old.status then
      raise exception '회원 상태는 관리자만 변경할 수 있습니다';
    end if;
    if new.nickname <> old.nickname
       or new.avatar_path is distinct from old.avatar_path
       or new.nickname_changed_at is distinct from old.nickname_changed_at then
      raise exception '프로필은 마이페이지 > 프로필 수정에서 바꿔 주세요';
    end if;
  else
    -- 관리자가 다른 회원을 수정하는 경우
    if new.nickname <> old.nickname
       or new.avatar_path is distinct from old.avatar_path
       or new.nickname_changed_at is distinct from old.nickname_changed_at then
      raise exception '관리자는 회원 상태만 변경할 수 있습니다';
    end if;
  end if;
  return new;
end $$;

-- 4) 닉네임 변경
create or replace function public.change_nickname(p_nickname text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  nick text := btrim(coalesce(p_nickname, ''));
  cur  record;
  next_at timestamptz;
begin
  if uid is null then
    raise exception '로그인이 필요합니다';
  end if;
  if not private.is_active_user() then
    raise exception '이용이 제한된 계정은 닉네임을 바꿀 수 없어요';
  end if;
  if char_length(nick) < 2 or char_length(nick) > 20 then
    raise exception '닉네임은 2~20자로 입력해주세요';
  end if;
  if nick ~ '\s{2,}' then
    raise exception '닉네임에 띄어쓰기를 연속으로 쓸 수 없어요';
  end if;
  if lower(replace(nick, ' ', '')) ~ '(리얼해브|리얼헤브|realhave|관리자|운영자|운영팀|고객센터|admin)' then
    raise exception '운영자로 오인될 수 있는 닉네임은 쓸 수 없어요';
  end if;

  select nickname, nickname_changed_at into cur from public.profiles where id = uid;
  if not found then
    raise exception '회원 정보를 찾을 수 없어요';
  end if;
  if cur.nickname = nick then
    raise exception '지금 쓰는 닉네임과 같아요';
  end if;
  if cur.nickname_changed_at is not null and cur.nickname_changed_at > now() - interval '30 days' then
    next_at := cur.nickname_changed_at + interval '30 days';
    raise exception '닉네임은 30일에 한 번 바꿀 수 있어요 (%부터 가능)',
      to_char(next_at at time zone 'Asia/Seoul', 'YYYY-MM-DD');
  end if;
  if exists (select 1 from public.profiles where lower(nickname) = lower(nick) and id <> uid) then
    raise exception '이미 사용 중인 닉네임이에요';
  end if;

  perform private.trusted_on();
  begin
    update public.profiles set nickname = nick, nickname_changed_at = now() where id = uid;
  exception when unique_violation then
    perform private.trusted_off();
    raise exception '이미 사용 중인 닉네임이에요';
  end;
  perform private.trusted_off();
end $$;

-- 5) 프로필 사진 지정·삭제 (p_path 가 null 이면 기본 이미지로)
create or replace function public.set_avatar(p_path text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception '로그인이 필요합니다';
  end if;
  if p_path is not null then
    if not private.is_active_user() then
      raise exception '이용이 제한된 계정은 프로필 사진을 바꿀 수 없어요';
    end if;
    if p_path !~ ('^' || uid::text || '/[A-Za-z0-9_-]{1,40}\.(jpg|jpeg|png|webp)$') then
      raise exception '잘못된 사진 경로예요';
    end if;
  end if;

  perform private.trusted_on();
  update public.profiles set avatar_path = p_path where id = uid;
  perform private.trusted_off();
end $$;

revoke all on function public.change_nickname(text) from public, anon;
revoke all on function public.set_avatar(text)      from public, anon;
grant execute on function public.change_nickname(text) to authenticated;
grant execute on function public.set_avatar(text)      to authenticated;

-- 6) 프로필 사진 저장소 (공개: 사진 주소로 누구나 볼 수 있음)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "realhave avatars 본인 조회" on storage.objects;
drop policy if exists "realhave avatars 본인 업로드" on storage.objects;
drop policy if exists "realhave avatars 본인 삭제" on storage.objects;

create policy "realhave avatars 본인 조회" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "realhave avatars 본인 업로드" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and private.is_active_user());
create policy "realhave avatars 본인 삭제" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
