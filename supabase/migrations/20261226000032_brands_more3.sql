-- =====================================================================
-- 32. 브랜드 추가 4차 (2026-12-26, 추천 48개 중 대표님이 5개 제외 → 43개)
--   · 제외: MESSIKA, MCM, JACQUEMUS, AMIRI, SUPREME
--   · 시계 11 · 주얼리 2 · 가방/잡화 6 · 슈즈 5 · 패션(하이엔드) 8 · 패션(컨템포러리) 10 · 스트리트 1
--   · 인기브랜드(홈 화면 9칸)는 바꾸지 않음, 영문명은 기존처럼 대문자
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 중복 생기지 않음)
-- =====================================================================

insert into public.brands (name_en, name_ko, origin_country) values
  -- 시계
  ('OMEGA',                       '오메가',                     '스위스'),
  ('IWC',                         'IWC',                        '스위스'),
  ('PANERAI',                     '파네라이',                   '이탈리아'),
  ('TUDOR',                       '튜더',                       '스위스'),
  ('BREITLING',                   '브라이틀링',                 '스위스'),
  ('TAG HEUER',                   '태그호이어',                 '스위스'),
  ('ZENITH',                      '제니스',                     '스위스'),
  ('GRAND SEIKO',                 '그랜드세이코',               '일본'),
  ('LONGINES',                    '론진',                       '스위스'),
  ('FRANCK MULLER',               '프랭크 뮬러',                '스위스'),
  ('MONTBLANC',                   '몽블랑',                     '독일'),
  -- 주얼리
  ('DAMIANI',                     '다미아니',                   '이탈리아'),
  ('FRED',                        '프레드',                     '프랑스'),
  -- 가방·잡화
  ('MULBERRY',                    '멀버리',                     '영국'),
  ('RIMOWA',                      '리모와',                     '독일'),
  ('DELVAUX',                     '델보',                       '벨기에'),
  ('MOYNAT',                      '모이나',                     '프랑스'),
  ('BALLY',                       '발리',                       '스위스'),
  ('POLÈNE',                      '폴렌느',                     '프랑스'),
  -- 슈즈
  ('GOLDEN GOOSE',                '골든구스',                   '이탈리아'),
  ('TOD''S',                      '토즈',                       '이탈리아'),
  ('ROGER VIVIER',                '로저 비비에',                '프랑스'),
  ('MANOLO BLAHNIK',              '마놀로 블라닉',              '영국'),
  ('GIANVITO ROSSI',              '지안비토 로시',              '이탈리아'),
  -- 패션 (하이엔드)
  ('GIORGIO ARMANI',              '조르지오 아르마니',          '이탈리아'),
  ('ETRO',                        '에트로',                     '이탈리아'),
  ('MOSCHINO',                    '모스키노',                   '이탈리아'),
  ('MARNI',                       '마르니',                     '이탈리아'),
  ('ALAÏA',                       '알라이아',                   '프랑스'),
  ('THE ROW',                     '더로우',                     '미국'),
  ('BRIONI',                      '브리오니',                   '이탈리아'),
  ('KITON',                       '키톤',                       '이탈리아'),
  -- 패션 (컨템포러리)
  ('ISSEY MIYAKE',                '이세이 미야케',              '일본'),
  ('PLEATS PLEASE ISSEY MIYAKE',  '플리츠플리즈',               '일본'),
  ('BAO BAO ISSEY MIYAKE',        '바오바오',                   '일본'),
  ('ACNE STUDIOS',                '아크네 스튜디오',            '스웨덴'),
  ('MAISON KITSUNÉ',              '메종 키츠네',                '프랑스'),
  ('AMI',                         '아미',                       '프랑스'),
  ('LEMAIRE',                     '르메르',                     '프랑스'),
  ('SACAI',                       '사카이',                     '일본'),
  ('MARC JACOBS',                 '마크 제이콥스',              '미국'),
  ('PAUL SMITH',                  '폴 스미스',                  '영국'),
  -- 스트리트
  ('FEAR OF GOD',                 '피어 오브 갓',               '미국')
on conflict (name_en) do nothing;

-- 확인: "브랜드 수" 200 (기존 157 + 새로 43) 이면 정상
select count(*) as "브랜드 수" from public.brands;
