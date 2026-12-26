-- =====================================================================
-- 33. 인기브랜드(홈 화면 9칸) 순서 변경 (2026-12-26, 대표님 요청)
--   에르메스 → 샤넬 → 디올 → 루이비통 → 프라다 → 구찌 → 롤렉스 → 티파니앤코 → 보테가 베네타
--   · 빠지는 브랜드: 뱅앤올룹슨, 로로피아나 (일반 브랜드로 남음)
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 결과 같음)
-- =====================================================================

begin;

-- 1) 기존 인기브랜드 모두 해제
update public.brands set is_popular = false, popular_order = null where is_popular;

-- 2) 새 순서로 지정
update public.brands b set is_popular = true, popular_order = v.ord
from (values
  ('HERMÈS',         1),
  ('CHANEL',         2),
  ('DIOR',           3),
  ('LOUIS VUITTON',  4),
  ('PRADA',          5),
  ('GUCCI',          6),
  ('ROLEX',          7),
  ('TIFFANY & CO.',  8),
  ('BOTTEGA VENETA', 9)
) as v(name_en, ord)
where b.name_en = v.name_en;

commit;

-- 확인: 아래 9줄이 위 순서대로 나오면 정상
select popular_order as "순서", name_ko as "브랜드"
from public.brands where is_popular order by popular_order;
