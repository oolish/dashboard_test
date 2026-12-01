"use client";
import { memo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from "recharts";

const NAVY = "#14284b";
const tip = { contentStyle: { fontSize: 12, borderRadius: 6, borderColor: "#cbd5e1" } };

export const Spark = memo(function Spark({ data, color = NAVY }: { data: number[]; color?: string }) {
  return (
    <div className="h-8 w-full">
      <ResponsiveContainer><LineChart data={data.map((v, i) => ({ i, v }))}><Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    </div>
  );
});

export const RevenueCombo = memo(function RevenueCombo({ data, activeYm, onYm }: {
  data: { ym: string; actual?: number; budget?: number; prior?: number }[];
  activeYm?: string;
  onYm?: (ym: string) => void;
}) {
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <ComposedChart data={data} onClick={(s) => { const ym = (s as { activePayload?: { payload?: { ym?: string } }[] } | null)?.activePayload?.[0]?.payload?.ym; if (ym && onYm) onYm(ym); }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="ym" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(2)} />
          <YAxis tick={{ fontSize: 11 }} domain={[0, "auto"]} unit="억" />
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(2)}억` : v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="actual" name="실적" cursor={onYm ? "pointer" : undefined} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.ym} fill={d.ym === activeYm ? "#0f1c36" : NAVY} fillOpacity={activeYm && d.ym !== activeYm ? 0.4 : 1} />)}
          </Bar>
          <Line dataKey="budget" name="매출 목표" stroke="#d97706" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="prior" name="전년" stroke="#64748b" strokeDasharray="5 4" dot={false} connectNulls={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
});

export type CampusBarItem = { id: string; name: string; v: number; sub?: string };

/** 캠퍼스 가로 막대 (목표 달성률 % / 목표 대비 차이 백만원 / 순증 명 / 가동률 % 전환용) */
export const CampusRankBars = memo(function CampusRankBars({ data, mode, selected, onSelect }: {
  data: CampusBarItem[];
  mode: "ach" | "var" | "net" | "util";
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const cfg = {
    ach: { domain: [80, 120] as [number, number], unit: "%", ref: 100, label: "목표 달성률", fmt: (v: number) => `${v.toFixed(1)}%`, color: (v: number) => (v >= 100 ? "#16a34a" : v >= 95 ? "#ca8a04" : "#dc2626") },
    var: { domain: ["auto", "auto"] as ["auto", "auto"], unit: "백만", ref: 0, label: "목표 대비 차이", fmt: (v: number) => `${v >= 0 ? "+" : ""}${Math.round(v).toLocaleString("ko-KR")}백만`, color: (v: number) => (v >= 0 ? "#16a34a" : "#dc2626") },
    net: { domain: ["auto", "auto"] as ["auto", "auto"], unit: "명", ref: 0, label: "재원생 순증", fmt: (v: number) => `${v >= 0 ? "+" : ""}${Math.round(v)}명`, color: (v: number) => (v > 0 ? "#16a34a" : v < 0 ? "#dc2626" : "#64748b") },
    util: { domain: [0, 115] as [number, number], unit: "%", ref: 90, label: "정원 가동률", fmt: (v: number) => `${v.toFixed(1)}%`, color: (v: number) => (v >= 90 ? "#2563eb" : v >= 70 ? "#16a34a" : "#d97706") },
  }[mode];
  return (
    <div style={{ height: Math.max(260, data.length * 22) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 36, right: 12 }}
          onMouseLeave={() => setHovered(null)}
          onClick={(s) => {
            const id = (s as { activePayload?: { payload?: { id?: string } }[] } | null)?.activePayload?.[0]?.payload?.id;
            if (id && onSelect) onSelect(id);
          }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={cfg.domain} tick={{ fontSize: 11 }} unit={cfg.unit} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={92} interval={0} />
          <Tooltip {...tip} formatter={(v, _n, item) => {
            const sub = (item?.payload as CampusBarItem | undefined)?.sub;
            return [typeof v === "number" ? `${cfg.fmt(v)}${sub ? ` (${sub})` : ""}` : v, cfg.label];
          }} />
          <ReferenceLine x={cfg.ref} stroke="#334155" strokeDasharray={mode === "util" ? "4 3" : undefined} />
          <Bar dataKey="v" name={cfg.label} cursor={onSelect ? "pointer" : undefined} isAnimationActive={false}
            onMouseEnter={(d) => { const id = (d as unknown as { id?: string })?.id; if (id) setHovered(id); }}>
            {data.map((d, i) => {
              const active = selected === d.id || hovered === d.id;
              const dim = (selected && d.id !== selected) || (!selected && hovered && d.id !== hovered);
              return <Cell key={i} fill={cfg.color(d.v)} fillOpacity={dim ? 0.25 : 1} stroke={active ? NAVY : undefined} strokeWidth={active ? 1.5 : 0} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export type ScatterPoint = { id: string; name: string; x: number; y: number; rev: number; isNew: boolean };

export const QuadrantScatter = memo(function QuadrantScatter({ data, xLabel, yLabel, xRef, yRef, selected, onSelect }: {
  data: ScatterPoint[];
  xLabel: string; yLabel: string; xRef: number; yRef: number;
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <ScatterChart margin={{ left: 8, right: 12, top: 8, bottom: 4 }} onMouseLeave={() => setHovered(null)}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="x" name={xLabel} unit="%" tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
          <YAxis type="number" dataKey="y" name={yLabel} unit="%" tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
          <ZAxis type="number" dataKey="rev" range={[45, 300]} />
          <ReferenceLine x={xRef} stroke="#334155" />
          <ReferenceLine y={yRef} stroke="#94a3b8" />
          <Tooltip {...tip} cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => {
            const p = payload?.[0]?.payload as ScatterPoint | undefined;
            if (!active || !p) return null;
            return (
              <div className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs shadow-sm">
                <div className="font-bold text-navy">{p.name}{p.isNew ? " · 램프업" : ""}</div>
                <div>{xLabel}: <b>{p.x.toFixed(1)}%</b></div>
                <div>{yLabel}: <b>{p.y.toFixed(1)}%</b></div>
                <div>매출: <b>{p.rev.toFixed(2)}억</b></div>
              </div>
            );
          }} />
          <Scatter data={data} cursor="pointer" isAnimationActive={false}
            onMouseEnter={(p) => { const id = (p as { id?: string }).id; if (id) setHovered(id); }}
            onClick={(p) => { const id = (p as { id?: string }).id; if (id && onSelect) onSelect(id); }}>
            {data.map((d) => {
              const active = d.id === selected || d.id === hovered;
              const dim = (selected && d.id !== selected) || (!selected && hovered && d.id !== hovered);
              const fill = d.isNew ? "#64748b" : d.y < 0 ? "#dc2626" : d.x < 95 ? "#d97706" : "#2563eb";
              return <Cell key={d.id} fill={active ? NAVY : fill} fillOpacity={dim ? 0.22 : 0.88} stroke={active ? "#0f172a" : undefined} strokeWidth={active ? 2 : 0} />;
            })}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
});

export const Bridge = memo(function Bridge({ prev, nw, wd, end }: { prev: number; nw: number; wd: number; end: number }) {
  const data = [
    { name: "전월말", base: 0, v: prev, c: NAVY },
    { name: "+신규", base: prev, v: nw, c: "#16a34a" },
    { name: "−퇴원", base: prev + nw - wd, v: wd, c: "#dc2626" },
    { name: "당월말", base: 0, v: end, c: NAVY },
  ];
  const min = Math.max(0, Math.floor((Math.min(prev, end) * 0.9) / 50) * 50);
  return (
    <div className="h-60">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis domain={[min, "auto"]} tick={{ fontSize: 11 }} allowDataOverflow />
          <Tooltip {...tip} formatter={(v, name) => (name === "base" ? [null, null] : [`${Number(v).toLocaleString("ko-KR")}명`, "인원"])} />
          <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="v" stackId="a" name="명" isAnimationActive={false}>{data.map((d, i) => <Cell key={i} fill={d.c} />)}</Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export const Trend = memo(function Trend({ data, unit, color = NAVY }: { data: { ym: string; v: number }[]; unit: string; color?: string }) {
  return (
    <div className="h-44">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="ym" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(2)} />
          <YAxis tick={{ fontSize: 11 }} domain={["auto", "auto"]} />
          <Tooltip {...tip} formatter={(v) => `${v}${unit}`} />
          <Line dataKey="v" stroke={color} strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

export const ProgramStack = memo(function ProgramStack({ data, keys, colors }: { data: Record<string, number | string>[]; keys: string[]; colors: string[] }) {
  return (
    <div className="h-80">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="ym" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(2)} />
          <YAxis tick={{ fontSize: 11 }} unit="억" />
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(1)}억` : v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {keys.map((k, i) => <Bar key={k} dataKey={k} stackId="p" fill={colors[i]} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});
