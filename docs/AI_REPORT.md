# AI 보고서 명세

원칙: **숫자는 서버가 DB에서 계산하고, 모델은 해석과 문장만 쓴다.** 모델이 낸 숫자는 후처리로 대조한다.

## 1. 흐름
1. 클라이언트가 `POST /api/report { ym }` 호출
2. 서버: `supabase.auth.getUser()`로 로그인 확인 (실패 시 401)
3. 호출 제한 확인: `report_calls`에서 해당 사용자의 최근 1시간 호출 수 ≥ 5이면 429. 같은 `ym`의 보고서가 최근 10분 안에 있으면 새로 만들지 않고 그것을 반환 (캐시)
4. `lib/kpi.ts`, `lib/anomaly.ts`로 입력 JSON 생성 (§2)
5. Anthropic SDK 호출 (모델은 `ANTHROPIC_MODEL`, `max_tokens` 1500, 타임아웃 30초)
6. 숫자 검증 (§4). 실패 시 1회 재시도. 재시도도 실패하면 `numbers_verified=false`로 저장하되 화면에 "숫자 검증 실패, 수기 확인 필요" 배너를 띄우고 원문은 보여주지 않는다
7. `ai_reports`에 `content_md`, `model`, `created_by`, `input_json`, `numbers_verified` 저장 (service_role), `report_calls`에 기록
8. 클라이언트에 마크다운을 반환

API 키는 서버에서만 사용한다. 클라이언트 번들에 노출하지 않는다.

## 2. 입력 JSON 스키마 (서버가 계산)
```json
{
  "ym": "2026-10",
  "scope": "CMS영재관 (가상 데이터)",
  "brand": {
    "revenue_eok": 52.1,
    "revenue_budget_eok": 52.3,
    "achievement_pct": 99.6,
    "revenue_yoy_pct": 12.0,
    "op_margin_pct": 5.0,
    "students_end": 8010,
    "students_yoy": 805,
    "withdrawal_rate_pct": 3.1,
    "arpu_manwon": 65.8,
    "instructor_ratio_pct": 30.3
  },
  "ytd": { "revenue_eok": 0, "achievement_pct": 0, "op_margin_pct": 0 },
  "prev_month": { "revenue_eok": 0, "achievement_pct": 0, "students_end": 0 },
  "anomalies": [
    {
      "campus": "중계캠퍼스(가상)",
      "rule": "R1",
      "severity": "심각",
      "facts": { "achievement_pct": 88.0, "withdrawal_rate_pct": 7.2, "avg_withdrawal_12m_pct": 3.1 }
    }
  ],
  "top_campuses": [],
  "bottom_campuses": []
}
```
- 모든 값은 이미 반올림된 표시용 숫자다 (억원 1자리, % 1자리, 만원 1자리, 명 정수). 모델이 계산하게 하지 않는다.
- 필요한 파생값(증감 포인트, 합계 등)도 서버가 미리 넣는다.

## 3. 프롬프트
**System**
```
당신은 학원 사업 플래닝팀의 경영 보고서 초안 작성자입니다.
- 사용자가 준 JSON에 있는 숫자만 사용합니다. 계산하거나 반올림하거나 새 숫자를 만들지 않습니다.
- JSON에 없는 사실(원인, 이벤트)은 단정하지 않고 "가설"이라고 표시합니다.
- 이 데이터는 가상 데이터입니다. 첫 줄에 그 사실을 한 문장으로 밝힙니다.
- 한국어, 경영진 보고 문체, 마크다운. 다음 5개 섹션 제목을 그대로 씁니다:
  ## 핵심 요약 (3줄)
  ## 매출·이익
  ## 재원생
  ## 주의 캠퍼스와 원인 가설
  ## 다음 달 액션 제안
```
**User**: `다음 JSON은 {ym} 월마감 숫자입니다. 보고서 초안을 작성하세요.\n{input_json}`

## 4. 숫자 검증 (후처리)
- 출력에서 정규식으로 숫자 토큰(소수, 퍼센트, 콤마 숫자 포함)을 추출한다. 월·일 표기("10월"), 섹션 번호, "3줄" 같은 서수는 제외 목록으로 처리
- 입력 JSON에서 모든 숫자 값을 모은 집합과 비교 (표시 단위 변환: 52.1억 = "52.1"만 비교, 부호와 퍼센트 기호 제거)
- 집합에 없는 숫자가 하나라도 있으면 실패
- 단위 테스트: 올바른 보고서, 숫자를 틀린 보고서, 단위 표기가 다른 보고서를 각각 검증

## 5. 실패 처리와 UI
| 상황 | 화면 |
|---|---|
| 401 | 로그인 페이지로 이동 |
| 429 | "잠시 후 다시 시도하세요 (시간당 5회 제한)" |
| API 오류·타임아웃 | "생성에 실패했습니다" + 재시도 버튼 (자동 재시도는 서버에서 1회) |
| 숫자 검증 실패 | 경고 배너, 원문 비공개, 재시도 버튼 |

## 6. 비용 통제
- 로그인 사용자만 호출, 사용자당 시간당 5회, 같은 월 10분 캐시
- `max_tokens` 제한, 입력 JSON은 상위·하위 캠퍼스 각 5개로 제한
- Anthropic 콘솔에서 월 지출 한도를 설정한다 (코드 밖 설정, DEPLOY_CHECKLIST에 포함)
