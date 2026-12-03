"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface CalendarHeatmapProps {
  dailyMap: Map<string, { pnl: number; count: number }>;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

export function CalendarHeatmap({
  dailyMap,
  selectedDate,
  onSelectDate,
}: CalendarHeatmapProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const { days, monthLabel, monthPnl } = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const label = first.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const cells: Array<{
      dateStr: string | null;
      dayNum: number | null;
      pnl: number;
      count: number;
    }> = [];

    for (let i = 0; i < startDow; i++) {
      cells.push({ dateStr: null, dayNum: null, pnl: 0, count: 0 });
    }

    let totalMonthPnl = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${cursor.year}-${String(cursor.month + 1).padStart(
        2,
        "0"
      )}-${String(d).padStart(2, "0")}`;
      const stat = dailyMap.get(dateStr) ?? { pnl: 0, count: 0 };
      totalMonthPnl += stat.pnl;
      cells.push({
        dateStr,
        dayNum: d,
        pnl: stat.pnl,
        count: stat.count,
      });
    }

    return { days: cells, monthLabel: label, monthPnl: totalMonthPnl };
  }, [cursor, dailyMap]);

  function prevMonth() {
    setCursor((c) =>
      c.month === 0
        ? { year: c.year - 1, month: 11 }
        : { year: c.year, month: c.month - 1 }
    );
  }

  function nextMonth() {
    setCursor((c) =>
      c.month === 11
        ? { year: c.year + 1, month: 0 }
        : { year: c.year, month: c.month + 1 }
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prevMonth}
            className="rounded-md border border-[#252d3d] bg-[#161b24] p-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-slate-100 min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            className="rounded-md border border-[#252d3d] bg-[#161b24] p-1 text-slate-300 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2 py-1 text-blue-300 hover:bg-blue-500/20 cursor-pointer"
            >
              <span>Filter: {selectedDate}</span>
              <X className="h-3 w-3" />
            </button>
          )}
          <div className="tabular-nums">
            <span className="text-slate-500 mr-1.5">Month Net:</span>
            <span
              className={`font-mono font-semibold ${
                monthPnl > 0
                  ? "text-emerald-400"
                  : monthPnl < 0
                  ? "text-rose-400"
                  : "text-slate-300"
              }`}
            >
              {monthPnl >= 0 ? "+" : ""}${monthPnl.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((cell, idx) => {
          if (!cell.dateStr) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-16 rounded-lg bg-[#0b0e14]/50 border border-transparent"
              />
            );
          }

          const isSelected = selectedDate === cell.dateStr;
          const hasTrades = cell.count > 0;
          const bgClass = !hasTrades
            ? "bg-[#0d1117] border-[#1d2432] text-slate-500"
            : cell.pnl > 0
            ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-200"
            : cell.pnl < 0
            ? "bg-rose-500/15 border-rose-500/35 text-rose-200"
            : "bg-amber-500/10 border-amber-500/30 text-amber-200";

          return (
            <button
              key={cell.dateStr}
              type="button"
              onClick={() =>
                onSelectDate(isSelected ? null : cell.dateStr)
              }
              className={`h-16 rounded-lg border p-1.5 flex flex-col justify-between text-left transition-all cursor-pointer ${bgClass} ${
                isSelected ? "ring-2 ring-blue-400" : "hover:border-slate-500"
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-mono text-[10px] opacity-80">
                  {cell.dayNum}
                </span>
                {hasTrades && (
                  <span className="text-[9px] opacity-75">
                    {cell.count}t
                  </span>
                )}
              </div>
              {hasTrades && (
                <div className="font-mono text-[11px] font-semibold truncate tabular-nums">
                  {cell.pnl >= 0 ? "+" : ""}${cell.pnl.toFixed(0)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
