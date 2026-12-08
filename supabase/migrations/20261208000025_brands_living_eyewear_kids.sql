-- =====================================================================
-- 25. 브랜드 추가 2차 (2026-12-08, 대표님 요청: 가구·가전·아이웨어·키즈 42줄 중 기존 1 제외 → 새로 41개)
--   · 뱅앤올룹슨(BANG & OLUFSEN)은 이미 있어서 건너뜀
--   · 인기브랜드(홈 화면 9칸)는 바꾸지 않음 — 일반 브랜드로 추가
--   · 영문명은 기존처럼 대문자, A-Z 색인 글자는 자동으로 정해짐
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 중복 생기지 않음)
-- =====================================================================

insert into public.brands (name_en, name_ko, origin_country) values
  -- 가구
  ('B&B ITALIA',              '비앤비 이탈리아',         '이탈리아'),
  ('CASSINA',                 '까시나',                  '이탈리아'),
  ('FRITZ HANSEN',            '프리츠 한센',             '덴마크'),
  ('KNOLL',                   '놀',                      '미국'),
  ('POLTRONA FRAU',           '폴트로나 프라우',         '이탈리아'),
  ('VITRA',                   '비트라',                  '스위스'),
  -- 가전
  ('MIELE',                   '밀레',                    '독일'),
  ('SMEG',                    '스메그',                  '이탈리아'),
  ('DE''LONGHI',              '드롱기',                  '이탈리아'),
  ('DYSON',                   '다이슨',                  '영국'),
  -- 아이웨어
  ('ANNE ET VALENTIN',        '안네 발렌틴',             '프랑스'),
  ('CHROME HEARTS',           '크롬하츠',                '미국'),
  ('DITA',                    '디타',                    '미국'),
  ('GENTLE MONSTER',          '젠틀몬스터',              '한국'),
  ('JACQUES MARIE MAGE',      '자크 마리 마지',          '미국'),
  ('LINDBERG',                '린드버그',                '덴마크'),
  ('OLIVER PEOPLES',          '올리버 피플스',           '미국'),
  ('TOM FORD EYEWEAR',        '톰 포드 아이웨어',        '미국'),
  ('IC! BERLIN',              '아이씨 베를린',           '독일'),
  ('KAMEMANNEN',              '카메만넨',                '일본'),
  ('LUNOR',                   '루노르',                  '독일'),
  ('MYKITA',                  '마이키타',                '독일'),
  -- 키즈
  ('ARMANI JUNIOR',           '아르마니 주니어',         '이탈리아'),
  ('BABY DIOR',               '베이비 디올',             '프랑스'),
  ('BONPOINT',                '봉쁘앙',                  '프랑스'),
  ('BURBERRY CHILDREN',       '버버리 칠드런',           '영국'),
  ('DOLCE & GABBANA KIDS',    '돌체앤가바나 키즈',       '이탈리아'),
  ('GUCCI KIDS',              '구찌 키즈',               '이탈리아'),
  ('JACADI',                  '자카디',                  '프랑스'),
  ('MONCLER ENFANT',          '몽클레르 앙팡',           '이탈리아'),
  ('RALPH LAUREN CHILDREN',   '랄프 로렌 칠드런',        '미국'),
  ('STELLA MCCARTNEY KIDS',   '스텔라 매카트니 키즈',    '영국'),
  ('BRUNELLO CUCINELLI KIDS', '브루넬로 쿠치넬리 키즈',  '이탈리아'),
  ('CHLOÉ KIDS',              '끌로에 키즈',             '프랑스'),
  ('FENDI KIDS',              '펜디 키즈',               '이탈리아'),
  ('GIVENCHY KIDS',           '지방시 키즈',             '프랑스'),
  ('IL GUFO',                 '일 구포',                 '이탈리아'),
  ('MOSCHINO KIDS',           '모스키노 키즈',           '이탈리아'),
  ('MSGM KIDS',               '엠에스지엠 키즈',         '이탈리아'),
  ('N°21 KIDS',               '누메로 벤투노 키즈',      '이탈리아'),
  ('PETIT BATEAU',            '쁘띠 바또',               '프랑스')
on conflict (name_en) do nothing;

-- 확인: 아래 결과의 "브랜드 수" 가 91 이면 정상 (기존 50 + 새로 41)
select count(*) as "브랜드 수" from public.brands;
