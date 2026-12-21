-- =====================================================================
-- 30. 마이스토리 최대 30개 (2026-12-21)
--   · 회원 1명당 마이스토리 기록은 30개까지 (삭제하면 다시 등록 가능)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

create or replace function private.stories_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.is_trusted() then return new; end if;
  -- 같은 회원이 동시에 여러 개를 저장해도 30개를 넘지 않도록 회원 단위로 잠금
  perform pg_advisory_xact_lock(hashtext('stories:' || new.owner_id::text));
  if (select count(*) from public.stories where owner_id = new.owner_id) >= 30 then
    raise exception '마이스토리는 최대 30개까지 기록할 수 있어요. 기존 스토리를 삭제한 뒤 등록해 주세요';
  end if;
  return new;
end $$;

drop trigger if exists stories_limit on public.stories;
create trigger stories_limit before insert on public.stories
  for each row execute function private.stories_limit();
