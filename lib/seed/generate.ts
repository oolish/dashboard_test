// 가상 데이터 생성기. docs/DATA_SPEC.md 구현. 시드 고정(20261201)으로 항상 같은 결과.
export const SEED = 20261201;
export const EOK = 100_000_000;

export const SEASON = [1.08, 1.02, 1.0, 0.97, 0.96, 0.95, 1.04, 1.06, 0.98, 0.97, 0.98, 1.01];
export const QUARTER_REV_EOK: Record<string, number> = {
  "2025Q1": 132, "2025Q2": 130, "2025Q3": 140, "2025Q4": 142,
  "2026Q1": 152, "2026Q2": 149, "2026Q3": 159, "2026Q4": 159,
};
export const STUDENT_ANCHORS = { open: 6650, "2025-09": 7178, "2026-09": 7943 };

export interface CampusDef {
  id: string; name: string; region: string; weight: number; gangnam: boolean; open: string; isNew: boolean;
  g: number; f: number; instDev: number; baseWd: number;
}
export interface PlRow {
  campusId: string; ym: string;
  revenue: number; tuition: number; material: number; other: number;
  instructor: number; staff: number; rent: number; depr: number; materialCost: number; ad: number; fee: number; otherCost: number;
  direct: number; alloc: number;
}
export interface BudgetRow { campusId: string; ym: string; revenue: number; direct: number; alloc: number; }
export interface EnrRow { campusId: string; ym: string; end: number; newStudents: number; withdrawals: number; }
export interface ProgRow { campusId: string; ym: string; programId: string; seats: number; revenue: number; }
export interface Dataset {
  campuses: CampusDef[]; months: string[]; actualMonths: string[]; budgetMonths: string[];
  pl: PlRow[]; budget: BudgetRow[]; enr: EnrRow[]; prog: ProgRow[];
  brandRevenueTarget: Record<string, number>; brandStudentsPath: Record<string, number>;
}

export const PROGRAMS = [
  { id: "SCI_HS", name: "과학고 대비반", fee: 1_050_000, share: 0.15 },
  { id: "GIFTED", name: "영재원 대비반", fee: 700_000, share: 0.25 },
  { id: "REGULAR", name: "정규 심화반", fee: 520_000, share: 0.35 },
  { id: "CLIMATH", name: "클라이매쓰(고등)", fee: 600_000, share: 0.10 },
  { id: "NAESIN", name: "내신 특강", fee: 200_000, share: 0.15 },
];

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ymOfIndex = (m: number) => {
  const total = 2024 * 12 + 11 + m; // m=0 -> 2024-12
  const y = Math.floor(total / 12), mo = (total % 12) + 1;
  return `${y}-${String(mo).padStart(2, "0")}`;
};
export const indexOfYm = (ym: string) => {
  const [y, mo] = ym.split("-").map(Number);
  return y * 12 + (mo - 1) - (2024 * 12 + 11);
};
export const monthOf = (ym: string) => Number(ym.slice(5, 7));

const LAST_ACTUAL = 22; // 2026-10
const LAST_BUDGET = 24; // 2026-12
const OPEN_WIRYE = 15; // 2026-03
const AUG26 = 20;

const CAMPUS_TABLE: [string, string, string, number, boolean][] = [
  ["DAECHI_A", "대치A", "서울", 1.8, true], ["DAECHI_B", "대치B", "서울", 1.7, true],
  ["DAECHI_CM", "대치 클라이매쓰", "서울", 0.8, true], ["MOKDONG_A", "목동A", "서울", 1.7, false],
  ["MOKDONG_B", "목동B", "서울", 1.1, false], ["MOKDONG_CM", "목동 클라이매쓰", "서울", 0.7, false],
  ["JUNGGYE_A", "중계A", "서울", 1.2, false], ["JUNGGYE_B", "중계B", "서울", 1.0, false],
  ["GWANAK", "관악", "서울", 1.0, false], ["SEOCHO", "서초", "서울", 1.1, true],
  ["MAPO", "마포", "서울", 1.0, false], ["APGUJEONG", "압구정", "서울", 0.9, true],
  ["GANGDONG", "강동", "서울", 0.8, false], ["PYEONGCHON", "평촌", "경기", 1.1, false],
  ["ILSAN", "일산", "경기", 0.9, false], ["BUNDANG", "분당", "경기", 1.5, false],
  ["SUNAE", "수내", "경기", 0.8, false], ["BUCHEON", "부천", "경기", 0.9, false],
  ["SONGDO_A", "송도A", "인천", 0.8, false], ["SONGDO_B", "송도B", "인천", 0.7, false],
];

