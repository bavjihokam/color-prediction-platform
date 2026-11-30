"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const axis = { stroke: "rgba(255,255,255,0.25)", fontSize: 10 };
const tooltipStyle = {
  background: "#0f1320",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 12,
  fontSize: 12,
  color: "#e8ecf6",
};

export function WalletChart({
  series,
}: {
  series: { label: string; won: number; wagered: number }[];
}) {
  return (
    <div className="h-44 w-full sm:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="wonFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16d39a" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#16d39a" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="wageredFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9b5cff" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#9b5cff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={54} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#aaa" }} />
          <Area type="monotone" dataKey="won" name="Won" stroke="#16d39a" strokeWidth={2} fill="url(#wonFill)" isAnimationActive={false} />
          <Area type="monotone" dataKey="wagered" name="Wagered" stroke="#9b5cff" strokeWidth={2} fill="url(#wageredFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AdminTrendChart({
  chart,
}: {
  chart: { label: string; pool: number; payout: number; rounds: number }[];
}) {
  return (
    <div className="h-48 w-full sm:h-60">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chart} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="poolFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9b5cff" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#9b5cff" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="payoutFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffc857" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#ffc857" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={58} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#aaa" }} />
          <Area type="monotone" dataKey="pool" name="Pool" stroke="#9b5cff" strokeWidth={2} fill="url(#poolFill)" isAnimationActive={false} />
          <Area type="monotone" dataKey="payout" name="Payout" stroke="#ffc857" strokeWidth={2} fill="url(#payoutFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RoundsBarChart({
  chart,
}: {
  chart: { label: string; rounds: number }[];
}) {
  return (
    <div className="h-40 w-full sm:h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={40} allowDecimals={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
          <Bar dataKey="rounds" name="Rounds" fill="#3ddbd9" radius={[5, 5, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const COLORS = ["#ff3b5c", "#16d39a", "#9b5cff"];

export function DistributionChart({
  distribution,
}: {
  distribution: Record<string, number>;
}) {
  const data = ["red", "green", "violet"].map((key) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    value: distribution[key] ?? 0,
  }));
  const hasData = data.some((item) => item.value > 0);
  if (!hasData) {
    return <div className="grid h-48 place-items-center text-xs text-white/30">No settled rounds yet</div>;
  }
  return (
    <div className="h-44 w-full sm:h-48">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={40} outerRadius={60} paddingAngle={3} stroke="none" isAnimationActive={false}>
            {data.map((entry, index) => <Cell key={entry.name} fill={COLORS[index]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11, color: "#aaa" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
