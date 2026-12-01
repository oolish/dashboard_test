export function AboutBox() {
  const th = "text-left align-top pr-3 py-0.5 font-semibold text-navy whitespace-nowrap";
  return (
    <details className="rounded-lg border border-navy/30 bg-navy-light/60 p-4 text-sm leading-relaxed">
      <summary className="cursor-pointer text-base font-bold text-navy">대시보드 설명</summary>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-1 font-bold text-navy">1. 목적 · 추적 구조</h2>
          <p>
            CMS영재관 21개 캠퍼스의 월마감 실적·손익·재원생을 한 화면에서 집계하고, 목표 미달·퇴원 급증·인건비율 이상을 <b>규칙으로 자동 탐지</b>합니다(AI 아님).
            학원 기획 관점에 맞춰 <b>① 외형·매출 목표 달성률(차이 금액) ② 물량(재원생 순증·퇴원율)·객단가 ③ 지점 공헌이익률 vs 본사배부 후 영업이익률 ④ 정원 가동률과 기존점(20곳)·신규점(위례) 분리</b>를 함께 추적합니다.
          </p>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">2. 데이터 출처</h2>
          <ul className="list-disc space-y-0.5 pl-5">
            <li><b>캠퍼스·프로그램 숫자는 전부 가상</b>이며 회사 내부 자료는 쓰지 않았습니다.</li>
            <li><b>DART 분기보고서(2026년 3분기)</b>: 전사 연결 매출 568.94억·영업이익 23.67억, 비용 구조, 국내학원사업부문 영업이익률 5.0%.</li>
            <li><b>언론 보도</b>: CMS영재관 3분기 매출 159억(+13.6%), 재원생 7,943명(+10.7%). 단독 공시가 아니므로 <b>&quot;공시·보도 기준&quot;</b>으로 표기하고, 브랜드 합계만 맞춘 뒤 월 → 캠퍼스 21곳 → 프로그램 5개로 배분했습니다.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">3. 핵심 가정</h2>
          <ul className="list-disc space-y-0.5 pl-5">
            <li>영업이익률은 국내학원사업부문 평균 <b>약 5%</b> 적용(강사급여 30% · 직원 12% · 임차 11.5~13% · 감가 7% · 수수료 10% · 본사공통비 배부 10%).</li>
            <li>2026년 매출 목표(예산)는 기존점 <b>전년 동월 × 1.12</b>, 신규 위례는 별도 램프업 계획. 2025Q1(132억)·2026Q1(152억)은 역산 순환 가정입니다.</li>
            <li>정원은 캠퍼스 규모가중치 × 400명. 이상치 4건(중계A 퇴원·마포 인건비·위례 램프업 적자·대치A 초과달성)은 검증용 가상 시나리오입니다.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">4. 주요 산식 · 이상치 규칙</h2>
          <table className="w-full text-xs sm:text-sm"><tbody>
            <tr><td className={th}>매출 목표 달성률</td><td>실제 매출 ÷ 목표 매출 (차이 금액 병기 · 95% 미만 경고, 2개월 연속 심각)</td></tr>
            <tr><td className={th}>공헌이익률 / 영업이익률</td><td>(매출 − 직접비) ÷ 매출 / (공헌이익 − 본사배부) ÷ 매출</td></tr>
            <tr><td className={th}>재원생 순증 · 퇴원율</td><td>신규 − 퇴원 · 당월 퇴원 ÷ 전월말 재원생 (12개월 평균 +2%p 또는 4% 초과 경고)</td></tr>
            <tr><td className={th}>객단가 · 정원 가동률</td><td>매출 ÷ 월평균 재원생 · 월말 재원생 ÷ 정원</td></tr>
            <tr><td className={th}>강사인건비율</td><td>강사급여 ÷ 매출 (당월 캠퍼스 평균 +5%p 초과 경고)</td></tr>
          </tbody></table>
        </section>
      </div>
      <p className="mt-3 rounded bg-white/70 px-3 py-2 text-xs text-slate-600">
        <b>검증·한계:</b> 분기 합계 일치는 생성 기준값에 맞춘 결과이며, 독립 검증(객단가 66~68만원·전사 비중 27.9%·정상 캠퍼스 오탐 0건)은 <b>데이터 검증</b> 탭에서 확인합니다. 실제 지점 손익·원인은 보여주지 못하며, 실무에서는 ERP 손익·학사 재원생을 같은 테이블에 적재해 사용합니다.
      </p>
    </details>
  );
}
