# Supabase · GitHub · Vercel 연결 가이드

## 왜 Supabase인가
데이터가 바뀔 때마다 코드를 고치지 않고 **DB의 값만 바꾸면 화면이 따라오게** 하려고 쓴다. 지금은 가상 데이터를 시드 스크립트로 만들지만, 실무에서는 같은 테이블(캠퍼스 × 월 × 계정)에 ERP 월마감 손익과 학사시스템 재원생을 적재하면 화면과 규칙을 그대로 쓸 수 있다.

## 1. Supabase 프로젝트 (직접, 약 10분)
1. https://supabase.com 에서 프로젝트 생성 (Region: Northeast Asia (Seoul) 권장). 비밀번호는 안전한 곳에 보관
2. **SQL Editor**에서 `supabase/schema.sql` 전체를 붙여넣고 실행 (오류 없어야 함)
3. **Authentication > Sign In / Providers > Email**
   - **"Allow new users to sign up" 끄기** (필수. 켜져 있으면 누구나 가입해서 데이터를 읽을 수 있다)
4. **Authentication > Users > Add user**: 데모 계정 생성 (이메일 확인 완료로 생성, 예: demo@yourdomain.com)
5. **Project Settings > API**에서 값 3개 복사
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**절대 공개 금지**)

## 2. 로컬 연결
```bash
cp .env.example .env.local      # 위 값 3개 + (선택) ANTHROPIC_API_KEY, ANTHROPIC_MODEL 입력
npm run seed -- --dry           # 검증만 (DB 접근 없음)
npm run seed                    # 검증 통과 시 Supabase에 적재 (fact 테이블은 전체 교체)
npm run dev                     # http://localhost:3000 → /login → 데모 계정으로 로그인
```
- 환경변수가 없으면 자동으로 **로컬 모드**(메모리 데이터, 로그인 없음)로 동작한다
- 헤더 오른쪽에 "Supabase 연결"이 보이면 DB 모드다

## 2-1. 공개 열람 모드 (로그인 없이 보기)
환경변수 `PUBLIC_VIEW=true`를 넣으면 로그인 없이 누구나 열람한다 (Vercel에도 같은 이름으로 등록).
- 서버가 `service_role`로 **읽기만** 해서 화면을 렌더링한다. 브라우저에는 키도, DB 접근 권한도 전달되지 않는다 (anon은 여전히 권한 회수 상태)
- 이 모드에서는 AI 호출을 하지 않고 템플릿 보고서만 생성한다 (익명 사용자에 의한 비용 발생 방지). 보고서는 서버 메모리에 보관되고 시간당 5회 제한은 서버 인스턴스 단위로 적용된다
- 로그인을 다시 요구하려면 `PUBLIC_VIEW`를 지우거나 `false`로 둔다
- 데이터가 모두 가상이므로 공개해도 되는 전제다. 실데이터로 바꿀 때는 반드시 끈다

## 3. 데이터를 바꾸는 방법
| 하고 싶은 일 | 방법 |
|---|---|
| 가상 데이터 가정 변경 (비용 비율, 시나리오 등) | `lib/seed/generate.ts` 수정 → `npm test` → `npm run seed` |
| 몇 개 값만 수동 수정 | Supabase **Table Editor**에서 `fact_pl`, `fact_enrollment` 등 직접 수정 (화면은 새로고침하면 반영) |
| 기준값 출처·URL·확인일 입력 | `data/ref_anchor.csv` 수정 → `npm run seed` (또는 Table Editor의 `ref_anchor`) |
| 실데이터로 교체 (추후) | ERP 월마감 손익과 학사 재원생을 같은 컬럼 형태로 `fact_*`에 적재 |

주의: `npm run seed`는 `fact_*` 테이블을 **전부 지우고 다시 넣는다**. 손으로 수정한 값이 있으면 사라진다. 직접 수정을 유지하려면 seed를 다시 돌리지 않는다.

## 4. GitHub
```bash
git add -A && git commit -m "feat: dashboard"
git remote add origin https://github.com/<계정>/<레포>.git
git push -u origin main
```
- 푸시 전 확인: `.env.local`이 `.gitignore`에 있는지 (`git status`에 나오면 안 됨)
- 키가 한 번이라도 커밋됐다면 Supabase와 Anthropic에서 **키를 재발급**한다 (히스토리에서 지워도 노출된 것으로 본다)
- 레포는 비공개로 시작하고, 제출 시점에 공개 여부를 결정한다

## 5. Vercel 배포
1. https://vercel.com 에서 **Add New > Project**로 GitHub 레포 연결 (Framework: Next.js 자동 인식)
2. **Settings > Environment Variables**에 5개 등록 (Production, Preview 모두)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
   - `SUPABASE_SERVICE_ROLE_KEY`와 `ANTHROPIC_API_KEY`는 `NEXT_PUBLIC_` 접두사를 붙이지 않는다
3. Deploy. 이후 `main`에 푸시할 때마다 자동 배포된다
4. 배포 후 `docs/DEPLOY_CHECKLIST.md`를 처음부터 끝까지 점검 (특히 RLS 익명 테스트, 번들에 키 문자열이 없는지)

## 6. 알아둘 제약
- Supabase 무료 플랜은 일정 기간 미사용 시 프로젝트가 일시정지된다. 면접·제출 전에 접속해 활성 상태인지 확인
- `/api/report`는 로그인 확인 → 호출 제한(사용자당 시간당 5회, `report_calls`) → 같은 월 10분 캐시 → 생성 → 숫자 검증 → `ai_reports` 저장 순서로 동작한다
- 이 코드는 실제 Supabase 프로젝트로 시험하지 못했다 (키 없음). DB 왕복은 모의 클라이언트 테스트(`tests/db-roundtrip.test.ts`)로만 검증했으므로 첫 연결 시 오류가 나면 `npm run seed` 출력과 Supabase 로그를 먼저 확인한다
