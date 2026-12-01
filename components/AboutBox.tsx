export function AboutBox() {
  const th = "text-left align-top pr-3 py-1 font-semibold text-navy whitespace-nowrap";
  return (
    <details open className="rounded-lg border border-navy/30 bg-navy-light/60 p-4 text-sm leading-relaxed">
      <summary className="cursor-pointer text-base font-bold text-navy">이 대시보드는 무엇인가 (면접 설명용 요약)</summary>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-1 font-bold text-navy">1. 무엇을 측정하나</h2>
          <p>CMS영재관의 월마감 숫자를 한 화면에서 보고, <b>예산 대비 어디가 빠졌는지</b>를 규칙으로 찾고, 경영진 보고서 초안까지 만듭니다. 경영진이 월마감에서 묻는 세 가지에 답합니다: 계획대로 가고 있는가, 성장이 건강한가, 어디를 봐야 하는가.</p>
          <p className="mt-1">자동화한 반복 업무는 집계(DB 집계), 이상치 확인(<b>규칙 기반, AI 아님</b>), 보고서 작성(AI 초안) 세 가지입니다. &quot;현재 엑셀로 한다&quot;는 업무 방식은 제 가정입니다.</p>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">2. 데이터는 어디서 왔나</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li><b>캠퍼스·프로그램 데이터는 전부 가상</b>입니다. 회사 내부 자료는 쓰지 않았습니다.</li>
            <li><b>DART 분기보고서(2026년 3분기)</b>: 전사 연결 매출 568.94억·영업이익 23.67억, 강사급여·지급수수료 등 비용 구조, 국내학원사업부문 영업이익률 5.0%.</li>
            <li><b>언론 보도</b>(더벨, 머니투데이 등): CMS영재관 매출 159억(+13.6%), 재원생 7,943명(+10.7%). 영재관 단독 수치는 DART에 없어 <b>&quot;공시·보도 기준&quot;</b>입니다.</li>
            <li>브랜드 합계만 위 수치에 맞춰 보정하고, 그 아래(월 → 캠퍼스 21곳 → 프로그램 5개)는 위에서 아래로 쪼갰습니다.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">3. 핵심 가정 (제가 정한 값)</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>2025Q1 132억, 2026Q1 152억은 서로에서 역산한 <b>순환 가정</b>입니다. 2025Q4 142억도 추세 가정입니다.</li>
            <li>영업이익률은 국내학원사업부문 평균 <b>약 5%</b>를 영재관에 적용한 가정입니다. 영재관 단독 이익률은 공시가 없습니다.</li>
            <li>비용은 매출 대비 비율로 생성했습니다: 강사급여 30%, 직원급여 12%, 임차료 11.5~13%, 감가상각 7%, 지급수수료 10% 등. 본사공통비 배부는 매출의 10%입니다.</li>
            <li>예산은 2026년 브랜드 기준 <b>전년 실적 × 1.12</b>(성장 목표 12%)입니다. 신규 위례 캠퍼스는 별도 램프업 계획을 씁니다.</li>
            <li>캠퍼스는 실제 영재관 지역(서울 8·경기 5·인천 1)을 지점군으로 묶은 가상 21곳이고, 위례는 가상 신규 개원입니다.</li>
            <li>이상치 4개(중계A 퇴원 급증, 마포 인건비율 급등, 위례 신규 적자, 대치A 초과 달성)는 기능 확인용으로 <b>일부러 넣은 시나리오</b>이며 실제 사건이 아닙니다.</li>
          </ul>
        </section>
        <section>
          <h2 className="mb-1 font-bold text-navy">4. 지표 산식과 이상치 규칙</h2>
          <table className="w-full"><tbody>
            <tr><td className={th}>예산 달성률</td><td>매출 ÷ 매출 예산 (YTD는 실적 합 ÷ 예산 합)</td></tr>
            <tr><td className={th}>영업이익률</td><td>(매출 − 직접비 − 본사공통비 배부) ÷ 매출</td></tr>
            <tr><td className={th}>퇴원율</td><td>당월 퇴원 ÷ 전월말 재원생</td></tr>
            <tr><td className={th}>객단가</td><td>매출 ÷ 월평균 재원생 (전월말·당월말 평균)</td></tr>
            <tr><td className={th}>강사인건비율</td><td>강사급여 ÷ 매출</td></tr>
            <tr><td className={th}>이상치 규칙</td><td>달성률 95% 미만(2개월 연속이면 심각) · 퇴원율 12개월 평균 +2%p 초과 · 인건비율 전체 평균 +5%p 초과 · 적자 · 달성률 110% 이상(정보)</td></tr>
          </tbody></table>
        </section>
      </div>
      <section className="mt-3 rounded bg-white/70 p-3">
        <h2 className="mb-1 font-bold text-navy">5. 숫자를 믿을 수 있나 (한계 포함)</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>분기 매출·재원생의 기준값 일치는 <b>제가 맞춰서 생성한 결과라 당연한 통과</b>입니다. 증거가 되는 건 독립 검증입니다: 객단가 약 66~68만원(공시 역산 66.7만원), 영재관 비중 27.9%, 재원생 증가율 10.7%, 정상 캠퍼스 오탐 0건. 모두 <b>데이터 검증</b> 탭에서 확인됩니다.</li>
          <li>AI 보고서는 <b>숫자를 서버가 계산</b>해 넘기고 AI는 문장만 씁니다. 출력 숫자가 입력에 없으면 차단합니다. 지금은 API 키가 없어 템플릿 초안이 나옵니다.</li>
          <li>이 데모가 보여주지 못하는 것: 영재관의 실제 손익·재원생·캠퍼스 구조, 이상치의 실제 원인. 가상 캠퍼스 간 순위에는 의미가 없습니다.</li>
          <li>실무 적용 시에는 가상 데이터 자리에 ERP 월마감 손익과 학사시스템 재원생을 넣으면 같은 구조(캠퍼스 × 월 × 계정)로 동작합니다.</li>
        </ul>
      </section>
    </details>
  );
}
