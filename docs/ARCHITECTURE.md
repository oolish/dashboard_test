# ARCHITECTURE — 구조와 개발 환경

## 전체 구조 (흐름도)

```mermaid
flowchart LR
  dev[개발자 / Cursor] -->|git push| gh[GitHub 레포]
  gh -->|자동 배포| vercel[Vercel]
  subgraph vercelBox [Vercel: Next.js 서버]
    proxy[proxy.ts 로그인 확인]
    pages[서버 컴포넌트 화면]
    api[api/report]
  end
  vercel --- vercelBox
  user[사용자 브라우저] -->|HTTPS| proxy
  proxy --> pages
  user -->|보고서 생성| api
  pages -->|anon 키 + 사용자 세션 RLS 읽기| sb[(Supabase Postgres)]
  api -->|service_role 쓰기 서버 전용| sb
  api -->|숫자 JSON만 전달| claude[Claude API]
  claude -->|문장| api
  api -->|출력 숫자 검증| api
  seed[npm run seed 검증 후 적재] -->|service_role| sb
  auth[Supabase Auth 이메일 로그인 가입 비활성화] --- sb
  env[Vercel 환경변수 키 보관] -.-> vercelBox
```

## 데이터 흐름
```mermaid
flowchart TD
  anchor[ref_anchor.csv DART 보도 기준값] --> gen[lib/seed/generate.ts 위에서 아래로 생성]
  assume[가정값 DATA_SPEC] --> gen
  gen --> val[lib/seed/validate.ts 29개 assert]
  val -->|통과| load[scripts/seed.ts]
  load --> tables[(fact_pl budget enrollment program)]
  tables --> views[집계 뷰 security_invoker]
  tables --> kpi[lib/kpi.ts 단일 계산]
  kpi --> rules[lib/anomaly.ts 규칙 기반 이상치]
  kpi --> screens[요약 캠퍼스 프로그램 검증]
  rules --> screens
  kpi --> input[lib/report/input.ts 숫자 JSON]
  input --> llm[Claude 서술만]
  llm --> verify[lib/report/verify.ts 숫자 대조]
  verify --> report[AI 보고서]
```

## 보안 모델
| 위협 | 대응 |
|---|---|
| 비로그인 접근 | `proxy.ts`가 모든 경로를 `/login`으로 보냄. `/api/report`도 `getUser()`로 재확인 (401) |
| 누구나 가입해서 읽기 | Supabase Auth 회원가입 비활성화, 데모 계정 1개 |
| 공개 열람 모드 (`PUBLIC_VIEW=true`) | 로그인 없이 화면만 공개. 서버가 읽기 전용으로 조회, AI 호출 없음. 가상 데이터일 때만 사용 |
| DB 직접 조회·변조 | 전 테이블 RLS 켬. `authenticated`는 SELECT만 허용, 쓰기 정책 없음. `anon`은 권한 회수 |
| 집계 뷰가 RLS 우회 | 모든 뷰 `security_invoker = on` |
| 키 노출 | `service_role`, `ANTHROPIC_API_KEY`는 서버 전용 (`server-only`, `NEXT_PUBLIC_` 금지), `.env*`는 커밋 금지 |
| AI 호출 남용으로 비용 발생 | 사용자당 시간당 5회(`report_calls`), 같은 월 10분 캐시, `max_tokens` 제한, Anthropic 콘솔 월 한도 |
| AI가 숫자를 지어냄 | 숫자는 서버가 계산해 전달, 출력 숫자를 입력과 대조해 불일치 시 차단 |
| 무료 DB 일시정지 | 제출·면접 전 활성 상태 확인 |

단계별 연결 방법은 `docs/SUPABASE_SETUP.md`.

---


## 폴더 구조
```
app/
  login/page.tsx              로그인
  (dashboard)/layout.tsx      상단 바, 좌측 탭, 가상 데이터 배지
  (dashboard)/page.tsx        요약
  (dashboard)/campus/page.tsx
  (dashboard)/program/page.tsx
  (dashboard)/validation/page.tsx
  (dashboard)/report/page.tsx
  api/report/route.ts         AI 보고서 생성 (POST)
lib/
  supabase/server.ts, client.ts, middleware.ts   @supabase/ssr
  kpi.ts                      KPI 계산 단일 출처 (docs/KPI_RULES.md §1)
  anomaly.ts                  이상치 규칙 (docs/KPI_RULES.md §2)
  format.ts                   금액, 비율, 증감 포맷
  report/input.ts, verify.ts  AI 입력 JSON 생성, 숫자 검증 (docs/AI_REPORT.md)
scripts/seed.ts               가상 데이터 생성 + 검증 assert (docs/DATA_SPEC.md)
tests/
  kpi.test.ts, anomaly.test.ts, verify.test.ts, seed.test.ts
proxy.ts                      비로그인 접근 시 /login으로 리다이렉트 (Next.js 16의 middleware 후속)
```

## 라우트 보호
- `middleware.ts`가 `/login`과 정적 파일을 제외한 모든 경로에서 세션을 확인한다
- 서버 컴포넌트는 `lib/supabase/server.ts`로 조회 (anon 키 + 사용자 세션, RLS 적용)
- `/api/report`는 `getUser()`로 다시 확인한다 (미들웨어에만 의존하지 않는다)
- `service_role` 키는 `scripts/seed.ts`와 `/api/report`의 쓰기 단계(`lib/supabase/admin.ts`, `server-only`)에서만 사용

## package.json 스크립트
| 스크립트 | 내용 |
|---|---|
| `dev`, `build`, `start` | Next.js |
| `seed` | `tsx scripts/seed.ts` (`.env.local` 로드, 검증 assert 실패 시 종료 코드 1) |
| `test` | `vitest run` |
| `typecheck` | `tsc --noEmit` |
| `lint` | `next lint` |

## 의존성
`next`, `react`, `typescript`(strict), `tailwindcss`, `shadcn/ui`, `recharts`, `@supabase/supabase-js`, `@supabase/ssr`, `@anthropic-ai/sdk`, `server-only`; 개발용 `tsx`, `vitest`, `dotenv`. 한글 폰트는 Pretendard (CDN 대신 `next/font/local` 권장).

## 테스트 기준
- `kpi.test.ts`: 수식, 0 나누기 시 null, YTD 계산, 객단가가 월평균 재원생 기준인지
- `anomaly.test.ts`: 임계값 경계(94.9/95.0%, 3.9/4.0% 등), 위례 이력 부족 처리, KPI_RULES §3의 시나리오 기대표, 전 기간 오탐 0건
- `verify.test.ts`: AI 숫자 검증 (docs/AI_REPORT.md §4)
- `seed.test.ts`: 같은 시드로 두 번 생성하면 동일, DATA_SPEC §7 assert

## 배포
Vercel에 GitHub 연결. 환경변수 5개는 `.env.example` 참고. 체크리스트는 `docs/DEPLOY_CHECKLIST.md`.
