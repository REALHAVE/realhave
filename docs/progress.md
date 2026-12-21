# 리얼해브 진행 현황

> 마지막 업데이트: 2026-12-05 (13단계 완료). 기준 설계 문서는 `docs/step1-design.md`입니다.

## 완료

| 단계 | 내용 | 비고 |
|---|---|---|
| 0 | Node.js · Git 설치, GitHub · Vercel · Supabase 계정 | |
| 1 | Supabase 테이블 · RLS · 기초데이터 | `supabase/setup-all.sql` 실행, `check-setup.sql` 결과 전부 OK |
| 2 | Next.js 화면 뼈대 (색상 · 폰트 · 하단 탭) | 프로젝트 폴더: `C:\dev\realhave` (OneDrive에서 이전) |
| 3 | GitHub(비공개) 업로드 + Vercel 배포 | https://realhave.vercel.app · main 브랜치에 올리면 자동 배포 |
| 4 | 이메일 회원가입 · 로그인 · 비밀번호 찾기 | 배포 사이트에서 가입·메일 코드 확인 완료 (2026-11-22) |
| 5 | 홈 · 카테고리 · A-Z · 검색 · 상품목록 · 상품상세 | 예시 상품 12개 (supabase/sample-data.sql, 삭제 방법은 파일 맨 아래). DB: migration 10 (product_cards 뷰) |
| 6 | 상품등록 (사진·인증사진 업로드 → 심사대기) | migration 11. 인증서류 자동 가림(OCR)은 나중에 (결정 14) |
| 7 | 관리자 로그인 + 정품인증 심사 | https://realhave.vercel.app/admin · migration 12 · 관리자 등록은 admins 표 |
| 8 | 찜, 실시간 채팅(사진 전송), 채팅 목록 안 읽음 숫자 | migration 14 · 끊긴 사이 메시지는 재조회로 보완 |
| 9 ① | 판매내역(탭·끌어올리기·⋮ 메뉴), 게시글 수정·재심사, 삭제, 재등록, 거래완료(구매자 미선택), 조회수 | migration 13 |
| 9 ② | 구매자 선택(채팅한 사람 중) → 거래완료, 구매내역, 구매자용 상세 표시 | DB 변경 없음 |
| 10 | 관리자: 대시보드·카테고리/브랜드·회원(자격중지/허용)·거래관리·신고/CS·공지·권한 | migration 15 · 회원 삭제는 11단계 탈퇴와 함께 |
| 11 | 신고하기·1:1 문의·공지사항(회원), 회원탈퇴, 관리자 회원삭제 | migration 16 · 결정 15: 미처리 신고 대화는 탈퇴해도 증거 보관 |
| 11+ | 신고자 전용 안내(접수됨(사유)/처리 결과), 관리자↔회원 1:1 채팅, 신고 처리 중 탈퇴·상품삭제 불가 | migration 17·18·19 |
| 11++ | 신고 처리 중 상품 수정 금지, 탈퇴 시 거래완료 상품 삭제 + 법정 보관함(계약 5년·분쟁 3년·광고 6개월) | migration 20 · 관리자 "법정 보관 기록" 메뉴에서 매월 파기 |
| 12 | 소셜 로그인: 공통(버튼·/auth/callback·/signup/complete) ✅, Google ✅(테스트 사용자만), 카카오 ✅, 네이버 ✅ (2026-12-05 대표님 로그인 테스트 통과, 검수 전이라 테스트 ID만), Apple 안 함(2026-12-05 결정, 버튼 제거) | migration 21 · 버튼 켜기: src/lib/auth/social.ts |
| 13-1 | 홈 화면 아이콘(PWA): manifest, 세리프 R 아이콘, 아이폰 앱처럼 열기 | |
| 13-2 | 이용약관·개인정보처리방침(**초안**)·사업자 정보·통신판매중개자 고지, 가입 동의(만 14세) | 사업자 정보는 src/lib/company.ts 한 곳 |
| 13-4 | 보안 점검(Security Advisor 확인·비밀번호 8자 포함 완료): 외부 사이트 보내기 취약점 수정, 보안 헤더, 방문자 쓰기 권한 제거, 비로그인 공격 테스트 통과 | migration 22 |

