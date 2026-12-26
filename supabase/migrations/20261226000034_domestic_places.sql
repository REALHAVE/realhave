-- =====================================================================
-- 34. 구매처(국내) 목록 변경 (2026-12-26, 대표님 요청)
--   1행: 국내H백화점 · 국내S백화점 · 국내L백화점 · 국내G백화점
--   2행: 국내S프리미엄아울렛 · 국내L프리미엄아울렛 · 국내로드샵 · 국내면세점
--   · 새로 추가: 국내G백화점, 국내S프리미엄아울렛, 국내L프리미엄아울렛
--   · '국내구매'는 목록에서 숨김 (이미 이 값으로 등록된 상품 1개가 있어 지우지 않음)
--   · 해외 목록은 그대로 (순서 번호만 국내 뒤로 이어 붙임)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 결과 같음)
-- =====================================================================

begin;

insert into public.purchase_places (code, region, name, sort_order) values
  ('dom_g_dept',          'domestic', '국내G백화점',         4),
  ('dom_s_premium_outlet', 'domestic', '국내S프리미엄아울렛', 5),
  ('dom_l_premium_outlet', 'domestic', '국내L프리미엄아울렛', 6)
on conflict (code) do nothing;

update public.purchase_places p
set sort_order = v.ord, is_active = v.active
from (values
  ('dom_h_dept',           1, true),
  ('dom_s_dept',           2, true),
  ('dom_l_dept',           3, true),
  ('dom_g_dept',           4, true),
  ('dom_s_premium_outlet', 5, true),
  ('dom_l_premium_outlet', 6, true),
  ('dom_roadshop',         7, true),
  ('dom_dutyfree',         8, true),
  ('dom_etc',              9, false),
  ('ovs_dept',            11, true),
  ('ovs_roadshop',        12, true),
  ('ovs_dutyfree',        13, true),
  ('ovs_etc',             14, true)
) as v(code, ord, active)
where p.code = v.code;

commit;

-- 확인: 국내 8줄이 위 순서대로, 그 뒤 해외 4줄이 나오면 정상
select region as "구분", name as "구매처"
from public.purchase_places where is_active order by sort_order;
