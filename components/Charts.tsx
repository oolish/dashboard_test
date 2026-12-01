"use client";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";

const NAVY = "#14284b";
const tip = { contentStyle: { fontSize: 12 } };

export function Spark({ data, color = NAVY }: { data: number[]; color?: string }) {
  return (
    <div className="h-8 w-full">
      <ResponsiveContainer><LineChart data={data.map((v, i) => ({ i, v }))}><Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} /></LineChart></ResponsiveContainer>
    </div>
  );
}

export function RevenueCombo({ data }: { data: { ym: string; actual?: number; budget?: number; prior?: number }[] }) {
  return (
    <div className="h-72">
      <ResponsiveContainer>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="ym" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(2)} />
          <YAxis tick={{ fontSize: 11 }} domain={[0, "auto"]} unit="억" />
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(1)}억` : v)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="actual" name="실적" fill={NAVY} isAnimationActive={false} />
          <Line dataKey="budget" name="예산" stroke="#d97706" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="prior" name="전년" stroke="#64748b" strokeDasharray="5 4" dot={false} connectNulls={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AchievementBars({ data }: { data: { name: string; v: number }[] }) {
  return (
    <div style={{ height: Math.max(260, data.length * 22) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 40 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={[80, 120]} tick={{ fontSize: 11 }} unit="%" />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} interval={0} />
          <Tooltip {...tip} formatter={(v) => (typeof v === "number" ? `${v.toFixed(1)}%` : v)} />
          <ReferenceLine x={100} stroke="#334155" />
          <Bar dataKey="v" name="달성률" isAnimationActive={false}>
            {data.map((d, i) => <Cell key={i} fill={d.v >= 100 ? "#16a34a" : d.v >= 95 ? "#ca8a04" : "#dc2626"} />)}
          </Bar>
        </BarChart>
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