## 결정 변경 (2026-11-18)
- PASS 본인인증은 하지 않습니다. 대신 **이메일 6자리 코드 인증**을 합니다.
- 휴대폰번호는 **필수 입력**이지만, 진짜 번호인지는 확인하지 않습니다.
- CI(중복가입 방지값)는 저장하지 않습니다. → DB 수정 파일: `supabase/migrations/20261118000009_email_auth.sql` (Supabase에 실행 완료)

## 추가 결정·규칙 (2026-11-25~26)
- 결정 15: 처리 중(미처리) 신고와 관련된 대화는 회원삭제 시 신고 기록에 증거 사본으로 보관
- 회원탈퇴 조건: 판매중 상품 0개(심사대기·반려 포함) + 나와 관련된 미처리 신고 0건(내가 한/나에 대한/내 대화에 대한 신고). 거래완료 상품은 막지 않음(탈퇴 시 함께 삭제)
- 탈퇴 경고: 신고 처리 중이면 신고 안내만, 신고 없고 판매중 상품만 있으면 상품 삭제 안내만
- 신고 처리 중인 상품은 판매자가 삭제 불가(DB 트리거) + 판매내역에서 경고. 관리자 처리완료·기각 후 삭제 가능
- 신고자는 자기 신고의 상태·사유·결과 안내만 볼 수 있음(관리자 메모·증거는 열 단위로 차단)
- 관리자 회원삭제는 신고 여부와 상관없이 가능(증거 보관)
- 결정 16: 신고 처리 중 상품은 삭제·수정 모두 불가
- 결정 17: 탈퇴 시 거래완료 상품도 삭제, 전자상거래법 제6조 기간만큼 관리자 전용 보관함에 사본 보관 → **13단계 개인정보처리방침에 반드시 명시**, 관리자는 매월 "보존기간 지난 기록 파기"
  - 2026-12-01 대표님 결정: 개인 간 거래(리얼해브 매출 아님)에도 **현재 기간(계약 5년·분쟁 3년·광고 6개월) 그대로 유지**
  - 단, 중개 플랫폼에 계약 5년 보관 의무가 실제로 있는지는 불확실(없으면 과도 보관이 개인정보보호법상 문제될 수 있음) → **13단계 법률 검토 때 확인**하고 필요하면 기간 조정 (DB 함수 private.archive_user_records 의 기간만 바꾸면 됨)

## 해결 기록 (2026-11-22)
- Vercel 환경변수: 팀 공유변수가 아니라 **프로젝트 Settings → Environment Variables**에 넣어야 합니다. Value 칸에는 `=` 뒤의 값만 넣습니다.
- 점검 주소: https://realhave.vercel.app/api/health (두 항목이 "ok"이면 정상. 키 값은 보여주지 않음)
- 인증 메일: Supabase 기본 메일은 템플릿 수정이 불가합니다. → **리얼해브 Gmail을 SMTP로 연결**했습니다 (smtp.gmail.com:465, 16자리 앱 비밀번호 사용).
- 메일 발송 오류는 Supabase → Logs → Auth에서 원인을 볼 수 있습니다. (534 = 앱 비밀번호가 필요함, 535 = 아이디·비밀번호가 틀림)

