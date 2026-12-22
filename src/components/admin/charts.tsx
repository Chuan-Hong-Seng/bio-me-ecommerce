"use client";

import { useSyncExternalStore } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

/*
 * Dashboard charts. Each chart shows one series, so the card title names it
 * and there is no legend. Colours are fixed hex (SVG attributes), taken from
 * the theme tokens; SERIES is the brand green stepped up in chroma so it
 * reads as a colour, not a grey (checked with the dataviz palette validator).
 */
const SERIES = "#1f8a5c";
const GRID = "#edebe3"; // --color-line-soft
const AXIS = "#6e6c64"; // --color-muted
const INK = "#23221f"; // --color-ink

const tick = { fill: AXIS, fontSize: 11 };
const sgd = (v: number) => `S$${v.toLocaleString("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const sgdShort = (v: number) => (v >= 1000 ? `S$${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}K` : `S$${Math.round(v)}`);
const dayLabel = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  new Date(`${iso}T00:00:00+08:00`).toLocaleDateString("en-SG", { ...opts, timeZone: "Asia/Singapore" });

function TooltipBox({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-[0_4px_16px_rgb(0_0_0/0.08)]">
      <p className="mb-1 font-medium text-ink">{title}</p>
      {rows.map(([k, v]) => (
        <p key={k} className="flex justify-between gap-4 text-ink-soft">
          <span>{k}</span>
          <span className="font-medium text-ink">{v}</span>
        </p>
      ))}
    </div>
  );
}

/** The numbers behind a chart, for screen readers and anyone who prefers a table. */
function DataTable({ head, rows }: { head: [string, string]; rows: [string, string][] }) {
  return (
    <details className="group mt-3 text-xs">
      <summary className="cursor-pointer select-none text-muted hover:text-ink">View as table</summary>
      <table className="mt-2 w-full">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th className="py-1.5 font-medium">{head[0]}</th>
            <th className="py-1.5 text-right font-medium">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-b border-line-soft text-ink-soft">
              <td className="py-1.5">{a}</td>
              <td className="py-1.5 text-right">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export type DailySales = { day: string; revenue: number; orders: number }[];

export function RevenueChart({ data }: { data: DailySales }) {
  return (
    <>
      <div className="h-[210px] min-w-0 sm:h-[260px]" role="img" aria-label={`Daily revenue for the last ${data.length} days`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="day" tickFormatter={(d) => dayLabel(d)} tick={tick} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={28} tickMargin={8} />
            <YAxis tickFormatter={sgdShort} tick={tick} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "#f5f6f0" }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as DailySales[number] | undefined;
                if (!active || !p) return null;
                return (
                  <TooltipBox
                    title={dayLabel(p.day, { weekday: "short", day: "numeric", month: "short" })}
                    rows={[
                      ["Revenue", sgd(p.revenue)],
                      ["Orders", String(p.orders)],
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="revenue" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={["Day", "Revenue"]} rows={data.filter((d) => d.revenue > 0).map((d) => [dayLabel(d.day), sgd(d.revenue)])} />
    </>
  );
}

/** Horizontal bars with the value at each bar's tip. */
type Row = Record<string, string | number>;

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const wideQuery = "(min-width: 768px)";
function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(wideQuery);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function useWideChart() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches, () => false);
}

/** Compact rows for narrow screens, where a chart axis leaves too little room for the bars. */
function MobileBars({ rows, label }: { rows: { name: string; value: string; ratio: number }[]; label: string }) {
  return (
    <ul className="flex flex-col gap-3" aria-label={label}>
      {rows.map((row) => (
        <li key={row.name} className="flex min-w-0 flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[13px] text-ink">{row.name}</span>
            <span className="shrink-0 text-[13px] font-medium tabular-nums text-ink">{row.value}</span>
          </span>
          <span className="h-1.5 overflow-hidden rounded-full bg-blush">
            <span className="block h-full rounded-full bg-[#1f8a5c]" style={{ width: `${Math.max(row.ratio * 100, row.ratio > 0 ? 4 : 0)}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function HBar<T extends Row>({
  data,
  category,
  value,
  format,
  label,
  tooltip,
  labelWidth = 90,
}: {
  labelWidth?: number;
  data: T[];
  category: string;
  value: string;
  format: (v: number) => string;
  label: string;
  tooltip: (row: T) => [string, string][];
}) {
  const height = Math.max(data.length * 40 + 16, 120);
  const max = Math.max(...data.map((row) => Number(row[value]) || 0), 1);
  const wide = useWideChart();
  if (!wide) {
    return (
      <MobileBars
        label={label}
        rows={data.map((row) => ({
          name: titleCase(String(row[category])),
          value: format(Number(row[value]) || 0),
          ratio: (Number(row[value]) || 0) / max,
        }))}
      />
    );
  }
  return (
    <div className="min-w-0" style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data as Row[]} layout="vertical" margin={{ top: 4, right: 64, left: 0, bottom: 4 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey={category}
            tick={{ ...tick, fill: INK, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            width={labelWidth}
            tickFormatter={(v: string) => (v.length > 28 ? `${v.slice(0, 27)}…` : titleCase(v))}
          />
          <Tooltip
            cursor={{ fill: "#f5f6f0" }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as T | undefined;
              if (!active || !p) return null;
              const name = String(p[category]);
              return <TooltipBox title={titleCase(name)} rows={tooltip(p)} />;
            }}
          />
          <Bar dataKey={value} fill={SERIES} radius={[0, 4, 4, 0]} maxBarSize={24} minPointSize={2}>
            <LabelList dataKey={value} position="right" formatter={(v) => format(Number(v))} style={{ fill: INK, fontSize: 12 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export type StatusCounts = { status: string; orders: number }[];

export function StatusChart({ data }: { data: StatusCounts }) {
  return (
    <>
      <HBar
        data={data}
        category="status"
        value="orders"
        format={(v) => String(v)}
        label="Number of orders in each status"
        tooltip={(r) => [["Orders", String(r.orders)]]}
      />
      <DataTable head={["Status", "Orders"]} rows={data.map((d) => [d.status.charAt(0).toUpperCase() + d.status.slice(1), String(d.orders)])} />
    </>
  );
}

export type GoalSales = { goal: string; units: number; revenue: number }[];

export function GoalChart({ data }: { data: GoalSales }) {
  return (
    <>
      <HBar
        data={data}
        category="goal"
        value="revenue"
        format={sgdShort}
        labelWidth={110}
        label="Revenue by shopping goal"
        tooltip={(r) => [
          ["Revenue", sgd(r.revenue)],
          ["Units sold", String(r.units)],
        ]}
      />
      <DataTable head={["Goal", "Revenue"]} rows={data.map((d) => [d.goal, sgd(d.revenue)])} />
    </>
  );
}

export type PaymentSplit = { method: string; orders: number; revenue: number }[];

export function PaymentChart({ data }: { data: PaymentSplit }) {
  return (
    <>
      <HBar
        data={data}
        category="method"
        value="orders"
        format={(v) => String(v)}
        labelWidth={124}
        label="Orders by payment method"
        tooltip={(r) => [
          ["Orders", String(r.orders)],
          ["Revenue", sgd(r.revenue)],
        ]}
      />
      <DataTable head={["Payment method", "Orders"]} rows={data.map((d) => [d.method, String(d.orders)])} />
    </>
  );
}
