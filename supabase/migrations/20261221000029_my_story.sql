-- =====================================================================
-- 29. 내스토리 (2026-12-21) — 구매 기록 보관, 나중에 판매로 연결
--   · 나만 보기: 상품명, 구매일자, 구매처, 상품 사진, 구매영수증 사진
--   · 사진 저장소 story-images (비공개), 경로 {회원ID}/{스토리ID}/{파일} — 본인만 보기·올리기·지우기
--   · [판매하기]로 상품을 등록하면 product_id 로 연결 (판매중·판매완료 표시)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

create table if not exists public.stories (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.profiles (id) on delete cascade,
  title               text not null check (char_length(btrim(title)) between 2 and 60),
  purchase_date       date not null,
  purchase_place_code text references public.purchase_places (code),
  product_id          uuid references public.products (id) on delete set null,  -- 판매로 연결된 상품
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists stories_owner_idx on public.stories (owner_id, purchase_date desc);

create table if not exists public.story_images (
  id           uuid primary key default gen_random_uuid(),
  story_id     uuid not null references public.stories (id) on delete cascade,
  kind         text not null check (kind in ('photo', 'receipt')),
  storage_path text not null,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists story_images_story_idx on public.story_images (story_id, kind, sort_order);

drop trigger if exists stories_updated_at on public.stories;
create trigger stories_updated_at before update on public.stories
  for each row execute function private.set_updated_at();

-- 저장 전 검사: 구매일자는 미래 불가, 연결 상품은 내 상품만, 사진 경로는 내 폴더만
create or replace function private.stories_before()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if private.is_trusted() then return new; end if;
  if new.purchase_date > (now() at time zone 'Asia/Seoul')::date then
    raise exception '구매일자는 오늘 이후로 할 수 없어요';
  end if;
  if new.purchase_date < date '1950-01-01' then
    raise exception '구매일자를 확인해 주세요';
  end if;
  if new.product_id is not null and (tg_op = 'INSERT' or new.product_id is distinct from old.product_id) then
    if not exists (select 1 from public.products where id = new.product_id and seller_id = new.owner_id) then
      raise exception '내 상품만 연결할 수 있어요';
    end if;
  end if;
  if tg_op = 'UPDATE' and (new.owner_id <> old.owner_id or new.created_at <> old.created_at) then
    raise exception '변경할 수 없는 항목입니다';
  end if;
  return new;
end $$;

drop trigger if exists stories_before on public.stories;
create trigger stories_before before insert or update on public.stories
  for each row execute function private.stories_before();

create or replace function private.story_images_before()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  owner uuid;
begin
  if private.is_trusted() then return new; end if;
  select owner_id into owner from public.stories where id = new.story_id;
  if owner is null or new.storage_path not like owner::text || '/' || new.story_id::text || '/%' then
    raise exception '잘못된 사진 경로예요';
  end if;
  return new;
end $$;

drop trigger if exists story_images_before on public.story_images;
create trigger story_images_before before insert or update on public.story_images
  for each row execute function private.story_images_before();

-- 규칙: 본인만 (관리자도 열람 불가)
alter table public.stories      enable row level security;
alter table public.story_images enable row level security;

drop policy if exists "stories: 본인 조회" on public.stories;
drop policy if exists "stories: 본인 등록" on public.stories;
drop policy if exists "stories: 본인 수정" on public.stories;
drop policy if exists "stories: 본인 삭제" on public.stories;
create policy "stories: 본인 조회" on public.stories
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "stories: 본인 등록" on public.stories
  for insert to authenticated with check (owner_id = (select auth.uid()) and private.is_active_user());
create policy "stories: 본인 수정" on public.stories
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "stories: 본인 삭제" on public.stories
  for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "story_images: 본인 조회" on public.story_images;
drop policy if exists "story_images: 본인 등록" on public.story_images;
drop policy if exists "story_images: 본인 삭제" on public.story_images;
create policy "story_images: 본인 조회" on public.story_images
  for select to authenticated
  using (exists (select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())));
create policy "story_images: 본인 등록" on public.story_images
  for insert to authenticated
  with check (exists (select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())));
create policy "story_images: 본인 삭제" on public.story_images
  for delete to authenticated
  using (exists (select 1 from public.stories s where s.id = story_id and s.owner_id = (select auth.uid())));

grant select, insert, update, delete on public.stories      to authenticated;
grant select, insert, delete         on public.story_images to authenticated;
revoke all on public.stories, public.story_images from anon;

-- 사진 저장소 (비공개)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('story-images', 'story-images', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

drop policy if exists "realhave story-images 본인 조회" on storage.objects;
drop policy if exists "realhave story-images 본인 업로드" on storage.objects;
drop policy if exists "realhave story-images 본인 삭제" on storage.objects;
create policy "realhave story-images 본인 조회" on storage.objects
  for select to authenticated
  using (bucket_id = 'story-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "realhave story-images 본인 업로드" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'story-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and private.is_active_user());
create policy "realhave story-images 본인 삭제" on storage.objects
  for delete to authenticated
  using (bucket_id = 'story-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
