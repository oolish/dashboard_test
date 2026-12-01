// KPI 계산 단일 출처. docs/KPI_RULES.md §1
import { Dataset, PlRow, BudgetRow, EnrRow, indexOfYm, ymOfIndex } from "@/lib/seed/generate";

export interface Kpi {
  revenue: number; revenueBudget: number | null; achievement: number | null;
  direct: number; alloc: number; contribution: number; contributionMargin: number | null;
  op: number; opBudget: number | null; opMargin: number | null;
  instructor: number; instructorRatio: number | null;
  studentsEnd: number; studentsPrev: number | null; newStudents: number; withdrawals: number;
  withdrawalRate: number | null; arpu: number | null; tuitionArpu: number | null;
}

const div = (a: number, b: number) => (b ? a / b : null);

export class Index {
  pl = new Map<string, PlRow>(); bud = new Map<string, BudgetRow>(); enr = new Map<string, EnrRow>();
  constructor(public ds: Dataset) {
    ds.pl.forEach((r) => this.pl.set(`${r.campusId}|${r.ym}`, r));
    ds.budget.forEach((r) => this.bud.set(`${r.campusId}|${r.ym}`, r));
    ds.enr.forEach((r) => this.enr.set(`${r.campusId}|${r.ym}`, r));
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
  let end = 0, prev = 0, nw = 0, wd = 0, hasPrev = false;
  for (const id of campusIds) {
    const e = ix.enr.get(`${id}|${last}`); if (!e) continue;
    end += e.end; nw += e.newStudents; wd += e.withdrawals;
    const pe = ix.enr.get(`${id}|${prevYm(last)}`);
    if (pe) { prev += pe.end; hasPrev = true; }
  }
  const op = revenue - direct - alloc;
  return {
    revenue, revenueBudget: hasBud ? budget : null, achievement: hasBud ? div(revenue, budget) : null,
    direct, alloc, contribution: revenue - direct, contributionMargin: div(revenue - direct, revenue),
    op, opBudget: hasBud ? opBud : null, opMargin: div(op, revenue),
    instructor: inst, instructorRatio: div(inst, revenue),
    studentsEnd: end, studentsPrev: hasPrev ? prev : null, newStudents: nw, withdrawals: wd,
    withdrawalRate: months.length === 1 && hasPrev ? div(wd, prev) : null,
    arpu: div(revenue, avgSum), tuitionArpu: div(tuition, avgSum),
  };
}

export const allCampusIds = (ds: Dataset) => ds.campuses.map((c) => c.id);
export const brandKpi = (ds: Dataset, ym: string, ytd: boolean) =>
  aggKpi(ds, allCampusIds(ds), ytd ? ytdMonths(ym, ds) : [ym]);
export const campusKpi = (ds: Dataset, id: string, ym: string, ytd: boolean) =>
  aggKpi(ds, [id], ytd ? ytdMonths(ym, ds) : [ym]);

/** 전년 동월 대비 (2026년 월만 가능) */
export function yoy(ds: Dataset, ids: string[], ym: string) {
  const cur = aggKpi(ds, ids, [ym]); const old = aggKpi(ds, ids, [yearAgo(ym)]);
  if (!cur || !old) return null;
  return { revenuePct: cur.revenue / old.revenue - 1, studentsDelta: cur.studentsEnd - old.studentsEnd, studentsPct: cur.studentsEnd / old.studentsEnd - 1 };
}
