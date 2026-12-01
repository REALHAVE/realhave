-- =====================================================================
-- 리얼해브 DB 22 : 오픈 전 보안 강화 (13-4 보안 점검)
--  로그인하지 않은 방문자(anon)는 DB 표를 "읽기"만 할 수 있게 함.
--  지금도 행 단위 규칙(RLS) 때문에 실제로는 아무것도 바뀌지 않지만(점검으로 확인),
--  쓰기 권한 자체를 없애 이중으로 막음.
--  ※ 회원가입은 로그인 시스템(auth)이, 조회수는 전용 함수가 처리하므로 영향 없음
-- 이 파일을 Supabase SQL Editor에서 1번 실행하세요.
-- =====================================================================

revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon;

-- 앞으로 새로 만드는 표에도 같은 규칙
alter default privileges in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon;
