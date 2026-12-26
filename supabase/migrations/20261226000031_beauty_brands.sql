-- =====================================================================
-- 31. 뷰티 카테고리 + 브랜드 추가 3차 (2026-12-26, 대표님 요청 65개)
--   · 이미 있는 8개는 건너뜀: CARTIER, VAN CLEEF & ARPELS, TIFFANY & CO., ROLEX,
--     KNOLL, FRITZ HANSEN, MONCLER(한글명 '몽클레어' 그대로), STONE ISLAND
--   · 새로 57개 (주얼리 8 · 시계 10 · 향수 8 · 뷰티 17 · 가구 2 · 가방 2 · 아우터 10)
--   · '뷰티' 대분류(향수/스킨케어/메이크업/기타)를 맨 끝 순서로 추가
--   · 인기브랜드(홈 화면 9칸)는 바꾸지 않음, 영문명은 기존처럼 대문자
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요. (여러 번 실행해도 중복 생기지 않음)
-- =====================================================================

-- 1) 뷰티 카테고리
insert into public.categories (parent_id, name, size_type, sort_order)
select null, '뷰티', 'none', coalesce(max(sort_order), 0) + 1
from public.categories where parent_id is null
on conflict (parent_id, name) do nothing;

insert into public.categories (parent_id, name, sort_order)
select b.id, v.name, v.ord
from public.categories b
cross join (values ('향수', 1), ('스킨케어', 2), ('메이크업', 3), ('기타', 4)) as v(name, ord)
where b.parent_id is null and b.name = '뷰티'
on conflict (parent_id, name) do nothing;

-- 2) 브랜드
insert into public.brands (name_en, name_ko, origin_country) values
  -- 주얼리
  ('BOUCHERON',               '부쉐론',                 '프랑스'),
  ('CHAUMET',                 '쇼메',                   '프랑스'),
  ('BVLGARI',                 '불가리',                 '이탈리아'),
  ('GRAFF',                   '그라프',                 '영국'),
  ('PIAGET',                  '피아제',                 '스위스'),
  ('CHOPARD',                 '쇼파드',                 '스위스'),
  ('MIKIMOTO',                '미키모토',               '일본'),
  ('BUCCELLATI',              '부첼라티',               '이탈리아'),
  -- 시계
  ('PATEK PHILIPPE',          '파텍 필립',              '스위스'),
  ('AUDEMARS PIGUET',         '오데마 피게',            '스위스'),
  ('VACHERON CONSTANTIN',     '바쉐론 콘스탄틴',        '스위스'),
  ('A. LANGE & SÖHNE',        '랑에 운트 죄네',         '독일'),
  ('JAEGER-LECOULTRE',        '예거 르쿨트르',          '스위스'),
  ('BREGUET',                 '브레게',                 '스위스'),
  ('RICHARD MILLE',           '리차드 밀',              '스위스'),
  ('HUBLOT',                  '위블로',                 '스위스'),
  ('BLANCPAIN',               '블랑팡',                 '스위스'),
  ('ROGER DUBUIS',            '로저 드뷔',              '스위스'),
  -- 향수
  ('CREED',                   '크리드',                 '영국'),
  ('DIPTYQUE',                '딥티크',                 '프랑스'),
  ('BYREDO',                  '바이레도',               '스웨덴'),
  ('LE LABO',                 '르 라보',                '미국'),
  ('JO MALONE LONDON',        '조 말론 런던',           '영국'),
  ('ACQUA DI PARMA',          '아쿠아 디 파르마',       '이탈리아'),
  ('SANTA MARIA NOVELLA',     '산타 마리아 노벨라',     '이탈리아'),
  ('PENHALIGON''S',           '펜할리곤스',             '영국'),
  -- 뷰티
  ('LANCÔME',                 '랑콤',                   '프랑스'),
  ('ESTÉE LAUDER',            '에스티 로더',            '미국'),
  ('LA MER',                  '라메르',                 '미국'),
  ('MAC',                     '맥',                     '캐나다'),
  ('BOBBI BROWN',             '바비 브라운',            '미국'),
  ('SISLEY',                  '시슬리',                 '프랑스'),
  ('GUERLAIN',                '겔랑',                   '프랑스'),
  ('YSL BEAUTY',              '입생로랑 뷰티',          '프랑스'),
  ('GIVENCHY BEAUTY',         '지방시 뷰티',            '프랑스'),
  ('CLÉ DE PEAU BEAUTÉ',      '끌레드뽀 보떼',          '일본'),
  ('SHISEIDO',                '시세이도',               '일본'),
  ('SK-II',                   'SK-II',                  '일본'),
  ('SULWHASOO',               '설화수',                 '대한민국'),
  ('LA PRAIRIE',              '라프레리',               '스위스'),
  ('VALMONT',                 '발몽',                   '스위스'),
  ('KIEHL''S',                '키엘',                   '미국'),
  ('NARS',                    '나스',                   '미국'),
  -- 가구
  ('HERMAN MILLER',           '허먼 밀러',              '미국'),
  ('USM',                     '유에스엠',               '스위스'),
  -- 가방
  ('TUMI',                    '투미',                   '미국'),
  ('VALEXTRA',                '발렉스트라',             '이탈리아'),
  -- 아우터
  ('CANADA GOOSE',            '캐나다구스',             '캐나다'),
  ('MOOSE KNUCKLES',          '무스너클',               '캐나다'),
  ('PARAJUMPERS',             '파라점퍼스',             '이탈리아'),
  ('HERNO',                   '에르노',                 '이탈리아'),
  ('DUVETICA',                '듀베티카',               '이탈리아'),
  ('NOBIS',                   '노비스',                 '캐나다'),
  ('FAY',                     '페이',                   '이탈리아'),
  ('PEUTEREY',                '푸마리',                 '이탈리아'),
  ('MACKAGE',                 '맥케이지',               '캐나다'),
  ('PYRENEX',                 '피레넥스',               '프랑스')
on conflict (name_en) do nothing;

-- 확인: "브랜드 수" 157 (기존 100 + 새로 57), "뷰티 소분류" 4 이면 정상
select
  (select count(*) from public.brands) as "브랜드 수",
  (select count(*) from public.categories c join public.categories p on p.id = c.parent_id
    where p.name = '뷰티' and p.parent_id is null) as "뷰티 소분류";
