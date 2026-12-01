export function AboutBox() {
  return (
    <details className="rounded-lg border border-navy/30 bg-navy-light/60 p-4 text-sm leading-relaxed">
      <summary className="cursor-pointer text-base font-bold text-navy">대시보드 설명</summary>
      <div className="mt-3 space-y-3">
        <p>
          CMS영재관 <b>월마감</b>을 한 화면에서 보는 데모입니다.
          캠퍼스 숫자는 <b>가상</b>이고, 브랜드 합계만 DART·보도 수치에 맞춰 두었습니다.
        </p>
        <p>
          보는 질문은 세 가지입니다. 이번 달 <b>계획만큼 벌었나</b>, <b>남겼나</b>, <b>학생이 빠지지 않았나</b>.
          빠지는 캠퍼스는 오른쪽 알림에서 규칙으로 골라 줍니다 (AI가 아닙니다).
        </p>
        <p>
          <b>계획 대비 매출</b>(예산 달성률)은 실제 매출 ÷ 그달 계획입니다.
          100%면 목표만큼 팔린 것이고, 95%보다 낮으면 계획이 빈 캠퍼스입니다.
        </p>
        <p className="text-xs text-slate-500">가정·출처·검증 숫자는 왼쪽 <b>데이터 검증</b> 탭에 모아 두었습니다.</p>
      </div>
    </details>
  );
}
