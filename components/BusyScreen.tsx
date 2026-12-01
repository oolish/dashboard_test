/** 페이지 전환·서버 재조회 동안 공통으로 쓰는 대기 화면 */
export function BusyScreen({ overlay = false }: { overlay?: boolean }) {
  const inner = (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white px-8 py-6 shadow-md">
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-navy" aria-hidden />
      <p className="text-sm font-semibold text-navy">데이터를 가져오는 중 입니다.</p>
    </div>
  );
  if (!overlay) {
    return (
      <div className="flex min-h-[40vh] cursor-wait items-center justify-center" role="status" aria-live="polite">
        {inner}
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-[9999] flex cursor-wait items-center justify-center bg-white/80" role="status" aria-live="polite">
      {inner}
    </div>
  );
}
