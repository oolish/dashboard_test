"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { usePeriod } from "@/components/Period";
import { setPageBusy } from "@/components/PageBusy";

const TABS = [["/", "요약"], ["/campus", "캠퍼스"], ["/program", "프로그램"], ["/validation", "데이터 검증"], ["/report", "AI 보고서"]];

function HeaderInner({ months, mode: dataMode }: { months: string[]; defaultYm: string; mode: string }) {
  const { ym, ytd, setYm, setYtd } = usePeriod();
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-5 py-3">
      <div className="text-base font-bold text-navy">CMS영재관 경영관리 <span className="font-medium text-slate-400">(Demo)</span></div>
      <select suppressHydrationWarning value={ym} onChange={(e) => setYm(e.target.value)} className="ml-4 rounded border border-slate-300 px-2 py-1 text-sm">
        {months.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <div className="flex overflow-hidden rounded border border-slate-300 text-sm">
        {([["month", "월"], ["ytd", "YTD"]] as const).map(([v, l]) => (
          <button key={v} onClick={() => setYtd(v === "ytd")} className={`px-3 py-1 ${(v === "ytd") === ytd ? "bg-navy text-white" : "bg-white text-slate-600"}`}>{l}</button>
        ))}
      </div>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800" title="캠퍼스 단위 데이터는 모두 가상입니다. 브랜드 합계는 공시·보도 수치에 맞춰 보정했습니다.">가상 데이터</span>
      <span className="ml-auto text-xs text-slate-400">{dataMode === "public" ? "Supabase 연결 · 공개 열람" : "로컬 모드 · 메모리 데이터"}</span>
    </header>
  );
}
function NavInner({ defaultYm: _defaultYm }: { defaultYm: string }) {
  const path = usePathname();
  const { qs } = usePeriod();
  return (
    <nav className="w-40 shrink-0 border-r border-slate-200 bg-slate-50 p-3 text-sm">
      {TABS.map(([href, label]) => (
        <Link key={href} href={`${href}?${qs}`} onClick={() => { if (path !== href) setPageBusy(true); }} className={`mb-1 block rounded px-3 py-2 ${path === href ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-200"}`}>{label}</Link>
      ))}
    </nav>
  );
}
export const Header = (p: { months: string[]; defaultYm: string; mode: string }) => <Suspense fallback={null}><HeaderInner {...p} /></Suspense>;
export const Nav = (p: { defaultYm: string }) => <Suspense fallback={null}><NavInner {...p} /></Suspense>;
