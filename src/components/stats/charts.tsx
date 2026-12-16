"use client";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { StatsData } from "@/lib/services/public";
import { useI18n } from "@/lib/i18n/client";
import { districtName } from "@/lib/config/districts";
import { violationName } from "@/lib/config/violations";
import { busTypeName } from "@/lib/config/bus-types";
import { Card } from "@/components/ui/card";

/* Validated categorical slots (blue, orange) for the two-series line; ink for single series; reserved status colours for review state. */
const C = { ink: "#141414", s1: "#257de0", s2: "#f47230", grid: "#e7e7e7", axis: "#666666", good: "#0aac23", warn: "#fbb315", bad: "#dc3c3d" };
const axisProps = { stroke: C.axis, fontSize: 12, tickLine: false, axisLine: { stroke: C.grid } } as const;
const tooltipStyle = { contentStyle: { borderRadius: 8, border: "2px solid #141414", fontSize: 13 }, cursor: { fill: "rgba(20,20,20,0.06)" } };

function ChartCard({ title, children, rows, empty, height = 288 }: { title: string; children: React.ReactNode; rows: [string, string | number][]; empty: boolean; height?: number }) {
  const { t } = useI18n();
  return (
    <Card className="p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {empty ? <p className="py-16 text-center text-muted">{t.stats.empty}</p> : <div className="mt-4 w-full" style={{ height }}>{children}</div>}
      {!empty && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-muted">Data table</summary>
          <table className="mt-2 w-full text-left">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-b border-line"><th scope="row" className="py-1 font-medium">{k}</th><td className="py-1 text-right font-mono">{v}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </Card>
  );
}

export function StatsCharts({ data }: { data: StatsData }) {
  const { t, locale } = useI18n();
  const fmtWeek = (w: string) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(w));
  const overTime = data.overTime.map((w) => ({ ...w, label: fmtWeek(w.week) }));
  const districts = data.byDistrict.slice(0, 12).map((d) => ({ name: districtName(d.key, locale), count: d.count }));
  const violations = data.byViolation.map((v) => ({ name: violationName(v.key, locale), count: v.count }));
  const types = data.byBusType.map((b) => ({ name: busTypeName(b.key, locale), count: b.count }));
  const statusColor: Record<string, string> = { approved: C.good, pending: C.warn, rejected: C.bad };
  const statusLabel: Record<string, string> = { approved: t.stats.approved, pending: t.stats.pending, rejected: t.stats.rejected };
  const statuses = data.byStatus.map((s) => ({ key: s.key, name: statusLabel[s.key], count: s.count }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <ChartCard title={t.stats.overTime} empty={!overTime.length} rows={overTime.map((w) => [w.label, `${w.reports} / ${w.reviewed}`])}>
          <ResponsiveContainer>
            <LineChart data={overTime} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip {...tooltipStyle} cursor={{ stroke: C.axis, strokeDasharray: "3 3" }} />
              <Legend wrapperStyle={{ fontSize: 13 }} />
              <Line type="monotone" dataKey="reports" name={t.stats.reports} stroke={C.s1} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="reviewed" name={t.stats.approved} stroke={C.s2} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title={t.stats.byDistrict} height={Math.max(288, districts.length * 30)} empty={!districts.length} rows={districts.map((d) => [d.name, d.count])}>
        <ResponsiveContainer>
          <BarChart data={districts} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={4}>
            <CartesianGrid stroke={C.grid} horizontal={false} />
            <XAxis type="number" allowDecimals={false} {...axisProps} />
            <YAxis type="category" dataKey="name" width={110} interval={0} {...axisProps} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="count" name={t.stats.reports} fill={C.ink} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title={t.stats.byViolation} height={Math.max(288, violations.length * 30)} empty={!violations.length} rows={violations.map((d) => [d.name, d.count])}>
        <ResponsiveContainer>
          <BarChart data={violations} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={4}>
            <CartesianGrid stroke={C.grid} horizontal={false} />
            <XAxis type="number" allowDecimals={false} {...axisProps} />
            <YAxis type="category" dataKey="name" width={170} interval={0} {...axisProps} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="count" name={t.stats.reports} fill={C.ink} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title={t.stats.byType} empty={!types.length} rows={types.map((d) => [d.name, d.count])}>
        <ResponsiveContainer>
          <BarChart data={types} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} {...axisProps} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="count" name={t.stats.reports} fill={C.ink} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title={t.stats.reviewedVsPending} empty={!data.total} rows={statuses.map((s) => [s.name, s.count])}>
        <ResponsiveContainer>
          <BarChart data={statuses} margin={{ top: 20, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} vertical={false} />
            <XAxis dataKey="name" {...axisProps} />
            <YAxis allowDecimals={false} {...axisProps} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="count" name={t.stats.reports} radius={[4, 4, 0, 0]} label={{ position: "top", fill: C.ink, fontSize: 13, fontWeight: 600 }}>
              {statuses.map((s) => <Cell key={s.key} fill={statusColor[s.key]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="lg:col-span-2">
        <ChartCard title={t.stats.accidentTrend} empty={!overTime.some((w) => w.accidents)} rows={overTime.map((w) => [w.label, w.accidents])}>
          <ResponsiveContainer>
            <BarChart data={overTime} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="accidents" name={t.stats.accidents} fill={C.ink} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
