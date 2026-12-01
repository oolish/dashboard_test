# DEPLOY CHECKLIST

## Supabase
- [ ] `supabase/schema.sql` 실행 (오류 없음)
- [ ] Auth > Providers > Email: **"Allow new users to sign up" 끄기**
- [ ] 데모 계정 1개 생성 (이메일 확인 완료 상태)
- [ ] PostgreSQL 15 이상 확인 (뷰 `security_invoker` 사용)
- [ ] `npm run seed` 실행, 검증 assert 통과 로그 확인
- [ ] 무료 플랜 일시정지 방지: 제출·평가 기간 직전에 프로젝트가 활성 상태인지 확인하고, 주 1회 이상 접속 (또는 간단한 주기적 호출 설정)

## RLS 직접 테스트 (anon 키로)
- [ ] 로그인 없이 `fact_pl`, `v_campus_kpi`, `v_brand_month`, `ref_anchor`, `ai_reports` 조회 → 빈 결과 또는 권한 오류
- [ ] 데모 계정으로 로그인한 토큰으로 조회 → 정상
- [ ] 데모 계정 토큰으로 `fact_pl` insert/update/delete → 거부
- [ ] 데모 계정 토큰으로 `report_calls` 조회 → 거부

## 키와 환경변수
- [ ] Vercel에 5개 등록: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`가 `NEXT_PUBLIC_` 접두사가 아님
- [ ] 빌드 결과(`.next/static`)에서 `service_role`과 `sk-ant` 문자열 검색 → 없음
- [ ] GitHub 레포에 `.env*`가 없고, 커밋 히스토리에도 키가 없음 (`git log -p | grep -i "sk-ant\|service_role"`)
- [ ] Anthropic 콘솔에서 월 지출 한도 설정

## 기능 확인
- [ ] 비로그인 접근 시 /login으로 이동
- [ ] 요약 화면에서 2026-10 알림 3건(중계A, 마포, 위례)이 보임
- [ ] 검증 탭의 분기 매출 차이 ±1% 이내, 가정값 목록 표시
- [ ] 보고서 생성 성공, `numbers_verified=true`, 같은 월 재생성 시 캐시 동작, 6번째 호출에서 429
- [ ] 모든 화면에 "가상 데이터" 배지 표시, 실제 로고 미사용

## 제출물
- [ ] README에 배포 URL, 데모 계정(읽기 전용) 기재
- [ ] ref_anchor.csv의 `source_url`, `verified_at` 채움
- [ ] 소개 글의 "공시" 표현을 "공시·보도 기준"으로 통일
