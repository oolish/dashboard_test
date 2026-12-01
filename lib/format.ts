export const eok = (won: number | null | undefined, d = 1) => (won == null ? "-" : `${(won / 1e8).toFixed(d)}억`);
export const mil = (won: number | null | undefined) => (won == null ? "-" : `${Math.round(won / 1e6).toLocaleString("ko-KR")}백만`);
export const manwon = (won: number | null | undefined) => (won == null ? "-" : `${(won / 1e4).toFixed(1)}만원`);
export const pct = (v: number | null | undefined, d = 1) => (v == null ? "-" : `${(v * 100).toFixed(d)}%`);
export const num = (v: number | null | undefined) => (v == null ? "-" : Math.round(v).toLocaleString("ko-KR"));
export const delta = (v: number | null | undefined, d = 1) => (v == null ? "-" : `${v >= 0 ? "▲" : "▼"} ${Math.abs(v * 100).toFixed(d)}%`);
export const deltaNum = (v: number | null | undefined) => (v == null ? "-" : `${v >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(v)).toLocaleString("ko-KR")}`);
export const achColor = (v: number | null) => (v == null ? "text-slate-700" : v >= 1 ? "text-green-700" : v >= 0.95 ? "text-yellow-700" : "text-red-600");
export const sevStyle = { 심각: "bg-red-100 text-red-700", 경고: "bg-amber-100 text-amber-800", 정보: "bg-slate-100 text-slate-600" } as const;
