"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Calendar, ChevronDown, ChevronUp, TrendingUp } from "lucide-react";
import {
  computeDailyPnlMap,
  computeEquityCurve,
  computeKpis,
  computeTimeAndDayBreakdown,
} from "@/lib/analytics";
import { CalendarHeatmap } from "./CalendarHeatmap";
import type { JournalDTO, TradeEntryDTO } from "@/lib/validators";

interface AnalyticsPanelProps {
  journal: JournalDTO;
  trades: TradeEntryDTO[];
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

export function AnalyticsPanel({
  journal,
  trades,
  selectedDate,
  onSelectDate,
}: AnalyticsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<"equity" | "time" | "calendar">(
    "equity"
  );

  const kpis = useMemo(() => computeKpis(trades, journal), [trades, journal]);
  const equityData = useMemo(
    () => computeEquityCurve(trades, journal),
    [trades, journal]
  );
  const { byDay, byHour } = useMemo(
    () => computeTimeAndDayBreakdown(trades, journal),
    [trades, journal]
  );
  const dailyMap = useMemo(
    () => computeDailyPnlMap(trades, journal),
    [trades, journal]
  );

  return (
    <div className="rounded-xl border border-[#222936] bg-[#11151c] overflow-hidden">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#222936]">
        <KpiCell
          label="Total Trades"
          value={String(kpis.totalTrades)}
          sub={`${kpis.wins}W · ${kpis.losses}L · ${kpis.breakevens}BE`}
        />
        <KpiCell
          label="Win Rate"
          value={`${kpis.winRatePct.toFixed(1)}%`}
          accent={kpis.winRatePct >= 50 ? "emerald" : "rose"}
        />
        <KpiCell
          label="Net P&L"
          value={`${kpis.netPnl >= 0 ? "+" : ""}$${kpis.netPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          accent={
            kpis.netPnl > 0 ? "emerald" : kpis.netPnl < 0 ? "rose" : undefined
          }
        />
        <KpiCell
          label="Profit Factor"
          value={
            kpis.profitFactor === null
              ? "—"
              : kpis.profitFactor === Infinity
              ? "∞"
              : kpis.profitFactor.toFixed(2)
          }
          accent={
            kpis.profitFactor && kpis.profitFactor >= 1.5
              ? "emerald"
              : undefined
          }
        />
        <KpiCell
          label="Avg Win / Loss"
          value={`$${kpis.avgWin.toFixed(0)} / $${kpis.avgLoss.toFixed(0)}`}
        />
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Max Loss Streak
            </div>
            <div className="mt-0.5 font-mono text-base font-semibold text-rose-400 tabular-nums">
              {kpis.maxConsecutiveLosses}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? "Collapse charts" : "Expand charts"}
            className="rounded-lg border border-[#252d3d] bg-[#161b24] p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Charts Panel */}
      {expanded && (
        <div className="border-t border-[#222936] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#252d3d] bg-[#0b0e14] p-0.5">
              <TabButton
                active={activeTab === "equity"}
                onClick={() => setActiveTab("equity")}
                icon={<TrendingUp className="h-3.5 w-3.5" />}
                label="Equity Curve"
              />
              <TabButton
                active={activeTab === "time"}
                onClick={() => setActiveTab("time")}
                icon={<BarChart3 className="h-3.5 w-3.5" />}
                label="Time & Day Breakdown"
              />
              <TabButton
                active={activeTab === "calendar"}
                onClick={() => setActiveTab("calendar")}
                icon={<Calendar className="h-3.5 w-3.5" />}
                label="P&L Calendar"
              />
            </div>

            {!journal.pnlColumnKey && (
              <span className="text-[11px] text-amber-400">
                Tip: Map your Net P&amp;L column in Analytics Settings for full metrics.
              </span>
            )}
          </div>

          {activeTab === "equity" && (
            <div className="h-60 w-full">
              {equityData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  Log trades to render your cumulative equity curve.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={equityData}>
                    <defs>
                      <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2735" />
                    <XAxis
                      dataKey="index"
                      tick={{ fill: "#64748b", fontSize: 11 }}
                      axisLine={{ stroke: "#222936" }}
                    />
                    <YAxis
                      tick={{ fill: "#64748b", fontSize: 11 }}
                      axisLine={{ stroke: "#222936" }}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0d1117",
                        borderColor: "#283142",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                      formatter={(value) => [
                        `$${Number(value ?? 0).toFixed(2)}`,
                        "Cumulative P&L",
                      ]}
                      labelFormatter={(idx) => `Trade #${idx}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativePnl"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#eqGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          )}

          {activeTab === "time" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-[#1f2633] bg-[#0b0e14] p-3">
                <div className="text-xs font-medium text-slate-300 mb-2">
                  Net P&amp;L by Day of Week
                </div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byDay}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1c2330" />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#64748b", fontSize: 11 }}
                      />
                      <YAxis
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        tickFormatter={(v) => `$${v}`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0d1117",
                          borderColor: "#283142",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                        formatter={(value) => [
                          `$${Number(value ?? 0).toFixed(2)}`,
                          "Net P&L",
                        ]}
                      />
                      <Bar dataKey="netPnl" radius={[4, 4, 0, 0]}>
                        {byDay.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.netPnl >= 0 ? "#10b981" : "#f43f5e"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-lg border border-[#1f2633] bg-[#0b0e14] p-3">
                <div className="text-xs font-medium text-slate-300 mb-2">
                  Net P&amp;L by Session Hour
                </div>
                <div className="h-48">
                  {byHour.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500">
                      Add trades with a Time column to view hourly breakdown.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={byHour}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1c2330" />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: "#64748b", fontSize: 11 }}
                        />
                        <YAxis
                          tick={{ fill: "#64748b", fontSize: 11 }}
                          tickFormatter={(v) => `$${v}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0d1117",
                            borderColor: "#283142",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                          formatter={(value) => [
                            `$${Number(value ?? 0).toFixed(2)}`,
                            "Net P&L",
                          ]}
                        />
                        <Bar dataKey="netPnl" radius={[4, 4, 0, 0]}>
                          {byHour.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={entry.netPnl >= 0 ? "#3b82f6" : "#f43f5e"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "calendar" && (
            <CalendarHeatmap
              dailyMap={dailyMap}
              selectedDate={selectedDate}
              onSelectDate={onSelectDate}
            />
          )}
        </div>
      )}
    </div>
  );
}

function KpiCell({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "emerald" | "rose";
}) {
  const color =
    accent === "emerald"
      ? "text-emerald-400"
      : accent === "rose"
      ? "text-rose-400"
      : "text-slate-100";
  return (
    <div className="px-4 py-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${color}`}>
        {value}
      </div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
        active
          ? "bg-[#1a2230] text-slate-100 shadow-sm"
          : "text-slate-400 hover:text-slate-200"
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
