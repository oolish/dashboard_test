"use client";
import Link from "next/link";
import { startTransition, useCallback, useMemo, useState } from "react";
import type { Kpi } from "@/lib/kpi";
import { combineKpi, yearAgo } from "@/lib/kpi";
import { achColor, delta, deltaNum, eok, manwon, mil, num, pct, sevStyle, signedEok, signedMil, signedNum } from "@/lib/format";
import { Bridge, CampusRankBars, QuadrantScatter, RevenueCombo, Spark, Trend } from "@/components/Charts";
import { usePeriod } from "@/components/Period";
import type { Severity } from "@/lib/anomaly";

export type BoardCampus = {
  id: string; name: string; region: string; isNew: boolean;
  monthly: Record<string, Kpi>;
  ytd: Record<string, Kpi>;
  monthSeries: { ym: string; rev: number; bud: number; prior?: number; stu: number }[];
};
export type BoardAlert = { campusId: string; campusName: string; severity: Severity; ramp: boolean; rules: { id: string; text: string }[] };
export type BoardPayload = {
  actualMonths: string[]; budgetMonths: string[];
  brandCombo: { ym: string; actual?: number; budget?: number; prior?: number }[];
  campuses: BoardCampus[];
  alertsByYm: Record<string, BoardAlert[]>;
};

const REGIONS = ["서울", "경기", "인천"];
type StoreFilter = "all" | "same" | "new";
type RankMode = "ach" | "var" | "net" | "util";
type QuadMode = "op" | "cm" | "wd";

