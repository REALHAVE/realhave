-- =====================================================================
-- 24. 브랜드 추가 (2026-12-08, 대표님 요청 47줄 중 중복 1·기존 6 제외 → 새로 40개)
--   · 이미 있는 브랜드(샤넬·구찌·에르메스·루이비통·로로피아나·프라다)와 겹치면 건너뜀
--   · 인기브랜드(홈 화면 9칸)는 바꾸지 않음 — 일반 브랜드로 추가
--   · 영문명은 기존처럼 대문자, A-Z 색인 글자는 자동으로 정해짐
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 중복 생기지 않음)
-- =====================================================================

insert into public.brands (name_en, name_ko, origin_country) values
  ('ALEXANDER MCQUEEN',   '알렉산더 맥퀸',       '영국'),
  ('ALEXANDER WANG',      '알렉산더 왕',         '미국'),
  ('BALENCIAGA',          '발렌시아가',          '프랑스'),
  ('BALMAIN',             '발망',                '프랑스'),
  ('BOTTEGA VENETA',      '보테가 베네타',       '이탈리아'),
  ('BRUNELLO CUCINELLI',  '브루넬로 쿠치넬리',   '이탈리아'),
  ('BURBERRY',            '버버리',              '영국'),
  ('C.P. COMPANY',        '씨피컴퍼니',          '이탈리아'),
  ('CARTIER',             '까르띠에',            '프랑스'),
  ('CELINE',              '셀린느',              '프랑스'),
  ('CHLOÉ',               '끌로에',              '프랑스'),
  ('CHRISTIAN LOUBOUTIN', '크리스찬 루부탱',     '프랑스'),
  ('COMME DES GARÇONS',   '꼼데가르송',          '일본'),
  ('DIOR',                '디올',                '프랑스'),
  ('DOLCE & GABBANA',     '돌체앤가바나',        '이탈리아'),
  ('FENDI',               '펜디',                '이탈리아'),
  ('FERRAGAMO',           '페라가모',            '이탈리아'),
  ('GIVENCHY',            '지방시',              '프랑스'),
  ('GOYARD',              '고야드',              '프랑스'),
  ('ISABEL MARANT',       '이자벨 마랑',         '프랑스'),
  ('JIL SANDER',          '질 샌더',             '독일'),
  ('JIMMY CHOO',          '지미추',              '영국'),
  ('LOEWE',               '로에베',              '스페인'),
  ('MAISON MARGIELA',     '메종 마르지엘라',     '프랑스'),
  ('MAX MARA',            '막스마라',            '이탈리아'),
  ('MIU MIU',             '미우미우',            '이탈리아'),
  ('MONCLER',             '몽클레어',            '이탈리아'),
  ('OFF-WHITE',           '오프화이트',          '이탈리아'),
  ('RALPH LAUREN',        '랄프 로렌',           '미국'),
  ('RICK OWENS',          '릭 오웬스',           '미국'),
  ('SAINT LAURENT',       '생로랑',              '프랑스'),
  ('STELLA MCCARTNEY',    '스텔라 매카트니',     '영국'),
  ('STONE ISLAND',        '스톤 아일랜드',       '이탈리아'),
  ('THOM BROWNE',         '톰 브라운',           '미국'),
  ('TOM FORD',            '톰 포드',             '미국'),
  ('VALENTINO',           '발렌티노',            '이탈리아'),
  ('VAN CLEEF & ARPELS',  '반클리프 앤 아펠',    '프랑스'),
  ('VERSACE',             '베르사체',            '이탈리아'),
  ('VIVIENNE WESTWOOD',   '비비안 웨스트우드',   '영국'),
  ('ZEGNA',               '제냐',                '이탈리아')
on conflict (name_en) do nothing;

-- 확인: 아래 결과의 "브랜드 수" 가 50 이면 정상 (기존 10 + 새로 40)
select count(*) as "브랜드 수" from public.brands;
