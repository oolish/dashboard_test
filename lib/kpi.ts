// KPI 계산 단일 출처. docs/KPI_RULES.md §1
import { Dataset, PlRow, BudgetRow, EnrRow, indexOfYm, ymOfIndex } from "@/lib/seed/generate";

export interface Kpi {
  revenue: number; revenueBudget: number | null; revenueVariance: number | null; achievement: number | null;
  direct: number; alloc: number; contribution: number; contributionMargin: number | null;
  op: number; opBudget: number | null; opMargin: number | null;
  instructor: number; instructorRatio: number | null;
  studentsEnd: number; studentsPrev: number | null; newStudents: number; withdrawals: number; netStudents: number;
  capacity: number; utilization: number | null;
  withdrawalRate: number | null; arpu: number | null; tuitionArpu: number | null;
}

const div = (a: number, b: number) => (b ? a / b : null);

export class Index {
  pl = new Map<string, PlRow>(); bud = new Map<string, BudgetRow>(); enr = new Map<string, EnrRow>(); cap = new Map<string, number>();
  constructor(public ds: Dataset) {
    ds.pl.forEach((r) => this.pl.set(`${r.campusId}|${r.ym}`, r));
    ds.budget.forEach((r) => this.bud.set(`${r.campusId}|${r.ym}`, r));
    ds.enr.forEach((r) => this.enr.set(`${r.campusId}|${r.ym}`, r));
    ds.campuses.forEach((c) => this.cap.set(c.id, Math.round(c.weight * 400)));
  }
}
const cache = new WeakMap<Dataset, Index>();
export const indexOf = (ds: Dataset) => { let i = cache.get(ds); if (!i) { i = new Index(ds); cache.set(ds, i); } return i; };

export const prevYm = (ym: string) => ymOfIndex(indexOfYm(ym) - 1);
export const yearAgo = (ym: string) => ymOfIndex(indexOfYm(ym) - 12);
export const ytdMonths = (ym: string, ds: Dataset) =>
  ds.actualMonths.filter((m) => m.slice(0, 4) === ym.slice(0, 4) && m <= ym);

/** 캠퍼스 집합 × 기간(여러 달) 집계. 단일 월이면 월 KPI, 여러 달이면 YTD */
export function aggKpi(ds: Dataset, campusIds: string[], months: string[]): Kpi | null {
  const ix = indexOf(ds);
  let revenue = 0, budget = 0, hasBud = false, direct = 0, alloc = 0, inst = 0, tuition = 0;
  let opBud = 0, avgSum = 0;
  let found = false;
  for (const ym of months) for (const id of campusIds) {
    const p = ix.pl.get(`${id}|${ym}`); if (!p) continue;
    found = true;
    revenue += p.revenue; direct += p.direct; alloc += p.alloc; inst += p.instructor; tuition += p.tuition;
    const b = ix.bud.get(`${id}|${ym}`);
    if (b) { hasBud = true; budget += b.revenue; opBud += b.revenue - b.direct - b.alloc; }
    const e = ix.enr.get(`${id}|${ym}`), pe = ix.enr.get(`${id}|${prevYm(ym)}`);
    if (e) avgSum += pe ? (e.end + pe.end) / 2 : e.end;
  }
  if (!found) return null;
  const last = months[months.length - 1];
  let end = 0, prev = 0, nw = 0, wd = 0, cap = 0, hasPrev = false;
  let periodNew = 0, periodWd = 0;
  for (const ym of months) for (const id of campusIds) {
    const e = ix.enr.get(`${id}|${ym}`); if (!e) continue;
    periodNew += e.newStudents; periodWd += e.withdrawals;
  }
  for (const id of campusIds) {
    const e = ix.enr.get(`${id}|${last}`); if (!e) continue;
    end += e.end; nw += e.newStudents; wd += e.withdrawals;
    cap += ix.cap.get(id) ?? 0;
    const pe = ix.enr.get(`${id}|${prevYm(last)}`);
    if (pe) { prev += pe.end; hasPrev = true; }
  }
  const op = revenue - direct - alloc;
  const useNew = months.length === 1 ? nw : periodNew;
  const useWd = months.length === 1 ? wd : periodWd;
  return {
    revenue, revenueBudget: hasBud ? budget : null, revenueVariance: hasBud ? revenue - budget : null, achievement: hasBud ? div(revenue, budget) : null,
    direct, alloc, contribution: revenue - direct, contributionMargin: div(revenue - direct, revenue),
    op, opBudget: hasBud ? opBud : null, opMargin: div(op, revenue),
    instructor: inst, instructorRatio: div(inst, revenue),
    studentsEnd: end, studentsPrev: hasPrev ? prev : null, newStudents: useNew, withdrawals: useWd, netStudents: useNew - useWd,
    capacity: cap, utilization: div(end, cap),
    withdrawalRate: months.length === 1 && hasPrev ? div(wd, prev) : null,
    arpu: div(revenue, avgSum), tuitionArpu: div(tuition, avgSum),
  };
}

