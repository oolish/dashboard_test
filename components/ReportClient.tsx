"use client";
import { useEffect, useState } from "react";

interface R { id: string; ym: string; content_md: string; model: string; numbers_verified: boolean; created_at: string }

function Md({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
  return (
    <div className="space-y-1 text-sm leading-relaxed">
      {text.split("\n").map((l, i) =>
        l.startsWith("## ") ? <h3 key={i} className="mt-4 text-base font-bold text-navy">{l.slice(3)}</h3>
        : l.startsWith("> ") ? <p key={i} className="rounded bg-amber-50 p-2 text-amber-800">{inline(l.slice(2))}</p>
        : l.startsWith("- ") ? <li key={i} className="ml-5 list-disc">{inline(l.slice(2))}</li>
        : l.trim() ? <p key={i}>{inline(l)}</p> : null)}
    </div>
  );
}

export function ReportClient({ ym }: { ym: string }) {
  const [cur, setCur] = useState<R | null>(null); const [hist, setHist] = useState<R[]>([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null); const [note, setNote] = useState("");
  const load = () => fetch("/api/report").then((r) => r.json()).then((d) => setHist(d.reports));
  useEffect(() => { load(); }, []);
  const gen = async () => {
    setBusy(true); setErr(null); setNote("");
    const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ym }) });
    const d = await res.json(); setBusy(false);
    if (!res.ok) { setErr(d.error); setCur(null); } else { setCur(d.report); if (d.cached) setNote("10분 이내 생성된 같은 월 보고서를 재사용했습니다."); }
    load();
  };
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="card xl:col-span-2">
        <div className="mb-3 flex items-center gap-3">
          <button onClick={gen} disabled={busy} className="rounded bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "생성 중…" : `${ym} 보고서 생성`}</button>
          {cur && <button onClick={() => navigator.clipboard.writeText(cur.content_md)} className="rounded border border-slate-300 px-3 py-2 text-sm">복사</button>}
          {cur && <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">숫자 검증 통과</span>}
          {cur && <span className="text-xs text-slate-400">{cur.model}</span>}
        </div>
        {err && <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{err}</div>}
        {note && <div className="mb-2 text-xs text-slate-500">{note}</div>}
        {cur ? <Md text={cur.content_md} /> : !err && <div className="text-sm text-slate-500">월을 선택하고 버튼을 누르면 초안을 생성합니다. 숫자는 서버가 계산하고, 출력 숫자는 입력과 대조합니다.</div>}
      </div>
      <div className="card">
        <div className="mb-2 text-sm font-semibold">생성 이력 (이 서버 실행 중에만 유지)</div>
        <ul className="space-y-1 text-sm">
          {hist.length === 0 && <li className="text-slate-500">이력 없음</li>}
          {hist.map((h) => (
            <li key={h.id}><button onClick={() => h.numbers_verified && setCur(h)} className="w-full rounded border border-slate-200 px-2 py-1 text-left hover:bg-slate-50">
              {h.ym} · {new Date(h.created_at).toLocaleTimeString("ko-KR")} <span className={h.numbers_verified ? "text-green-700" : "text-red-600"}>{h.numbers_verified ? "검증 통과" : "검증 실패"}</span></button></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
