-- =====================================================================
-- 35. 아울렛 구매처 이름 띄어쓰기 (2026-12-26, 대표님 요청)
--   국내S프리미엄아울렛 → 국내S프리미엄 아울렛
--   국내L프리미엄아울렛 → 국내L프리미엄 아울렛
--   (상품 등록 화면에서 "국내S프리미엄 / 아울렛" 두 줄로 보이게)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 결과 같음)
-- =====================================================================

update public.purchase_places set name = '국내S프리미엄 아울렛' where code = 'dom_s_premium_outlet';
update public.purchase_places set name = '국내L프리미엄 아울렛' where code = 'dom_l_premium_outlet';

-- 확인: 아래 2줄이 띄어쓰기 된 이름으로 나오면 정상
select name as "구매처" from public.purchase_places
where code in ('dom_s_premium_outlet', 'dom_l_premium_outlet') order by sort_order;