/** 최대 잔여법으로 total을 weights 비율대로 정수 배분 */
function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sum);
  const base = raw.map(Math.floor);
  let rest = total - base.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; rest > 0; k++, rest--) base[order[k % order.length].i]++;
  return base;
}

export function generate(): Dataset {
  const rnd = mulberry32(SEED);
  const u = (a: number, b: number) => a + (b - a) * rnd();

  // ---- 캠퍼스 마스터 (고정 편차) ----
  const campuses: CampusDef[] = CAMPUS_TABLE.map(([id, nm, region, weight, gangnam]) => ({
    id, name: `${nm}캠퍼스(가상)`, region, weight, gangnam, open: "2020-01-01", isNew: false,
    g: u(-0.015, 0.015), f: u(0.95, 1.05), instDev: u(-0.01, 0.01), baseWd: u(0.025, 0.035),
  }));
  campuses.push({
    id: "WIRYE", name: "위례캠퍼스(가상)", region: "경기", weight: 0.9, gangnam: false, open: "2026-03-01", isNew: true,
    g: 0, f: 1.0, instDev: 0, baseWd: 0.025,
  });
  const existing = campuses.filter((c) => !c.isNew);
  const wirye = campuses.find((c) => c.id === "WIRYE")!;

  // ---- 브랜드 월 매출 목표 ----
  const brandRev: Record<string, number> = {};
  for (const q of Object.keys(QUARTER_REV_EOK)) {
    const y = Number(q.slice(0, 4)), qi = Number(q.slice(5));
    const ms = [0, 1, 2].map((k) => (qi - 1) * 3 + k);
    const idx = ms.map((m) => SEASON[m]);
    const s = idx.reduce((a, b) => a + b, 0);
    const vals = idx.map((v) => Math.round((QUARTER_REV_EOK[q] * EOK * v) / s));
    const diff = QUARTER_REV_EOK[q] * EOK - vals.reduce((a, b) => a + b, 0);
    vals[idx.indexOf(Math.max(...idx))] += diff;
    ms.forEach((m, k) => (brandRev[`${y}-${String(m + 1).padStart(2, "0")}`] = vals[k]));
  }

  // ---- 브랜드 재원생 경로 ----
  const gw = (m: number) => {
    const mo = monthOf(ymOfIndex(m));
    return mo === 3 || mo === 9 ? 1.6 : mo === 6 || mo === 12 ? 0.6 : 1.0;
  };
  const cum: number[] = [0];
  for (let m = 1; m <= LAST_ACTUAL; m++) cum[m] = cum[m - 1] + gw(m);
  const path: number[] = [];
  const seg = (a: number, b: number, va: number, vb: number) => {
    for (let m = a; m <= b; m++) path[m] = Math.round(va * Math.pow(vb / va, (cum[m] - cum[a]) / (cum[b] - cum[a])));
  };
  seg(0, 9, STUDENT_ANCHORS.open, STUDENT_ANCHORS["2025-09"]);
  seg(9, 21, STUDENT_ANCHORS["2025-09"], STUDENT_ANCHORS["2026-09"]);
  const rate2 = Math.log(STUDENT_ANCHORS["2026-09"] / STUDENT_ANCHORS["2025-09"]) / (cum[21] - cum[9]);
  path[22] = Math.round(STUDENT_ANCHORS["2026-09"] * Math.exp(rate2 * gw(22)));
  const brandPath: Record<string, number> = {};
  path.forEach((v, m) => (brandPath[ymOfIndex(m)] = v));

  // ---- 재원생 (campus × month) ----
  const wiryePlan: Record<number, number> = {};
  for (let m = OPEN_WIRYE; m <= LAST_BUDGET; m++) {
    wiryePlan[m] = m <= AUG26 ? 60 + (m - OPEN_WIRYE) * 44 : 280 + (m - AUG26) * 15;
  }
  const endOf: Record<string, number[]> = {};
  const newOf: Record<string, number[]> = {};
  const wdOf: Record<string, number[]> = {};
  for (const c of campuses) { endOf[c.id] = []; newOf[c.id] = []; wdOf[c.id] = []; }
  const wdRate = (c: CampusDef) => {
    const mo = (m: number) => monthOf(ymOfIndex(m));
    return (m: number) => {
      let r = c.baseWd + u(-0.002, 0.002);
      if (mo(m) === 6 || mo(m) === 12) r += 0.004;
      if (mo(m) === 3 || mo(m) === 9) r -= 0.002;
      return Math.min(r, 0.037);
    };
  };
  const rateFn = Object.fromEntries(campuses.map((c) => [c.id, wdRate(c)]));
  const rawShare = (c: CampusDef, m: number) => c.weight * (1 + (c.g * m) / 12);
  const JA = "JUNGGYE_A";
  const A_RATES: Record<number, number> = { 20: 0.06, 21: 0.07, 22: 0.08 };

  // m = 0: 기초
  {
    const alloc = allocate(path[0], existing.map((c) => rawShare(c, 0)));
    existing.forEach((c, i) => { endOf[c.id][0] = alloc[i]; newOf[c.id][0] = 0; wdOf[c.id][0] = 0; });
  }
  for (let m = 1; m <= LAST_ACTUAL; m++) {
    const w = m >= OPEN_WIRYE ? wiryePlan[m] : 0;
    if (w > 0) {
      const prev = endOf.WIRYE[m - 1] ?? 0;
      const wd = Math.round(0.025 * prev);
      endOf.WIRYE[m] = w; wdOf.WIRYE[m] = wd; newOf.WIRYE[m] = w - prev + wd;
    }
    const target = path[m] - w;
    let flow: { i: number; end: number } | null = null;
    if (m >= AUG26) {
      const prev = endOf[JA][m - 1];
      const wd = Math.round(A_RATES[m] * prev);
      const nw = Math.round(0.035 * prev);
      flow = { i: existing.findIndex((c) => c.id === JA), end: prev - wd + nw };
      endOf[JA][m] = flow.end; wdOf[JA][m] = wd; newOf[JA][m] = nw;
    }
    const rest = existing.filter((c) => !(flow && c.id === JA));
    const restTarget = target - (flow ? flow.end : 0);
    const alloc = allocate(restTarget, rest.map((c) => rawShare(c, m)));
    rest.forEach((c, i) => {
      endOf[c.id][m] = alloc[i];
      const prev = endOf[c.id][m - 1];
      const wd = Math.round(rateFn[c.id](m) * prev);
      wdOf[c.id][m] = wd; newOf[c.id][m] = alloc[i] - prev + wd;
    });
  }

  // ---- 매출 ----
  const avgStu = (c: CampusDef, m: number) => {
    const e = endOf[c.id][m];
    const p = endOf[c.id][m - 1];
    return p === undefined || p === 0 ? e : (e + p) / 2;
  };
  const dMult = (c: CampusDef, m: number) => (c.id === "DAECHI_A" && (m === 19 || m === 20) ? 1.15 : 1);
  const isFixed = (c: CampusDef, m: number) =>
    c.isNew || (c.id === JA && m >= AUG26) || dMult(c, m) !== 1;
  const arpuBase: Record<number, number> = {};
  const revOf: Record<string, number[]> = {};
  for (const c of campuses) revOf[c.id] = [];
  for (let m = 1; m <= LAST_ACTUAL; m++) {
    const ym = ymOfIndex(m);
    const active = campuses.filter((c) => endOf[c.id][m] !== undefined);
    const noise = Object.fromEntries(active.map((c) => [c.id, 1 + u(-0.007, 0.007)]));
    const raw = (c: CampusDef) => avgStu(c, m) * c.f * noise[c.id];
    const ab = brandRev[ym] / active.reduce((s, c) => s + raw(c), 0);
    arpuBase[m] = ab;
    const fixed = active.filter((c) => isFixed(c, m));
    const norm = active.filter((c) => !isFixed(c, m));
    let fixedSum = 0;
    fixed.forEach((c) => { const v = Math.round(raw(c) * ab * dMult(c, m)); revOf[c.id][m] = v; fixedSum += v; });
    const scale = (brandRev[ym] - fixedSum) / norm.reduce((s, c) => s + raw(c) * ab, 0);
    let normSum = 0;
    norm.forEach((c) => { const v = Math.round(raw(c) * ab * scale); revOf[c.id][m] = v; normSum += v; });
    const resid = brandRev[ym] - fixedSum - normSum;
    const big = norm.reduce((a, c) => (revOf[c.id][m] > revOf[a.id][m] ? c : a), norm[0]);
    revOf[big.id][m] += resid;
  }
  for (let m = LAST_ACTUAL + 1; m <= LAST_BUDGET; m++) arpuBase[m] = arpuBase[m - 12] * 1.03;

  // ---- 비용 ----
  const adRatio = (m: number) => { const mo = monthOf(ymOfIndex(m)); return 0.03 * (mo === 3 || mo === 9 ? 1.3 : 0.94); };
  const baseRatios = (c: CampusDef, m: number) => ({
    instructor: 0.3 + c.instDev, staff: 0.12, rent: c.gangnam ? 0.13 : 0.115, depr: 0.07,
    materialCost: 0.06, ad: adRatio(m), fee: 0.1, otherCost: 0.05,
  });
  const FIXED_WIRYE = { rent: 50_000_000, staff: 30_000_000, depr: 15_000_000 };
  const pl: PlRow[] = [];
  const plKey = new Map<string, PlRow>();
  for (let m = 1; m <= LAST_ACTUAL; m++) {
    const ym = ymOfIndex(m);
    for (const c of campuses) {
      const revenue = revOf[c.id][m];
      if (revenue === undefined) continue;
      const tuition = Math.round(revenue * 0.88), material = Math.round(revenue * 0.1);
      const r = baseRatios(c, m);
      const nz = () => u(-0.002, 0.002);
      const instRatio = c.id === "MAPO" && (m === 21 || m === 22) ? 0.38 + nz() : c.isNew ? 0.3 + nz() : r.instructor + nz();
      const cost = (x: number) => Math.round(revenue * x);
      const row: PlRow = {
        campusId: c.id, ym, revenue, tuition, material, other: revenue - tuition - material,
        instructor: cost(instRatio),
        staff: c.isNew ? FIXED_WIRYE.staff : cost(r.staff + nz()),
        rent: c.isNew ? FIXED_WIRYE.rent : cost(r.rent + nz()),
        depr: c.isNew ? FIXED_WIRYE.depr : cost(r.depr + nz()),
        materialCost: cost(r.materialCost + nz()), ad: cost(r.ad + nz()),
        fee: cost(r.fee + nz()), otherCost: cost(r.otherCost + nz()), direct: 0, alloc: cost(0.1),
      };
      row.direct = row.instructor + row.staff + row.rent + row.depr + row.materialCost + row.ad + row.fee + row.otherCost;
      pl.push(row); plKey.set(`${c.id}|${ym}`, row);
    }
  }

  // ---- 예산 ----
  const budget: BudgetRow[] = [];
  const baseDirect = (c: CampusDef, m: number) => { const r = baseRatios(c, m); return r.instructor + r.staff + r.rent + r.depr + r.materialCost + r.ad + r.fee + r.otherCost; };
  const wiryePlanRev = (m: number) => {
    const avg = m === OPEN_WIRYE ? wiryePlan[m] : (wiryePlan[m] + wiryePlan[m - 1]) / 2;
    return Math.round(avg * wirye.f * arpuBase[m]);
  };
  for (let m = 1; m <= 12; m++) {
    const ym = ymOfIndex(m);
    for (const c of existing) {
      const act = plKey.get(`${c.id}|${ym}`)!;
      const revenue = Math.round(act.revenue * (1 + u(-0.03, 0.03)));
      budget.push({ campusId: c.id, ym, revenue, direct: Math.round(revenue * baseDirect(c, m)), alloc: Math.round(revenue * 0.1) });
    }
  }
  const brand25 = (m: number) => existing.reduce((s, c) => s + plKey.get(`${c.id}|${ymOfIndex(m - 12)}`)!.revenue, 0);
  for (let m = 13; m <= LAST_BUDGET; m++) {
    const ym = ymOfIndex(m);
    const wPlan = m >= OPEN_WIRYE ? wiryePlanRev(m) : 0;
    const base25 = brand25(m);
    const g = (1.12 * base25 - wPlan) / base25 - 1; // 브랜드 예산 성장률 12%
    for (const c of existing) {
      const prior = plKey.get(`${c.id}|${ymOfIndex(m - 12)}`)!.revenue;
      const revenue = Math.round(prior * (1 + g));
      budget.push({ campusId: c.id, ym, revenue, direct: Math.round(revenue * baseDirect(c, m)), alloc: Math.round(revenue * 0.1) });
    }
    if (m >= OPEN_WIRYE) {
      const revenue = Math.round(wPlan * (1 + u(-0.02, 0.02)));
      const r = baseRatios(wirye, m);
      const direct = Math.round(95_000_000 + revenue * (0.3 + r.materialCost + r.ad + r.fee + r.otherCost));
      budget.push({ campusId: "WIRYE", ym, revenue, direct, alloc: Math.round(revenue * 0.1) });
    }
  }

  // ---- 재원생 행 ----
  const enr: EnrRow[] = [];
  for (const c of campuses) {
    for (let m = 0; m <= LAST_ACTUAL; m++) {
      if (endOf[c.id][m] === undefined) continue;
      enr.push({ campusId: c.id, ym: ymOfIndex(m), end: endOf[c.id][m], newStudents: newOf[c.id][m], withdrawals: wdOf[c.id][m] });
    }
  }

  // ---- 프로그램 ----
  const prog: ProgRow[] = [];
  for (let m = 1; m <= LAST_ACTUAL; m++) {
    const ym = ymOfIndex(m), mo = monthOf(ym);
    for (const c of campuses) {
      const row = plKey.get(`${c.id}|${ym}`);
      if (!row) continue;
      const sh = PROGRAMS.map((p) => p.share);
      if ([4, 5, 10, 11].includes(mo)) { sh[4] += 0.03; sh[2] -= 0.03; }
      if (c.id === "DAECHI_A" && (m === 19 || m === 20)) { sh[0] += 0.05; sh[2] -= 0.05; }
      const seats = allocate(endOf[c.id][m], sh);
      const wgt = seats.map((s, i) => s * PROGRAMS[i].fee);
      const wsum = wgt.reduce((a, b) => a + b, 0);
      let used = 0;
      PROGRAMS.forEach((p, i) => {
        const rev = i === PROGRAMS.length - 1 ? row.tuition - used : Math.round((row.tuition * wgt[i]) / wsum);
        used += rev;
        prog.push({ campusId: c.id, ym, programId: p.id, seats: seats[i], revenue: rev });
      });
    }
  }

  const months = Array.from({ length: LAST_BUDGET + 1 }, (_, m) => ymOfIndex(m));
  return {
    campuses, months, actualMonths: months.slice(1, LAST_ACTUAL + 1), budgetMonths: months.slice(1),
    pl, budget, enr, prog, brandRevenueTarget: brandRev, brandStudentsPath: brandPath,
  };
}
