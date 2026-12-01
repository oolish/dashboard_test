"use client";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from "recharts";

const NAVY = "#14284b";
const tip = { contentStyle: { fontSize: 12 } };

export function Spark({ data, color = NAVY }: { data: number[]; color?: string }) {
  return (
    <div className="h-8 w-full">
      <ResponsiveContainer><LineChart data={data.map((v, i) => ({ i, v }))}><Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    </div>
  );
}

export function RevenueCombo({ data, activeYm, onYm }: {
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
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(1)}억` : v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="actual" name="실적" cursor={onYm ? "pointer" : undefined} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.ym} fill={d.ym === activeYm ? "#0f1c36" : NAVY} fillOpacity={activeYm && d.ym !== activeYm ? 0.35 : 1} />)}
          </Bar>
          <Line dataKey="budget" name="예산" stroke="#d97706" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="prior" name="전년" stroke="#64748b" strokeDasharray="5 4" dot={false} connectNulls={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AchievementBars({ data, selected, onSelect }: {
  data: { id?: string; name: string; v: number }[];
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  return (
    <div style={{ height: Math.max(260, data.length * 22) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 40 }} onClick={(s) => {
          const id = (s as { activePayload?: { payload?: { id?: string } }[] } | null)?.activePayload?.[0]?.payload?.id;
          if (id && onSelect) onSelect(id);
        }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={[80, 120]} tick={{ fontSize: 11 }} unit="%" />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} interval={0} />
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(1)}%` : v)} />
          <ReferenceLine x={100} stroke="#334155" />
          <Bar dataKey="v" name="달성률" cursor={onSelect ? "pointer" : undefined} isAnimationActive={false}>
            {data.map((d, i) => {
              const dim = selected && d.id !== selected;
              const fill = d.v >= 100 ? "#16a34a" : d.v >= 95 ? "#ca8a04" : "#dc2626";
              return <Cell key={i} fill={fill} fillOpacity={dim ? 0.25 : 1} stroke={d.id === selected ? NAVY : undefined} strokeWidth={d.id === selected ? 1.5 : 0} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MarginScatter({ data, selected, onSelect }: {
  data: { id: string; name: string; ach: number; margin: number; rev: number }[];
  selected?: string | null;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <ScatterChart margin={{ left: 8, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="ach" name="달성률" unit="%" tick={{ fontSize: 11 }} domain={[80, 120]} />
          <YAxis type="number" dataKey="margin" name="이익률" unit="%" tick={{ fontSize: 11 }} />
          <ZAxis type="number" dataKey="rev" range={[40, 280]} />
          <ReferenceLine x={100} stroke="#334155" />
          <ReferenceLine y={0} stroke="#94a3b8" />
          <Tooltip {...tip} cursor={{ strokeDasharray: "3 3" }} formatter={(v, n) => (typeof v === "number" ? `${v.toFixed(1)}${n === "rev" ? "억" : "%"}` : v)} />
          <Scatter data={data} onClick={(p) => { const id = (p as { id?: string }).id; if (id && onSelect) onSelect(id); }} cursor="pointer" isAnimationActive={false}>
            {data.map((d) => <Cell key={d.id} fill={d.id === selected ? NAVY : d.margin < 0 ? "#dc2626" : d.ach < 95 ? "#d97706" : "#2563eb"} fillOpacity={selected && d.id !== selected ? 0.25 : 0.85} />)}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Bridge({ prev, nw, wd, end }: { prev: number; nw: number; wd: number; end: number }) {
  const data = [
    { name: "전월말", base: 0, v: prev, c: NAVY },
    { name: "+신규", base: prev, v: nw, c: "#16a34a" },
    { name: "−퇴원", base: prev + nw - wd, v: wd, c: "#dc2626" },
    { name: "당월말", base: 0, v: end, c: NAVY },
  ];
  const min = Math.floor((Math.min(prev, end) * 0.9) / 100) * 100;
  return (
    <div className="h-64">
      <ResponsiveContainer>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis domain={[min, "auto"]} tick={{ fontSize: 11 }} allowDataOverflow />
          <Tooltip {...tip} />
          <Bar dataKey="base" stackId="a" fill="transparent" isAnimationActive={false} />
          <Bar dataKey="v" stackId="a" name="명" isAnimationActive={false}>{data.map((d, i) => <Cell key={i} fill={d.c} />)}</Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Trend({ data, unit, color = NAVY }: { data: { ym: string; v: number }[]; unit: string; color?: string }) {
  return (
    <div className="h-48">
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
}

export function ProgramStack({ data, keys, colors }: { data: Record<string, number | string>[]; keys: string[]; colors: string[] }) {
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
}
