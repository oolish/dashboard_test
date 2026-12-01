"use client";
import { startTransition, useMemo, useState } from "react";
import type { Kpi } from "@/lib/kpi";
import type { Severity } from "@/lib/anomaly";
import { achColor, eok, mil, num, pct, sevStyle, signedMil, signedNum } from "@/lib/format";
import { Trend } from "@/components/Charts";

export type CampusRowData = {
  id: string; name: string; region: string; isNew: boolean;
  kpi: Kpi;
  alert: { severity: Severity; rules: { id: string; text: string }[] } | null;
  plLines: { name: string; actual: number | null; budget: number | null; prior: number | null; bold?: boolean }[];
  histRev: { ym: string; v: number }[];
  histStu: { ym: string; v: number }[];
};

type SortKey = "revenue" | "achievement" | "variance" | "cm" | "op" | "opMargin" | "students" | "net" | "util" | "wd" | "inst";

export function CampusTable({ rows, ym, ytd, initialCampus }: {
  rows: CampusRowData[]; ym: string; ytd: boolean; initialCampus?: string;
}) {
  const [region, setRegion] = useState<string | null>(null);
  const [store, setStore] = useState<"all" | "same" | "new">("all");
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("revenue");
  const [asc, setAsc] = useState(false);
  const [selId, setSelId] = useState<string | null>(initialCampus ?? null);

  const onSort = (k: SortKey) => {
    if (sortKey === k) setAsc((v) => !v);
    else { setSortKey(k); setAsc(k === "wd" || k === "inst" ? false : false); }
  };

  const valOf = (r: CampusRowData, k: SortKey): number => {
    const x = r.kpi;
    switch (k) {
      case "revenue": return x.revenue;
      case "achievement": return x.achievement ?? -Infinity;
      case "variance": return x.revenueVariance ?? -Infinity;
      case "cm": return x.contributionMargin ?? -Infinity;
      case "op": return x.op;
      case "opMargin": return x.opMargin ?? -Infinity;
      case "students": return x.studentsEnd;
      case "net": return x.netStudents;
      case "util": return x.utilization ?? -Infinity;
      case "wd": return x.withdrawalRate ?? -Infinity;
      case "inst": return x.instructorRatio ?? -Infinity;
    }
  };

  const list = useMemo(() => {
    let out = rows;
    if (region) out = out.filter((r) => r.region === region);
    if (store === "same") out = out.filter((r) => !r.isNew);
    if (store === "new") out = out.filter((r) => r.isNew);
    if (alertsOnly) out = out.filter((r) => !!r.alert);
    return [...out].sort((a, b) => (valOf(a, sortKey) - valOf(b, sortKey)) * (asc ? 1 : -1));
  }, [rows, region, store, alertsOnly, sortKey, asc]);

  const maxRev = useMemo(() => Math.max(1, ...rows.map((r) => r.kpi.revenue)), [rows]);
  const sel = rows.find((r) => r.id === selId) ?? null;

  const Th = ({ k, label }: { k: SortKey; label: string }) => (
    <th className="th cursor-pointer select-none text-right hover:bg-slate-100" onClick={() => onSort(k)}>
      {label}{sortKey === k ? (asc ? " ▲" : " ▼") : ""}
    </th>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-slate-500">점포</span>
        {([["all", "전체"], ["same", "기존 20곳"], ["new", "신규(위례)"]] as const).map(([v, l]) => (
          <button key={v} onClick={() => startTransition(() => setStore(v))}
            className={`rounded-full border px-3 py-1 ${store === v ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"}`}>{l}</button>
        ))}
        <span className="ml-2 font-semibold text-slate-500">지역</span>
        {["서울", "경기", "인천"].map((r) => (
          <button key={r} onClick={() => startTransition(() => setRegion((c) => (c === r ? null : r)))}
            className={`rounded-full border px-3 py-1 ${region === r ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-slate-600"}`}>{r}</button>
        ))}
        <button onClick={() => startTransition(() => setAlertsOnly((v) => !v))}
          className={`ml-2 rounded-full border px-3 py-1 ${alertsOnly ? "border-red-700 bg-red-700 text-white" : "border-slate-300 bg-white text-slate-600"}`}>이상치만</button>
        <span className="ml-auto text-slate-500">컬럼 제목 클릭 = 정렬 · 행 클릭 = 우측 손익 드로어</span>
      </div>

      <div className={`grid gap-4 ${sel ? "xl:grid-cols-3" : "grid-cols-1"}`}>
        <div className={`card overflow-x-auto p-0 ${sel ? "xl:col-span-2" : ""}`}>
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">캠퍼스</th>
                <Th k="revenue" label="매출" />
                <Th k="achievement" label="목표 달성률" />
                <Th k="variance" label="목표 차이" />
                <Th k="cm" label="공헌이익률" />
                <Th k="op" label="영업이익" />
                <Th k="opMargin" label="영업이익률" />
                <Th k="students" label="재원생" />
                <Th k="net" label={ytd ? "연중 순증" : "당월 순증"} />
                <Th k="util" label="정원 가동률" />
                {!ytd && <Th k="wd" label="퇴원율" />}
                <Th k="inst" label="강사인건비율" />
                <th className="th text-right">상태</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const x = r.kpi;
                const lossCls = x.op < 0 ? (r.isNew ? "text-slate-500 font-medium" : "text-red-600 font-medium") : "";
                return (
                  <tr key={r.id} onClick={() => setSelId((c) => (c === r.id ? null : r.id))}
                    className={`cursor-pointer hover:bg-slate-50 ${selId === r.id ? "bg-navy-light" : ""}`}>
                    <td className="td font-medium whitespace-nowrap">
                      <span className="text-navy">{r.name}</span>
                      <span className="ml-1 text-xs text-slate-400">{r.region}</span>
                      {r.isNew && <span className="ml-1 rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}
                    </td>
                    <td className="td text-right whitespace-nowrap">
                      <div>{eok(x.revenue, 2)}</div>
                      <div className="mt-0.5 ml-auto h-1 w-16 rounded bg-slate-100">
                        <div className="h-1 rounded bg-navy/70" style={{ width: `${Math.round((x.revenue / maxRev) * 100)}%` }} />
                      </div>
                    </td>
                    <td className={`td text-right font-medium ${achColor(x.achievement)}`}>{pct(x.achievement)}</td>
                    <td className={`td text-right text-xs ${(x.revenueVariance ?? 0) < 0 ? "text-red-600" : "text-slate-600"}`}>{signedMil(x.revenueVariance)}</td>
                    <td className="td text-right">{pct(x.contributionMargin)}</td>
                    <td className={`td text-right ${lossCls}`}>{mil(x.op)}</td>
                    <td className={`td text-right ${lossCls}`}>{pct(x.opMargin)}</td>
                    <td className="td text-right">{num(x.studentsEnd)}</td>
                    <td className={`td text-right ${x.netStudents < 0 ? "text-red-600 font-medium" : x.netStudents > 0 ? "text-green-700" : "text-slate-500"}`}>{signedNum(x.netStudents)}</td>
                    <td className="td text-right whitespace-nowrap">
                      <span>{pct(x.utilization)}</span>
                      <span className="ml-1 text-xs text-slate-400">/{num(x.capacity)}</span>
                    </td>
                    {!ytd && <td className={`td text-right ${(x.withdrawalRate ?? 0) > 0.04 ? "text-red-600 font-medium" : ""}`}>{pct(x.withdrawalRate)}</td>}
                    <td className={`td text-right ${r.alert?.rules.some((u) => u.id === "R3") ? "text-red-600 font-medium" : ""}`}>{pct(x.instructorRatio)}</td>
                    <td className="td text-right whitespace-nowrap">
                      {r.alert ? <span className={`rounded px-1.5 py-0.5 text-xs ${sevStyle[r.alert.severity]}`}>{r.alert.severity} {r.alert.rules.map((u) => u.id).join("·")}</span> : <span className="text-xs text-slate-400">정상</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {sel && (
          <div className="card space-y-4 self-start">
            <div className="flex items-center gap-2">
              <div className="text-base font-bold text-navy">{sel.name} · {ym} 손익 (당월)</div>
              {sel.isNew && <span className="rounded bg-blue-50 px-1.5 text-xs text-blue-700">램프업</span>}
              <button onClick={() => setSelId(null)} className="ml-auto text-xs text-slate-500 underline">닫기</button>
            </div>
            {sel.alert && (
              <div className="rounded border border-slate-200 bg-slate-50 p-2 text-xs space-y-1">
                {sel.alert.rules.map((u) => <div key={u.id}><b>{u.id}</b> {u.text}</div>)}
              </div>
            )}
            <table className="w-full text-xs">
              <thead><tr><th className="th">항목</th><th className="th text-right">실적</th><th className="th text-right">목표</th><th className="th text-right">차이</th><th className="th text-right">전년</th></tr></thead>
              <tbody>
                {sel.plLines.map((l) => (
                  <tr key={l.name} className={l.bold ? "font-semibold bg-slate-50/70" : ""}>
                    <td className="td">{l.name}</td>
                    <td className="td text-right">{mil(l.actual)}</td>
                    <td className="td text-right">{mil(l.budget)}</td>
                    <td className={`td text-right ${l.actual != null && l.budget != null && l.actual - l.budget < 0 ? "text-red-600" : ""}`}>
                      {l.actual != null && l.budget != null ? signedMil(l.actual - l.budget) : "-"}
                    </td>
                    <td className="td text-right">{mil(l.prior)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">최근 12개월 매출 추이 (억원)</div>
              <Trend unit="억" data={sel.histRev} />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">최근 12개월 재원생 추이 (명 · 정원 {num(sel.kpi.capacity)}명)</div>
              <Trend unit="명" color="#16a34a" data={sel.histStu} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
