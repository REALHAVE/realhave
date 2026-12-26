-- =====================================================================
-- 34. 구매처(국내) 목록 변경 (2026-12-26, 대표님 요청)
--   1행: 국내H백화점 · 국내S백화점 · 국내L백화점 · 국내G백화점
--   2행: 국내S프리미엄아울렛 · 국내L프리미엄아울렛 · 국내로드샵 · 국내면세점
--   · 새로 추가: 국내G백화점, 국내S프리미엄아울렛, 국내L프리미엄아울렛
--   · '국내구매' 삭제 + 이 값으로 등록된 상품 1개 삭제 (대표님 요청)
--       → 샘플 상품 "베오플레이 H95 헤드폰" (판매자: 리얼해브샘플, 사진·채팅 없음)
--   · 해외 목록은 그대로 (순서 번호만 국내 뒤로 이어 붙임)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 결과 같음)
-- =====================================================================

begin;

-- 1) 새 구매처 추가
insert into public.purchase_places (code, region, name, sort_order) values
  ('dom_g_dept',           'domestic', '국내G백화점',         4),
  ('dom_s_premium_outlet', 'domestic', '국내S프리미엄아울렛', 5),
  ('dom_l_premium_outlet', 'domestic', '국내L프리미엄아울렛', 6)
on conflict (code) do nothing;

-- 2) 순서 정리
update public.purchase_places p
set sort_order = v.ord
from (values
  ('dom_h_dept',           1),
  ('dom_s_dept',           2),
  ('dom_l_dept',           3),
  ('dom_g_dept',           4),
  ('dom_s_premium_outlet', 5),
  ('dom_l_premium_outlet', 6),
  ('dom_roadshop',         7),
  ('dom_dutyfree',         8),
  ('ovs_dept',            11),
  ('ovs_roadshop',        12),
  ('ovs_dutyfree',        13),
  ('ovs_etc',             14)
) as v(code, ord)
where p.code = v.code;

-- 3) '국내구매' 상품 삭제 (확인된 샘플 상품 1개만) → 나의옷장 기록의 '국내구매'는 비움 → 구매처 삭제
delete from public.products
where id = '6328c21b-a468-4b19-8fe7-441c185f5f5f' and purchase_place_code = 'dom_etc';

update public.stories set purchase_place_code = null where purchase_place_code = 'dom_etc';

delete from public.purchase_places where code = 'dom_etc';

commit;

-- 확인: 국내 8줄이 위 순서대로, 그 뒤 해외 4줄이 나오면 정상 ('국내구매' 없음)
select region as "구분", name as "구매처"
from public.purchase_places order by sort_order;