export function Dashboard({ p }: { p: BoardPayload }) {
  const { ym, ytd, qs, setYm } = usePeriod();
  const [region, setRegion] = useState<string | null>(null);
  const [store, setStore] = useState<StoreFilter>("all");
  const [campusId, setCampusId] = useState<string | null>(null);
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [rankMode, setRankMode] = useState<RankMode>("ach");
  const [quadMode, setQuadMode] = useState<QuadMode>("op");

  const onYm = useCallback((next: string) => {
    if (!p.actualMonths.includes(next)) return;
    setYm(next);
  }, [p.actualMonths, setYm]);

  const view = useMemo(() => {
    const py = yearAgo(ym);
    const campuses = p.campuses.flatMap((c) => {
      const kpi = ytd ? c.ytd[ym] : c.monthly[ym];
      if (!kpi) return [];
      return [{ ...c, kpi, prior: c.monthly[py] ?? null }];
    });
    return { campuses, alerts: p.alertsByYm[ym] ?? [] };
  }, [p, ym, ytd]);

  /** 지역·점포구분·이상치 필터만 적용된 목록 (차트 전체 막대/점 유지용) */
  const cohort = useMemo(() => {
    let rows = view.campuses;
    if (region) rows = rows.filter((c) => c.region === region);
    if (store === "same") rows = rows.filter((c) => !c.isNew);
    if (store === "new") rows = rows.filter((c) => c.isNew);
    if (alertsOnly) {
      const ids = new Set(view.alerts.map((a) => a.campusId));
      rows = rows.filter((c) => ids.has(c.id));
    }
    return rows;
  }, [view, region, store, alertsOnly]);

  const activeCampus = useMemo(() => (campusId ? cohort.find((c) => c.id === campusId) ?? null : null), [cohort, campusId]);
  const filtered = useMemo(() => (activeCampus ? [activeCampus] : cohort), [cohort, activeCampus]);

  const splitSummary = useMemo(() => {
    const same = view.campuses.filter((c) => !c.isNew);
    const nw = view.campuses.filter((c) => c.isNew);
    const sk = combineKpi(same.map((c) => c.kpi));
    const sp0 = combineKpi(same.map((c) => c.prior).filter((x): x is Kpi => !!x));
    const nk = combineKpi(nw.map((c) => c.kpi));
    return {
      same, nw, sk, nk,
      sameYoy: sk && sp0 && !ytd ? sk.revenue / sp0.revenue - 1 : null,
    };
  }, [view.campuses, ytd]);

  const k = useMemo(() => combineKpi(filtered.map((c) => c.kpi)), [filtered]);
  const prior = useMemo(() => combineKpi(filtered.map((c) => c.prior).filter((x): x is Kpi => !!x)), [filtered]);
  const yRev = k && prior && !ytd ? k.revenue / prior.revenue - 1 : null;
  const yStu = k && prior ? k.studentsEnd - prior.studentsEnd : null;
  const yStuPct = k && prior && prior.studentsEnd ? k.studentsEnd / prior.studentsEnd - 1 : null;

  const combo = useMemo(() => {
    const isAll = !region && store === "all" && !alertsOnly && !activeCampus;
    if (isAll) return p.brandCombo;
    return p.budgetMonths.map((m) => {
      let act = 0, hasAct = false, bud = 0, pr = 0, hasPr = false;
      for (const c of filtered) {
        const s = c.monthSeries.find((x) => x.ym === m);
        if (!s) continue;
        bud += s.bud;
        if (p.actualMonths.includes(m)) { act += s.rev; hasAct = true; }
        if (s.prior != null) { pr += s.prior; hasPr = true; }
      }
      return { ym: m, actual: hasAct ? act / 1e8 : undefined, budget: bud / 1e8, prior: m >= "2026-01" && hasPr ? pr / 1e8 : undefined };
    });
  }, [p, filtered, region, store, alertsOnly, activeCampus]);

  const sparkRev = useMemo(() => {
    const last12 = combo.filter((d) => d.actual != null && d.ym <= ym).slice(-12);
    return last12.map((d) => d.actual ?? 0);
  }, [combo, ym]);

  const bars = useMemo(() => {
    return cohort
      .map((c) => {
        const x = c.kpi;
        const v = rankMode === "ach" ? (x.achievement ?? NaN) * 100
          : rankMode === "var" ? (x.revenueVariance ?? NaN) / 1e6
          : rankMode === "net" ? x.netStudents
          : (x.utilization ?? NaN) * 100;
        const sub = rankMode === "ach" ? signedMil(x.revenueVariance)
          : rankMode === "var" ? `달성률 ${pct(x.achievement)}`
          : rankMode === "net" ? `+${x.newStudents} / −${x.withdrawals}`
          : `${num(x.studentsEnd)}/${num(x.capacity)}명`;
        return { id: c.id, name: c.name + (c.isNew ? " (신규)" : ""), v, sub };
      })
      .filter((b) => !Number.isNaN(b.v))
      .sort((a, b) => a.v - b.v);
  }, [cohort, rankMode]);

  const quadCfg = {
    op: { xLabel: "매출 목표 달성률", yLabel: "영업이익률", xRef: 100, yRef: 5, hint: "세로선 100%(목표 달성) · 가로선 5%(학원 평균 이익률). 왼쪽 아래가 최우선 점검 캠퍼스입니다." },
    cm: { xLabel: "매출 목표 달성률", yLabel: "지점 공헌이익률", xRef: 100, yRef: 15, hint: "공헌이익률 = (매출 − 캠퍼스 직접비) ÷ 매출. 본사배부(10%) 전 원장 책임 수익성입니다." },
    wd: { xLabel: "정원 가동률", yLabel: "퇴원율", xRef: 90, yRef: 4, hint: "세로선 90%(증원 검토선) · 가로선 4%(퇴원 경고선). 위쪽일수록 퇴원 누수가 큰 캠퍼스입니다." },
  }[quadMode];

  const scatter = useMemo(() => {
    return cohort.flatMap((c) => {
      const x = quadMode === "wd" ? c.kpi.utilization : c.kpi.achievement;
      const y = quadMode === "op" ? c.kpi.opMargin : quadMode === "cm" ? c.kpi.contributionMargin : c.kpi.withdrawalRate;
      if (x == null || y == null) return [];
      return [{ id: c.id, name: c.name, x: +(x * 100).toFixed(1), y: +(y * 100).toFixed(1), rev: +(c.kpi.revenue / 1e8).toFixed(2), isNew: c.isNew }];
    });
  }, [cohort, quadMode]);

  const shownAlerts = view.alerts.filter((a) => cohort.some((c) => c.id === a.campusId));
  const scope = activeCampus ? activeCampus.name : [
    store === "same" ? "기존점" : store === "new" ? "신규점(위례)" : null,
    region,
    alertsOnly ? "이상치" : null,
  ].filter(Boolean).join(" · ") || `전체 ${view.campuses.length}곳`;
  const hasFilter = !!(region || store !== "all" || campusId || alertsOnly);
  const toggleCampus = useCallback((id: string) => startTransition(() => setCampusId((cur) => (cur === id ? null : id))), []);

  const cards = k ? [
    { t: "매출", v: eok(k.revenue), s: `목표 ${eok(k.revenueBudget)}${yRev != null ? ` · 전년 ${delta(yRev)}` : ""}`, spark: sparkRev, cls: "" },
    { t: "매출 목표 달성률", v: pct(k.achievement), s: `목표 대비 ${signedEok(k.revenueVariance)} · 95% 미만 경고`, spark: [], cls: achColor(k.achievement) },
    { t: "영업이익률", v: pct(k.opMargin), s: `영업이익 ${eok(k.op)} · 공헌이익률 ${pct(k.contributionMargin)}`, spark: [], cls: (k.opMargin ?? 0) < 0 ? "text-red-600" : "" },
    { t: "재원생 · 가동률", v: `${num(k.studentsEnd)}명`, s: `${ytd ? "연중 순증" : "당월 순증"} ${signedNum(k.netStudents)}명 · 정원 가동률 ${pct(k.utilization)}${!ytd && k.withdrawalRate != null ? ` · 퇴원율 ${pct(k.withdrawalRate)}` : ""}${yStu != null && ytd ? ` · 전년 ${deltaNum(yStu)}명(${delta(yStuPct)})` : ""}`, spark: [], cls: "" },
    { t: "객단가 (ARPU)", v: manwon(k.arpu), s: `수강료 기준 ${manwon(k.tuitionArpu)} · 1인당 월 매출`, spark: [], cls: "" },
    { t: "강사인건비율", v: pct(k.instructorRatio), s: `강사급여 ${eok(k.instructor)} · 평균 +5%p 초과 경고`, spark: [], cls: "" },
  ] : [];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-bold text-navy">요약 · {ym} {ytd ? "(YTD 누적)" : "(당월)"}</h1>
          <span className="rounded bg-navy px-2.5 py-0.5 text-xs font-semibold text-white">{scope} ({filtered.length}곳)</span>
          {hasFilter && (
            <button className="rounded border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              onClick={() => startTransition(() => { setRegion(null); setStore("all"); setCampusId(null); setAlertsOnly(false); })}>✕ 전체 필터 초기화</button>
          )}
          <span className="ml-auto text-xs text-slate-500">막대·점·알림 클릭 = 교차 필터 / 매출 막대 클릭 = 월 전환</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-500">점포 구분</span>
          {([["all", "전체"], ["same", "기존 20곳 (동일점포)"], ["new", "신규 램프업 (위례)"]] as [StoreFilter, string][]).map(([v, l]) => (
            <button key={v} onClick={() => startTransition(() => { setStore(v); setCampusId(null); })}
              className={`rounded-full border px-3 py-1 ${store === v ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"}`}>{l}</button>
          ))}
          <span className="ml-2 font-semibold text-slate-500">지역</span>
          {REGIONS.map((r) => (
            <button key={r} onClick={() => startTransition(() => { setRegion((cur) => (cur === r ? null : r)); setCampusId(null); })}
              className={`rounded-full border px-3 py-1 ${region === r ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"}`}>{r}</button>
          ))}
          <button onClick={() => startTransition(() => { setAlertsOnly((v) => !v); setCampusId(null); })}
            className={`ml-2 rounded-full border px-3 py-1 ${alertsOnly ? "border-red-700 bg-red-700 text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"}`}>이상치 캠퍼스만</button>
        </div>
        {splitSummary.sk && (
          <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-200 pt-2 text-xs text-slate-600">
            <div>
              <b className="text-navy">기존 20곳(SSSG)</b>: 매출 {eok(splitSummary.sk.revenue)} · 목표 달성률 <b className={achColor(splitSummary.sk.achievement)}>{pct(splitSummary.sk.achievement)}</b>
              {splitSummary.sameYoy != null && <> · 전년 {delta(splitSummary.sameYoy)}</>} · 영업이익률 <b>{pct(splitSummary.sk.opMargin)}</b> · 가동률 {pct(splitSummary.sk.utilization)}
            </div>
            {splitSummary.nk ? (
              <div>
                <b className="text-slate-700">신규 위례(램프업)</b>: 매출 {eok(splitSummary.nk.revenue, 2)} · 목표 달성률 <b className={achColor(splitSummary.nk.achievement)}>{pct(splitSummary.nk.achievement)}</b>
                {" "}· 영업이익 <b className="text-slate-600">{mil(splitSummary.nk.op)}</b>(초기 고정비 구간) · 재원생 {num(splitSummary.nk.studentsEnd)}/{num(splitSummary.nk.capacity)}명({pct(splitSummary.nk.utilization)})
              </div>
            ) : (
              <div className="text-slate-400">신규 위례: 개원 전 기간 (2026-03 개원)</div>
            )}
          </div>
        )}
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

      {activeCampus && (
        <div className="card border-navy/40 bg-navy-light/40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-navy">{activeCampus.name} · 선택 캠퍼스 드릴다운</span>
            {activeCampus.isNew && <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs text-blue-800">램프업</span>}
            <span className="text-xs text-slate-600">
              공헌이익 {mil(activeCampus.kpi.contribution)}({pct(activeCampus.kpi.contributionMargin)}) → 본사배부 {mil(activeCampus.kpi.alloc)} → 영업이익 <b className={activeCampus.kpi.op < 0 ? "text-red-600" : ""}>{mil(activeCampus.kpi.op)}</b>({pct(activeCampus.kpi.opMargin)})
            </span>
            <Link href={`/campus?${qs}&campus=${activeCampus.id}`} className="ml-auto text-xs font-semibold text-navy underline">손익계산서 전체 보기 →</Link>
            <button onClick={() => startTransition(() => setCampusId(null))} className="text-xs text-slate-500 underline">선택 해제</button>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">최근 12개월 매출 추이 (억원)</div>
              <Trend unit="억" data={activeCampus.monthSeries.filter((x) => p.actualMonths.includes(x.ym) && x.ym <= ym).slice(-12).map((x) => ({ ym: x.ym, v: +(x.rev / 1e8).toFixed(2) }))} />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">최근 12개월 재원생 추이 (명 · 정원 {num(activeCampus.kpi.capacity)}명)</div>
              <Trend unit="명" color="#16a34a" data={activeCampus.monthSeries.filter((x) => p.actualMonths.includes(x.ym) && x.ym <= ym).slice(-12).map((x) => ({ ym: x.ym, v: x.stu }))} />
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">월별 매출 추이 (억원) · {scope}</span>
            <span className="text-xs text-slate-500">막대 실적(클릭 시 월 변경) · 주황선 매출 목표 · 회색 점선 전년</span>
          </div>
          <RevenueCombo data={combo} activeYm={ym} onYm={onYm} />
        </div>
        <div className="card">
          <div className="mb-2 text-sm font-semibold">규칙 기반 이상치 ({ym})</div>
          {shownAlerts.length === 0 && <div className="text-sm text-slate-500">현재 필터에서 이상치 없음</div>}
          <ul className="space-y-2">
            {shownAlerts.map((a) => (
              <li key={a.campusId}>
                <button type="button" onClick={() => toggleCampus(a.campusId)}
                  className={`block w-full rounded border p-2 text-left transition hover:bg-slate-50 ${campusId === a.campusId ? "border-navy bg-navy-light" : "border-slate-200"}`}>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className={`rounded px-1.5 py-0.5 text-xs ${sevStyle[a.severity]}`}>{a.severity}</span>{a.campusName}
                    {a.ramp && <span className="rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}
                  </div>
                  {a.rules.map((r) => <div key={r.id} className="mt-1 text-xs text-slate-600"><b>{r.id}</b> {r.text}</div>)}
                </button>
                <Link href={`/campus?${qs}&campus=${a.campusId}`} className="mt-0.5 inline-block text-xs text-slate-500 underline">캠퍼스 손익 상세</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">캠퍼스 비교 {ytd ? "(YTD)" : "(당월)"}</span>
            <div className="flex overflow-hidden rounded border border-slate-300 text-xs">
              {([["ach", "목표 달성률"], ["var", "목표 차이액"], ["net", "재원생 순증"], ["util", "정원 가동률"]] as [RankMode, string][]).map(([m, l]) => (
                <button key={m} onClick={() => startTransition(() => setRankMode(m))} className={`px-2.5 py-1 ${rankMode === m ? "bg-navy text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}>{l}</button>
              ))}
            </div>
          </div>
          <p className="mb-2 text-xs text-slate-500">
            {rankMode === "ach" && "기준선 100%(목표 달성). 막대를 클릭하면 전 차트가 해당 캠퍼스로 필터됩니다."}
            {rankMode === "var" && "실제 매출 − 목표 매출(백만원). 어느 캠퍼스가 전사 미달·초과를 만들었는지 금액으로 봅니다."}
            {rankMode === "net" && `${ytd ? "연중 누적" : "당월"} 신규 − 퇴원 인원입니다. 매출 감소의 선행 지표입니다.`}
            {rankMode === "util" && "월말 재원생 ÷ 정원. 점선 90% 이상은 분원·증설 검토, 낮으면 모객 과제 구간입니다."}
          </p>
          <CampusRankBars data={bars} mode={rankMode} selected={campusId} onSelect={toggleCampus} />
        </div>
        <div className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">사분면 진단 (원 크기 = 매출)</span>
            <div className="flex overflow-hidden rounded border border-slate-300 text-xs">
              {([["op", "달성률×영업이익률"], ["cm", "달성률×공헌이익률"], ...(ytd ? [] : [["wd", "가동률×퇴원율"]])] as [QuadMode, string][]).map(([m, l]) => (
                <button key={m} onClick={() => startTransition(() => setQuadMode(m))} className={`px-2.5 py-1 ${quadMode === m ? "bg-navy text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}>{l}</button>
              ))}
            </div>
          </div>
          <QuadrantScatter data={scatter} xLabel={quadCfg.xLabel} yLabel={quadCfg.yLabel} xRef={quadCfg.xRef} yRef={quadCfg.yRef}
            selected={campusId} onSelect={toggleCampus} />
          <div className="text-xs text-slate-500">{quadCfg.hint}</div>
        </div>
      </div>

      {k && !ytd && (
        <div className="card">
          <div className="mb-2 text-sm font-semibold">재원생 증감 브리지 ({ym}) · {scope}</div>
          <Bridge prev={k.studentsPrev ?? 0} nw={k.newStudents} wd={k.withdrawals} end={k.studentsEnd} />
          <div className="text-xs text-slate-500">
            전월말 {num(k.studentsPrev)}명 + 신규 {num(k.newStudents)}명 − 퇴원 {num(k.withdrawals)}명 = 당월말 {num(k.studentsEnd)}명
            {" "}(순증 {signedNum(k.netStudents)}명 · 퇴원율 {pct(k.withdrawalRate)} · 정원 {num(k.capacity)}명 대비 가동률 {pct(k.utilization)})
          </div>
        </div>
      )}
    </div>
  );
}
