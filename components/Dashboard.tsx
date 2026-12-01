"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Kpi } from "@/lib/kpi";
import { combineKpi } from "@/lib/kpi";
import { achColor, delta, deltaNum, eok, manwon, num, pct, sevStyle } from "@/lib/format";
import { AchievementBars, Bridge, MarginScatter, RevenueCombo, Spark } from "@/components/Charts";
import type { Severity } from "@/lib/anomaly";

export type BoardCampus = {
  id: string; name: string; region: string; isNew: boolean;
  kpi: Kpi; prior: Kpi | null; spark: number[];
};
export type BoardAlert = { campusId: string; campusName: string; severity: Severity; ramp: boolean; rules: { id: string; text: string }[] };
export type BoardPayload = {
  ym: string; ytd: boolean; actualMonths: string[];
  combo: { ym: string; actual?: number; budget?: number; prior?: number }[];
  campuses: BoardCampus[];
  alerts: BoardAlert[];
};

const REGIONS = ["서울", "경기", "인천"];

export function Dashboard({ p }: { p: BoardPayload }) {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams();
  const [region, setRegion] = useState<string | null>(null);
  const [campusId, setCampusId] = useState<string | null>(null);
  const [alertsOnly, setAlertsOnly] = useState(false);

  const setYm = (ym: string) => {
    if (!p.actualMonths.includes(ym)) return;
    const n = new URLSearchParams(sp.toString()); n.set("ym", ym);
    router.push(`${path}?${n.toString()}`);
  };

  const filtered = useMemo(() => {
    let rows = p.campuses;
    if (region) rows = rows.filter((c) => c.region === region);
    if (alertsOnly) {
      const ids = new Set(p.alerts.map((a) => a.campusId));
      rows = rows.filter((c) => ids.has(c.id));
    }
    if (campusId && rows.some((c) => c.id === campusId)) rows = rows.filter((c) => c.id === campusId);
    return rows;
  }, [p, region, campusId, alertsOnly]);

  const k = useMemo(() => combineKpi(filtered.map((c) => c.kpi)), [filtered]);
  const prior = useMemo(() => combineKpi(filtered.map((c) => c.prior).filter((x): x is Kpi => !!x)), [filtered]);
  const yRev = k && prior ? k.revenue / prior.revenue - 1 : null;
  const yStu = k && prior ? k.studentsEnd - prior.studentsEnd : null;
  const yStuPct = k && prior && prior.studentsEnd ? k.studentsEnd / prior.studentsEnd - 1 : null;
  const sparkRev = filtered[0] ? filtered[0].spark.map((_, i) => filtered.reduce((s, c) => s + (c.spark[i] ?? 0), 0)) : [];

  const bars = filtered
    .map((c) => ({ id: c.id, name: c.name, v: (c.kpi.achievement ?? NaN) * 100 }))
    .filter((b) => !Number.isNaN(b.v))
    .sort((a, b) => a.v - b.v);
  const scatter = filtered
    .filter((c) => c.kpi.achievement != null && c.kpi.opMargin != null)
    .map((c) => ({ id: c.id, name: c.name, ach: +(c.kpi.achievement! * 100).toFixed(1), margin: +(c.kpi.opMargin! * 100).toFixed(1), rev: +(c.kpi.revenue / 1e8).toFixed(2) }));
  const shownAlerts = p.alerts.filter((a) => filtered.some((c) => c.id === a.campusId));
  const combo = campusId
    ? p.combo // 월별 브랜드 시리즈는 유지하되 선택 월만 강조. 캠퍼스 필터는 카드·막대·산점도
    : p.combo;
  const mk = k;
  const scope = campusId ? filtered[0]?.name ?? "선택" : region ? `${region} ${filtered.length}곳` : alertsOnly ? `이상치 ${filtered.length}곳` : "전체 21곳";
  const toggleCampus = (id: string) => setCampusId((cur) => (cur === id ? null : id));
  const qs = `ym=${p.ym}&mode=${p.ytd ? "ytd" : "month"}`;

  const cards = k ? [
    { t: "매출", v: eok(k.revenue), s: `계획 ${eok(k.revenueBudget)}${yRev != null && !p.ytd ? ` · 전년 ${delta(yRev)}` : ""}`, spark: sparkRev.map((x) => x / 1e8), cls: "" },
    { t: "계획 대비 매출", v: pct(k.achievement), s: `실제 ${eok(k.revenue)} ÷ 계획 ${eok(k.revenueBudget)} · 100%면 목표 달성`, spark: [], cls: achColor(k.achievement) },
    { t: "영업이익률", v: pct(k.opMargin), s: `매출에서 비용을 뺀 뒤 남은 비율 · ${eok(k.op)}`, spark: [], cls: (k.opMargin ?? 0) < 0 ? "text-red-600" : "" },
    { t: "재원생", v: `${num(k.studentsEnd)}명`, s: yStu != null ? `전년 동월 ${deltaNum(yStu)}명 (${delta(yStuPct)})` : "전년 비교 없음", spark: [], cls: "" },
    { t: "객단가", v: manwon(k.arpu), s: "학생 1명당 월 매출", spark: [], cls: "" },
    { t: "강사인건비율", v: pct(k.instructorRatio), s: "매출 중 강사 급여가 차지하는 비중", spark: [], cls: "" },
  ] : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-bold text-navy">요약 · {p.ym} {p.ytd ? "(YTD)" : "(월)"}</h1>
        <span className="rounded bg-navy-light px-2 py-0.5 text-xs font-semibold text-navy">{scope}</span>
        {(region || campusId || alertsOnly) && (
          <button className="text-xs text-slate-500 underline" onClick={() => { setRegion(null); setCampusId(null); setAlertsOnly(false); }}>필터 해제</button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs font-semibold text-slate-500">지역</span>
        {REGIONS.map((r) => (
          <button key={r} onClick={() => { setRegion((cur) => (cur === r ? null : r)); setCampusId(null); }}
            className={`rounded-full border px-3 py-1 text-xs ${region === r ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"}`}>{r}</button>
        ))}
        <button onClick={() => { setAlertsOnly((v) => !v); setCampusId(null); }}
          className={`rounded-full border px-3 py-1 text-xs ${alertsOnly ? "border-red-700 bg-red-700 text-white" : "border-slate-300 bg-white text-slate-600"}`}>이상치만</button>
        <span className="text-xs text-slate-400">차트·점을 클릭하면 그 캠퍼스로 교차 필터됩니다. 막대를 클릭하면 월이 바뀝니다.</span>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div key={c.t} className="card">
            <div className="text-xs font-semibold text-slate-500">{c.t}</div>
            <div className={`mt-1 text-2xl font-bold ${c.cls}`}>{c.v}</div>
            <div className="mb-1 min-h-8 text-xs text-slate-500">{c.s}</div>
            {c.spark.length > 1 && <Spark data={c.spark} />}
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="mb-2 text-sm font-semibold">월별 매출 (억원) · 막대 클릭 = 월 이동</div>
          <RevenueCombo data={combo} activeYm={p.ym} onYm={setYm} />
        </div>
        <div className="card">
          <div className="mb-2 text-sm font-semibold">규칙 기반 이상치 ({p.ym})</div>
          {shownAlerts.length === 0 && <div className="text-sm text-slate-500">이 필터에서 이상치 없음</div>}
          <ul className="space-y-2">
            {shownAlerts.map((a) => (
              <li key={a.campusId}>
                <button type="button" onClick={() => toggleCampus(a.campusId)} className={`block w-full rounded border p-2 text-left hover:bg-slate-50 ${campusId === a.campusId ? "border-navy bg-navy-light" : "border-slate-200"}`}>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${sevStyle[a.severity]}`}>{a.severity}</span>{a.campusName}
                    {a.ramp && <span className="rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}
                  </div>
                  {a.rules.map((r) => <div key={r.id} className="mt-1 text-xs text-slate-600"><b>{r.id}</b> {r.text}</div>)}
                </button>
                <Link href={`/campus?${qs}&campus=${a.campusId}`} className="mt-1 inline-block text-xs text-slate-500 underline">캠퍼스 상세</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card">
          <div className="mb-2 text-sm font-semibold">캠퍼스별 계획 대비 매출 {p.ytd ? "(YTD)" : ""} · 클릭 = 교차 필터</div>
          <p className="mb-2 text-xs text-slate-500">100% 세로선이 목표입니다. 빨강(95% 미만)은 계획이 빈 곳입니다.</p>
          <AchievementBars data={bars} selected={campusId} onSelect={toggleCampus} />
        </div>
        <div className="card">
          <div className="mb-2 text-sm font-semibold">계획 대비 매출 × 이익률 (점 크기 = 매출) · 클릭 = 교차 필터</div>
          <MarginScatter data={scatter} selected={campusId} onSelect={toggleCampus} />
          <div className="text-xs text-slate-500">왼쪽 아래는 계획도 못 채우고 적자인 캠퍼스입니다.</div>
        </div>
      </div>
      {mk && (
        <div className="card">
          <div className="mb-2 text-sm font-semibold">재원생 브리지 ({p.ym}) · {scope}</div>
          <Bridge prev={mk.studentsPrev ?? 0} nw={mk.newStudents} wd={mk.withdrawals} end={mk.studentsEnd} />
          <div className="text-xs text-slate-500">전월말 {num(mk.studentsPrev)} + 신규 {num(mk.newStudents)} − 퇴원 {num(mk.withdrawals)} = 당월말 {num(mk.studentsEnd)} (퇴원율 {pct(mk.withdrawalRate)})</div>
        </div>
      )}
    </div>
  );
}
