-- =====================================================================
-- 36. '지갑/벨트' → '지갑/벨트/모자' + 모자 소분류 + 브랜드 2개 (2026-12-26, 대표님 요청)
--   · 소분류: 여성지갑 · 남성지갑 · 여성벨트 · 남성벨트 · 여성모자(새) · 남성모자(새)
--   · '카드지갑/코인케이스' 소분류 삭제
--       + 그 소분류의 샘플 상품 "구찌지 카드지갑"(리얼해브샘플, 사진·채팅 없음) 삭제 — 대표님 결정
--   · 브랜드: HELEN KAMINSKI(헬렌카민스키, 호주), UGG(어그, 호주(미국))
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 결과 같음)
-- =====================================================================

begin;

-- 1) 대분류 이름 변경
update public.categories set name = '지갑/벨트/모자'
where id = 'cde910ea-1be7-4a73-be1c-115bb6aecbf0' and parent_id is null;

-- 2) 모자 소분류 추가
insert into public.categories (parent_id, name, sort_order) values
  ('cde910ea-1be7-4a73-be1c-115bb6aecbf0', '여성모자', 5),
  ('cde910ea-1be7-4a73-be1c-115bb6aecbf0', '남성모자', 6)
on conflict (parent_id, name) do nothing;

-- 3) 샘플 상품 삭제 → 카드지갑/코인케이스 소분류 삭제
delete from public.products
where id = 'b8005ca3-19af-4221-839f-86998ff665bf'
  and category_id = '83f43681-4e91-422d-9376-550f6eb54442';

delete from public.categories where id = '83f43681-4e91-422d-9376-550f6eb54442';

-- 4) 브랜드 추가
insert into public.brands (name_en, name_ko, origin_country) values
  ('HELEN KAMINSKI', '헬렌카민스키', '호주'),
  ('UGG',            '어그',         '호주(미국)')
on conflict (name_en) do nothing;

commit;

-- 확인: 대분류 '지갑/벨트/모자', 소분류 '여성지갑, 남성지갑, 여성벨트, 남성벨트, 여성모자, 남성모자', 브랜드 수 202 이면 정상
select
  (select name from public.categories where id = 'cde910ea-1be7-4a73-be1c-115bb6aecbf0') as "대분류",
  (select string_agg(name, ', ' order by sort_order) from public.categories
    where parent_id = 'cde910ea-1be7-4a73-be1c-115bb6aecbf0') as "소분류",
  (select count(*) from public.brands) as "브랜드 수";
