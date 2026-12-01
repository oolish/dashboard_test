"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/login/actions";

const TABS = [["/", "요약"], ["/campus", "캠퍼스"], ["/program", "프로그램"], ["/validation", "데이터 검증"], ["/report", "AI 보고서"]];

function HeaderInner({ months, defaultYm, mode: dataMode }: { months: string[]; defaultYm: string; mode: string }) {
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const ym = sp.get("ym") ?? defaultYm; const mode = sp.get("mode") ?? "month";
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp.toString()); n.set(k, v); router.push(`${path}?${n.toString()}`); };
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-5 py-3">
      <div className="text-base font-bold text-navy">CMS영재관 경영관리 <span className="font-medium text-slate-400">(Demo)</span></div>
      <select value={ym} onChange={(e) => set("ym", e.target.value)} className="ml-4 rounded border border-slate-300 px-2 py-1 text-sm">
        {months.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <div className="flex overflow-hidden rounded border border-slate-300 text-sm">
        {[["month", "월"], ["ytd", "YTD"]].map(([v, l]) => (
          <button key={v} onClick={() => set("mode", v)} className={`px-3 py-1 ${mode === v ? "bg-navy text-white" : "bg-white text-slate-600"}`}>{l}</button>
        ))}
      </div>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800" title="캠퍼스 단위 데이터는 모두 가상입니다. 브랜드 합계는 공시·보도 수치에 맞춰 보정했습니다.">가상 데이터</span>
      <span className="ml-auto text-xs text-slate-400">{dataMode === "supabase" ? "Supabase 연결" : dataMode === "public" ? "Supabase 연결 · 공개 열람" : "로컬 모드 · Supabase 미연결 (메모리 데이터)"}</span>
      {dataMode === "supabase" && <form action={logout}><button className="rounded border border-slate-300 px-3 py-1 text-xs text-slate-600">로그아웃</button></form>}
    </header>
  );
}
function NavInner({ defaultYm }: { defaultYm: string }) {
  const sp = useSearchParams(); const path = usePathname();
  const qs = `?ym=${sp.get("ym") ?? defaultYm}&mode=${sp.get("mode") ?? "month"}`;
  return (
    <nav className="w-40 shrink-0 border-r border-slate-200 bg-slate-50 p-3 text-sm">
      {TABS.map(([href, label]) => (
        <Link key={href} href={`${href}${qs}`} className={`mb-1 block rounded px-3 py-2 ${path === href ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-200"}`}>{label}</Link>
      ))}
    </nav>
  );
}
export const Header = (p: { months: string[]; defaultYm: string; mode: string }) => <Suspense fallback={null}><HeaderInner {...p} /></Suspense>;
export const Nav = (p: { defaultYm: string }) => <Suspense fallback={null}><NavInner {...p} /></Suspense>;
