# AGENTS.md — Cursor 작업 규칙 (.cursorrules로 복사해도 됨)

## 프로젝트
크레버스 CMS영재관 월마감 경영관리 대시보드 데모. 명세는 아래 문서가 단일 출처다. 명세와 다르게 구현해야 하면 먼저 이유를 말하고 확인받는다.

| 문서 | 내용 |
|---|---|
| `docs/PRD.md` | 목적, 범위, 성공 기준 |
| `docs/KPI_RULES.md` | KPI 수식, 이상치 규칙, 시나리오 기대 결과 (PRD와 충돌하면 이 문서가 우선) |
| `docs/DATA_SPEC.md` | 가상 데이터 생성, 가정값, 시나리오, 검증 assert |
| `docs/DESIGN.md` | 화면 설계 |
| `docs/AI_REPORT.md` | AI 보고서 입력·프롬프트·숫자 검증·호출 제한 |
| `docs/ARCHITECTURE.md` | 폴더 구조, 라우트 보호, 스크립트, 테스트 |
| `docs/SOURCES.md` | 기준값 출처와 신뢰 등급 |
| `docs/DEPLOY_CHECKLIST.md` | 배포 전 점검 |

## 스택
- Next.js (App Router) + TypeScript (strict)
- Tailwind + shadcn/ui, 차트는 Recharts
- Supabase: `@supabase/ssr` (서버 컴포넌트에서 조회), Auth 이메일/비밀번호 데모 계정 (회원가입 비활성화)
- Seed: `scripts/seed.ts` (tsx 실행, service_role 키 사용, 시드 고정 난수 `20261201`)
- AI: `app/api/report/route.ts`에서 Anthropic SDK 호출. 모델은 `ANTHROPIC_MODEL` 환경변수로 지정
- 테스트: Vitest
- 배포: Vercel

## 환경변수 (.env.local / Vercel, 예시는 `.env.example`)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # seed와 서버 전용. 절대 클라이언트로 노출 금지
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=
```

## 규칙
- KPI 계산은 `lib/kpi.ts`, 이상치는 `lib/anomaly.ts` 한 곳에서만 한다 (`docs/KPI_RULES.md` 그대로). 화면에서 직접 계산 금지
- 금액은 DB에 원 단위로 저장하고, 포맷은 `lib/format.ts`에서 처리
- 시드는 고정 시드로 재현 가능해야 하고, `docs/DATA_SPEC.md` §7 assert를 모두 통과해야 한다. 실패하면 종료 코드 1
- 정상 캠퍼스 오탐 0건을 테스트로 보장한다. 규칙이나 데이터를 바꾸면 `npm test`를 먼저 돌린다
- AI 보고서: 숫자는 서버에서 계산한 JSON으로 프롬프트에 넣고, 모델에게는 서술만 시킨다. 출력 숫자는 입력 JSON과 대조해 검증한다 (`docs/AI_REPORT.md`)
- `/api/report`는 `getUser()`로 로그인을 확인하고 호출 제한(사용자당 시간당 5회)과 같은 월 캐시를 적용한다
- 모든 화면에 "가상 데이터" 표시를 유지
- CMS영재관 수치를 "공시"라고 쓰지 않는다. "공시·보도 기준"으로 쓴다
- 실제 크레버스 로고나 브랜드 자산을 쓰지 않는다 (텍스트 로고만)
- 비밀 키를 코드, 로그, 커밋에 넣지 않는다. `.env*`는 커밋 금지
- 커밋은 기능 단위로 작게

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