## 남은 일
1. (완료) 네이버 로그인 — 2026-12-05 대표님 테스트 이상 없음. 정식 공개 전 네이버 검수 필요
2. Apple 로그인: 웹은 하지 않기로 결정(2026-12-05, 버튼 제거) → 단 iPhone 앱을 올리므로 14-3에서 추가 필요. 네이버도 정식 공개 전 네이버 **검수** 필요(13단계 이후)
3. 미완 테스트: 신고 중 상품 수정 경고, 테스트 계정 탈퇴 후 법정 보관 기록 생성
4. ✅ **13-3 도메인 연결·로그인 주소 설정 모두 완료** — 2026-12-05 연결 완료: https://www.realhave.co.kr (realhave.co.kr → www 308 이동, https 자동, 도메인클럽 구입·네임서버 ns1/ns2.ibrain.kr, A @ 216.198.79.1 · CNAME www 6097f573f3c18c92.vercel-dns-017.com). Vercel 프로젝트(realhave) → 왼쪽 메뉴 Domains 에 등록 (All Projects 팀 화면 아님). realhave.vercel.app 도 계속 접속됨
   - 로그인 설정 주소 추가 (2026-12-05): ✅ ① Supabase (Site URL = https://www.realhave.co.kr, Redirect URLs = localhost:3000/** · realhave.vercel.app/** · www.realhave.co.kr/**) ✅ ② 네이버 (서비스 URL www, Callback 2개 vercel.app·www) — 아이폰 첫 시도 state mismatch 1회 후 재시도 성공, 원인 표시 세분화(01be826) ✅ ③ 카카오 (Web 사이트 도메인 www 추가, 아이폰은 카카오톡 앱 승인 → Safari 복귀 방식)
   - ✅ ④ Google (2026-12-05): JS 원본·브랜딩(홈페이지·/privacy·/terms, 승인 도메인 realhave.co.kr, 로고 없음)·**앱 게시 완료**. Google 화면에 supabase.co 주소가 보여 **리얼해브 서버 직접 연결로 전환**(/auth/google/start·callback, PKCE, email_verified 확인, 같은 이메일이면 기존 계정) → 'realhave.co.kr(으)로 이동' 표시. 네이버와 공용 처리 src/lib/auth/server-login.ts. Vercel 키 GOOGLE_CLIENT_ID·GOOGLE_CLIENT_SECRET(.env.local 은 비어 있음 — 대표님이 채울 예정). Google 클라이언트 리디렉션 URI: www·vercel.app /auth/google/callback (+기존 supabase 콜백은 남겨 둠). 대표님 Google·네이버 로그인 테스트 이상 없음 → **13-3 완료**
   - 나중에(선택): Google 브랜드 인증 → 'Real HAVE/리얼해브(으)로 이동' 표시 (Search Console 도메인 소유 확인 필요)
   - 연결 후 바꿀 설정: Supabase Site URL·Redirect URLs, Google 클라이언트 원본 + **브랜딩(홈페이지·/privacy·/terms·승인 도메인) → 앱 게시**, 카카오 Web 사이트 도메인, 네이버 서비스 URL·Callback
5. ✅ **13-4 대표님 확인 완료** (2026-12-05): Security Advisor Errors 0 · Warnings 35 전부 검토 — DB 기능 34개는 의도된 설계(관리자 기능은 관리자 확인, 회원 기능은 본인 것만, 방문자용은 조회수·닉네임 중복확인 2개), 유출 비밀번호 차단 1건은 Pro 요금제 전용 → 유료 전환 시 켜기. Health Advisor 0건. Email 최소 비밀번호 8자 설정(화면도 8자+영문·숫자 검사)
6. **오픈 전 필수 체크리스트**
   - 사업자등록번호·통신판매업 신고번호 **실제 번호로 교체** (지금 임시 0값), 고객센터 이메일·운영시간 입력 → src/lib/company.ts
   - 이용약관 **제7조(정품인증 책임 범위)** 대표님 확정 (가품 시 보상 여부)
   - 이용약관·개인정보처리방침 **변호사 검토** — 함께 확인: 중개자의 개인 간 거래 기록 보관 의무·기간(결정 17), 개인 판매자 정보 확인·제공 의무(전자상거래법 제20조), 약관 제3조(변경 시 불리하면 30일 전·개별 통지·거부 없으면 동의 간주), 제10조 제2항(회원 차단), 제11조(게시물의 관리·임시조치·채팅 열람 범위), 제13조(서비스의 중단·종료: 일부 7일·전부 30일 전 공지), 제14조(손해배상 및 면책)
   - 예시 상품 12개 삭제 (supabase/sample-data.sql 맨 아래 한 줄)
   - 메일 발송량(Gmail 하루 약 500통) 점검 — 필요 시 전문 발송 서비스로 교체
   - Supabase 유료(Pro) 전환 시: Auth → 유출된 비밀번호 차단(Leaked password protection) 켜기
   - 네이버 검수 요청(네이버 로그인 켠 뒤)
7. 나중에: 인증서류 자동 가림(OCR)

## 내 PC에서 실행하는 법
- 폴더 `C:\dev\realhave`에서 `npm run dev`를 실행한 뒤 브라우저로 http://localhost:3000 에 접속합니다.
- 비밀키 파일 `.env.local`은 이 폴더에만 있고, GitHub에는 올라가지 않습니다.

## 참고
- 바탕화면의 예전 `OneDrive\Desktop\REALHAVE` 폴더는 더 이상 쓰지 않습니다. 확인 후 지우셔도 됩니다.
- 지금은 Gmail(하루 약 500통)로 발송합니다. 회원이 많아지거나 도메인을 사면 전문 발송 서비스(Resend 등)로 바꾸는 것을 검토합니다.

## 14단계: 앱스토어 앱 (2026-12-05 시작)
대표님 결정: **Android·iPhone 동시**, 스토어 개발자 계정은 **개인**, Mac 없음 → iPhone 앱은 **클라우드 빌드**(Codemagic 등)

| 순서 | 내용 | 상태 |
|---|---|---|
| 14-1 | 앱 프로젝트 뼈대 (`mobile/` 폴더, Capacitor 8, 앱 ID `kr.co.realhave.app`, 화면 = www.realhave.co.kr, 오프라인 안내 화면) | ✅ |
| 14-2 | 앱 안 로그인: 소셜 로그인은 휴대폰 브라우저에서 → 앱으로 복귀(kr.co.realhave.app://auth?code=…, 3분·1회·앱 비밀값 묶음, /auth/app-login). 카카오·네이버·Google 모두 서버 직접 연결(카카오 2026-12-06 전환, KAKAO_REST_API_KEY·KAKAO_CLIENT_SECRET). 에뮬레이터: BIOS 가상화 + AEHD 드라이버(C:dev	oolsehd) 설치 → 앱 실행·Google 앱 로그인 대표님 확인 | ✅ 2026-12-06 대표님 확인: 웹 카카오, 앱 카카오·네이버·Google 모두 이상 없음 |
| 14-3 | **Apple 로그인** (iPhone 앱이면 애플 규정 4.8로 필수, Apple 개발자 등록 후) | |
| 14-4 | 채팅 **푸시 알림** (Firebase 프로젝트 realhave-5c307, migration 23 push_tokens·push_sent·메시지 트리거→/api/push/message→FCM v1, Vercel FIREBASE_SERVICE_ACCOUNT=base64 JSON, 로그아웃 시 해제). iPhone 알림은 Apple 개발자 등록 후 APNs 키 연결 필요. 남은 앱 기능: 뒤로가기 버튼, 사진 권한 안내 | ✅ Android 2026-12-06 대표님 확인(알림 수신·누르면 채팅방) |
| 14-5 | 앱 아이콘·시작 화면(와인색 R 로고, 원본 /pwa-icon/app-icon·app-fg·app-splash → mobile/assets → `npm run assets`), 화면이 뜨면 시작 화면 닫기(@capacitor/splash-screen, 최대 5초), 뒤로가기=이전 화면 확인, 사진 고르기(Android 권한 불필요·iPhone 카메라/사진 안내 문구). 남은 것: 스토어 스크린샷·설명(Play Console 등록 후 14-6과 함께) | ✅ 2026-12-06 에뮬레이터 확인 |
| 14-6 | Android: 서명 키(C:/dev/realhave-keys, 업로드 키 alias upload, Play 앱 서명 동의) → AAB → 앱 설정·스토어 등록정보 → 비공개 테스트(**개인 계정: 테스터 12명 × 14일**) → 정식 출시 | 🔄 진행 중 |
| 14-7 | iPhone: 클라우드 빌드 → TestFlight → 심사 제출 | |

대표님 준비물 (등록 승인에 며칠 걸리므로 먼저 시작):
- **Android Studio 설치** (이 PC에서 Android 앱 만들기·테스트)
- **Google Play Console 개인 개발자 등록** ($25 한 번, 신분 확인)
- **Apple Developer Program 개인 등록** (연 $99, Apple 기기에서 신분 확인)
- Android 비공개 테스트용 **테스터 12명의 Gmail 주소** 모으기

### 저장 시점 (2026-12-05 저녁)
- 14-1 ✅ 앱 뼈대 + Android 앱 파일(APK) 빌드 성공. 빌드용 Java 21: `C:\dev\tools\jdk-21.0.13.1+2` (사용자 폴더 `.gradle/gradle.properties` 에 지정)
- 이 PC는 에뮬레이터 불가 (RAM 약 7GB, BIOS 가상화 꺼짐) → **BIOS 가상화 켜기** 또는 **Android 휴대폰** 필요
- 14-2 ✅ 코드 배포 (웹 로그인 영향 없음 확인). **다음: 대표님 카카오 키 입력** — Supabase Kakao 설정의 REST API Key·Client Secret Code → `.env.local`·Vercel 에 `KAKAO_REST_API_KEY`·`KAKAO_CLIENT_SECRET`, 카카오 Redirect URI 에 `https://www.realhave.co.kr/auth/kakao/callback`·`https://realhave.vercel.app/auth/kakao/callback` 추가 → "카카오 키 입력 완료" → (Claude) 확인·재배포·웹 카카오 direct 전환·테스트
- 대표님 진행 중: Google Play Console·Apple Developer 개인 등록, 테스터 12명 Gmail 모으기

### 저장 시점 (2026-12-06)
- 에뮬레이터 사용 가능: BIOS 가상화 켬 + 구글 공식 에뮬레이터 드라이버(AEHD, `C:\dev\tools\aehd`) 설치. 가상 폰 `Medium_Phone_API_37.0`
- 14-2 ✅ 앱 실행·로그인 화면·브라우저 열림·앱 복귀 확인, **대표님 에뮬레이터 Google 앱 로그인 이상 없음**
- 카카오 키 입력 완료 → 카카오도 서버 직접 연결로 전환(웹·앱 공통). ✅ 웹 카카오, 앱 카카오·네이버 로그인 대표님 확인 완료 → **14-2 완료**
- 대표님 PC `.env.local` 의 GOOGLE_*·KAKAO_* 칸은 아직 비어 있음(실제 사이트 영향 없음)
- 다음: 14-4 푸시 알림(Android 먼저, Firebase) / 14-3 Apple 로그인(Apple 개발자 등록 후)

### 저장 시점 (2026-12-06 저녁)
- 14-4 ✅ 채팅 푸시 알림 (Android): Firebase 프로젝트 `realhave-5c307`, migration 23 적용, Vercel `FIREBASE_SERVICE_ACCOUNT`(Secret) 입력. 대표님 에뮬레이터에서 알림 수신·누르면 채팅방 이동 확인. iPhone 알림은 Apple 개발자 등록 후 APNs 키를 Firebase 에 올려야 함
- Vercel 카카오 두 키 Secret 전환 완료, 서버 키 8개 모두 ok
- 14-5 ✅ 앱 아이콘·시작 화면(와인색 R), 뒤로가기, 사진 권한 문구. 스토어 스크린샷·설명은 14-6 때
- 정리 권장: 다운로드 폴더의 `realhave-5c307-firebase-adminsdk-….json` 삭제(Vercel·.env.local 에 이미 들어감)
- **다음: 대표님 Google Play Console 개인 가입**($25, 신분증 확인, Android 기기 확인) → "Play Console 열림" → 14-6 (출시용 서명 키·AAB, 스토어 설명·스크린샷, 비공개 테스트 트랙)
- 대표님 준비: 테스터 12명 Gmail(Android 사용자, 14일간 설치 유지), Apple Developer 개인 가입($99)

### 저장 시점 (2026-12-08)
- Play Console: **개인 계정으로 확정**(조직 계정의 D-U-N-S 불필요). 가입 진행 중 — 남은 것: **가족 Android 휴대폰 빌려 기기 확인**(계정 추가 → Play Console 앱 로그인 → 확인 후 앱·계정 삭제)
- 에뮬레이터는 기기 확인에 쓰지 않기로 함(Play 스토어 로그인 안 함)
- 다음: "Play Console 열림" → 14-6

### 저장 시점 (2026-12-08 오후)
- 브랜드 추가: migration 24(패션 40개) · 25(가구·가전·아이웨어·키즈 41개) 대표님 실행 완료 → **총 91개**, 사이트 A-Z 확인. 인기브랜드 9칸은 그대로
  - 확인 필요: MONCLER '몽클레어' ↔ MONCLER ENFANT '몽클레르 앙팡' 표기 통일 여부
  - 제안 보류: 리빙(가구·가전)·아이웨어·키즈 카테고리 추가 여부
- 로그인 화면 "아이디 저장"(이 기기 localStorage 에 이메일만, 비밀번호는 저장 안 함) + 비밀번호 관리자 자동 저장·입력(autocomplete username/current-password). 배포 948c358. 대표님 직접 확인 전
  - iPhone 앱 암호 자동 입력은 14-7 때 associated domains(webcredentials) 필요
- 다음: 대표님 Play Console 개인 가입 → 가족 Android 폰으로 기기 확인 → "Play Console 열림" → 14-6

### 저장 시점 (2026-12-12)
- **Play Console 개인 계정 열림** (계정 이름 realhave). **앱 만들기 완료**: 리얼해브, 패키지 `kr.co.realhave.app`, 한국어, 앱·무료, Play 앱 서명 동의(Google 생성 키)
- 출시용 업로드 키 생성: **`C:\dev\realhave-keys`** (프로젝트 밖, GitHub 안 올라감 — `realhave-upload.jks` + `keystore.properties`(비밀번호)). **대표님 USB·개인 클라우드 백업 필요**
- 출시용 앱 파일: `C:\dev\realhave-keys\upload\리얼해브-1.0(1).aab` (versionCode 1, 서명 확인). 다시 만들기: `cd mobile/android && ./gradlew.bat bundleRelease` (JAVA_HOME=JDK21)
- 개인정보처리방침에 앱 알림(푸시 토큰·Firebase) 추가 배포(64db20b)
- **대표님 진행 중: 앱 설정 1차** — 개인정보처리방침 URL `/privacy`, 광고 없음, 광고 ID 아니요, 타겟층 18세 이상, 정부 앱·금융·건강 아니요, **앱 액세스(심사용 이메일 계정 새로 만들어 입력)** → "앱 설정 1차 완료"
- 다음: 콘텐츠 등급 설문·데이터 보안 답 정리 → 스토어 등록정보(설명·아이콘 512·그래픽 1024×500·스크린샷) → 비공개 테스트 트랙(테스터 12명, AAB 업로드)

### 저장 시점 (2026-12-13)
- Play Console 앱 설정: 대표님 **콘텐츠 등급·데이터 보안 완료**(데이터 보안: 이름·이메일·사용자ID·전화번호=필수, 구매내역·인앱메시지·사진·앱상호작용·기타UGC·기기ID=선택, 공유 없음, 삭제 URL /withdraw). 앱 액세스(심사용 이메일 계정) 안내함
- 스토어 자료 생성: **`C:\dev\realhave-keys\store`** — icon-512, feature-1024x500, 스크린샷 4장(1080×2160: 홈·카테고리·A-Z·로그인), `스토어-설명.txt`(이름·간단·자세한 설명)
  - 정식 출시 전: 실제 상품 올린 뒤 스크린샷 다시 찍기 (지금 홈에 "채팅수신테스트" 보임)
- 대표님 진행 중: 스토어 등록정보 입력 + 스토어 설정(카테고리 쇼핑, 공개 연락 이메일) → "스토어 등록정보 완료"
- 다음: 비공개 테스트 트랙 만들기 → AAB 업로드 → 테스터 12명 → 검토 제출(14일 시작)
- 할 일 후보: 고객센터 이메일 생기면 `src/lib/company.ts` email 입력 / iPhone 심사 대비 **채팅 상대 차단 기능**(Apple 1.2)

### 2026-12-13 (이어서)
- **비공개 테스트(Alpha) 검토 제출 완료** — 버전 1 (1.0), 국가 대한민국, 테스터 이메일 목록 "리얼해브 테스터". 상태: 검토 중 (관리형 게시 꺼짐 → 승인되면 자동 게시)
- 스토어 등록정보·스토어 설정·AI 애셋 선언(라벨 지정 안함)·광고 ID(아니요) 완료
- 업로드한 파일: `C:\dev\realhave-keys\upload\realhave-1.0-1.aab` (= 리얼해브-1.0(1).aab, 같은 파일)
- 다음: 승인 메일 → 테스터 탭 "웹에서 참여" 링크로 테스터 참여 안내 → 12명 이상 14일 연속 참여 → 프로덕션 액세스 신청
- 다음 앱 업데이트 때는 `mobile/android/app/build.gradle` 의 versionCode 를 2 이상으로 올려야 업로드 가능
- 현재 테스터 목록 **1명**. 검토 대기 중 대표님이 Android 사용자 Gmail 추가 예정(목표 15명). 14일은 12명 이상이 "테스터 되기"+설치한 날부터 시작
- Firebase 서비스 계정 키 원본 파일: 다운로드 폴더에서 삭제 확인(2026-12-13). 값은 Vercel·.env.local 에만 있음

### 저장 시점 (2026-12-20)
- Play 비공개 테스트 **검토 통과·게시됨**(대시보드 "비공개 테스트 버전 게시" ✓). 참여 테스터 0명 → 대표님 테스터 모집·참여 링크 발송 예정(안내문 제공함). 12명 참여일부터 14일 후 프로덕션 신청
- 이용약관 개정(시행 전이라 공지 불필요), 현재 제1~15조+부칙:
  - 제3조 약관의 효력과 변경(보강), 제11조 게시물의 관리(신규), 제12조 회원탈퇴, 제13조 서비스의 중단·종료(신규), 제14조 손해배상 및 면책(통합), 제15조 준거법 및 관할
  - 생성형 AI 조항은 기능이 없어 넣지 않음(기능 생기면 약관·개인정보처리방침·동의 함께). 채팅 열람은 "신고된 대화만" 유지

### 저장 시점 (2026-12-21)
- **회원 차단 기능 완료·배포** (a7ed08d, e049ff8, 7300f86) — 대표님 두 계정으로 시험 "이상없음" 확인
  - SQL: migration 26 `user_blocks`(차단 표·block_user/unblock_user/my_blocks/room_block_state), migration 27 `member_product_cards`(회원 화면용 상품 목록, 관리자 계정도 차단 적용)·start_chat 차단 안내 — 둘 다 실행 완료
  - 동작: 차단하면 **서로의** 상품이 안 보임(홈·검색·상세·찜), 새 채팅·메시지 전송 막힘(지난 대화는 보임), 상대에게 알리지 않음("대화할 수 없는 상대예요")
  - 화면: 채팅방 위 [차단][신고] 버튼(확인 상자 후 차단, 차단 후 [차단 해제]), 마이페이지 → **차단 관리**(/blocks)에서 해제
  - 관리자 페이지(상품 관리)는 차단과 상관없이 전체 상품 보임(심사용)
  - iPhone 심사(Apple 1.2 사용자 차단) 대비 항목 충족
- 약관 제10조 "신고·차단과 분쟁 처리"로 차단 조항(제2항) 추가, 개인정보처리방침 수집 항목(차단 목록)·이용 목적(차단 기능) 추가 — 조항 번호 변경 없음. 변호사 검토 목록에 포함
- **프로필 수정 완료·배포** (df28d24, migration 28 실행 완료) — 대표님 시험 "이상없음" 확인
  - 마이페이지 위쪽 사진(없으면 닉네임 첫 글자) + [프로필 수정] → `/mypage/profile`
  - 프로필 사진: avatars 저장소(공개, `{회원ID}/{파일}`, 5MB, 600px로 줄여 저장), 바꾸면 예전 사진 삭제, "기본 이미지로", 탈퇴 시 삭제
  - 닉네임: 2~20자, 대소문자 무시 중복 불가(lower 고유 인덱스), **30일에 1번**(nickname_changed_at, 가입 닉네임은 제외), 리얼해브·관리자·운영자·운영팀·고객센터·admin 포함 불가, 이용 제한 계정 변경 불가
  - 회원이 profiles 를 직접 고치지 못하게 막고 change_nickname / set_avatar 함수로만 변경
  - 개인정보처리방침 수집 항목에 "프로필 수정(선택)" 추가
  - 사진은 현재 마이페이지에만 표시 (채팅 목록은 상품 사진 그대로)