export const allCampusIds = (ds: Dataset) => ds.campuses.map((c) => c.id);
export const brandKpi = (ds: Dataset, ym: string, ytd: boolean) =>
  aggKpi(ds, allCampusIds(ds), ytd ? ytdMonths(ym, ds) : [ym]);
export const campusKpi = (ds: Dataset, id: string, ym: string, ytd: boolean) =>
  aggKpi(ds, [id], ytd ? ytdMonths(ym, ds) : [ym]);

/** 캠퍼스 KPI를 합쳐 선택 집합의 브랜드 KPI를 만든다 (화면 필터용). 산식은 aggKpi와 같다. */
export function combineKpi(parts: Kpi[]): Kpi | null {
  if (!parts.length) return null;
  const add = (f: (k: Kpi) => number) => parts.reduce((s, k) => s + f(k), 0);
  const addN = (f: (k: Kpi) => number | null) => {
    let s = 0, any = false;
    for (const k of parts) { const v = f(k); if (v != null) { s += v; any = true; } }
    return any ? s : null;
  };
  const revenue = add((k) => k.revenue);
  const budget = addN((k) => k.revenueBudget);
  const direct = add((k) => k.direct);
  const alloc = add((k) => k.alloc);
  const op = add((k) => k.op);
  const avg = parts.reduce((s, k) => s + (k.arpu ? k.revenue / k.arpu : 0), 0);
  const tuition = parts.reduce((s, k) => s + (k.tuitionArpu && k.arpu ? k.tuitionArpu * (k.revenue / k.arpu) : 0), 0);
  const prev = addN((k) => k.studentsPrev);
  const nw = add((k) => k.newStudents);
  const wd = add((k) => k.withdrawals);
  const end = add((k) => k.studentsEnd);
  const cap = add((k) => k.capacity);
  const month = parts.every((k) => k.withdrawalRate != null);
  return {
    revenue, revenueBudget: budget, revenueVariance: budget != null ? revenue - budget : null, achievement: budget ? revenue / budget : null,
    direct, alloc, contribution: revenue - direct, contributionMargin: div(revenue - direct, revenue),
    op, opBudget: addN((k) => k.opBudget), opMargin: div(op, revenue),
    instructor: add((k) => k.instructor), instructorRatio: div(add((k) => k.instructor), revenue),
    studentsEnd: end, studentsPrev: prev, newStudents: nw, withdrawals: wd, netStudents: nw - wd,
    capacity: cap, utilization: div(end, cap),
    withdrawalRate: month && prev ? div(wd, prev) : null,
    arpu: div(revenue, avg), tuitionArpu: div(tuition, avg),
  };
}

/** 전년 동월 대비 (2026년 월만 가능) */
export function yoy(ds: Dataset, ids: string[], ym: string) {
  const cur = aggKpi(ds, ids, [ym]); const old = aggKpi(ds, ids, [yearAgo(ym)]);
  if (!cur || !old) return null;
  return { revenuePct: cur.revenue / old.revenue - 1, studentsDelta: cur.studentsEnd - old.studentsEnd, studentsPct: cur.studentsEnd / old.studentsEnd - 1 };
}
