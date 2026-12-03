"use client";

import { useState } from "react";
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
} from "lucide-react";
import { computePropTrackerStats } from "@/lib/analytics";
import type { JournalDTO, TradeEntryDTO } from "@/lib/validators";

interface PropTrackerBarProps {
  journal: JournalDTO;
  trades: TradeEntryDTO[];
  onUpdateChecklist: (items: string[]) => Promise<void>;
  onOpenAnalyticsSettings: () => void;
}

export function PropTrackerBar({
  journal,
  trades,
  onUpdateChecklist,
  onOpenAnalyticsSettings,
}: PropTrackerBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [newItem, setNewItem] = useState("");

  const checklist = journal.checklistItems ?? [];
  const checkedCount = checklist.filter((_, idx) => checkedMap[idx]).length;
  const propStats = computePropTrackerStats(trades, journal);

  function toggleItem(idx: number) {
    setCheckedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    await onUpdateChecklist([...checklist, trimmed]);
    setNewItem("");
  }

  async function handleRemoveItem(idx: number) {
    const next = checklist.filter((_, i) => i !== idx);
    await onUpdateChecklist(next);
  }

  return (
    <div className="rounded-xl border border-[#222936] bg-[#11151c]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
          <span>Pre-Session Checklist</span>
          <span className="rounded-md bg-[#1a202c] border border-[#283142] px-1.5 py-0.5 font-mono text-[10px] text-emerald-400">
            {checkedCount}/{checklist.length}
          </span>
        </button>

        {propStats && journal.propRules ? (
          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <div>
              <span className="text-slate-500 mr-1.5">Balance:</span>
              <span className="font-mono font-semibold text-slate-100">
                ${propStats.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">
                DD Buffer ({journal.propRules.drawdownType}):
              </span>
              <div className="w-24 h-2 rounded-full bg-[#1a202c] overflow-hidden border border-[#252d3d]">
                <div
                  className={`h-full transition-all ${
                    propStats.drawdownUsedPct > 75
                      ? "bg-rose-500"
                      : propStats.drawdownUsedPct > 45
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, 100 - propStats.drawdownUsedPct)}%` }}
                />
              </div>
              <span className="font-mono text-slate-200">
                ${propStats.remainingDrawdown.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </span>
            </div>

            <div>
              <span className="text-slate-500 mr-1.5">Consistency:</span>
              <span
                className={`font-mono font-medium ${
                  propStats.totalPnl <= 0
                    ? "text-slate-400"
                    : propStats.isConsistencyMet
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}
              >
                {propStats.consistencyPct.toFixed(1)}% / {journal.propRules.consistencyTargetPct}%
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAnalyticsSettings}
            className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400/80" />
            <span>Configure Prop Firm Rules</span>
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t border-[#222936] px-4 py-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {checklist.map((item, idx) => {
              const checked = !!checkedMap[idx];
              return (
                <div
                  key={`${idx}-${item}`}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-[#202734] bg-[#0c0f15] px-2.5 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(idx)}
                    className="flex flex-1 items-center gap-2 text-left text-xs cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <span
                      className={
                        checked ? "line-through text-slate-500" : "text-slate-200"
                      }
                    >
                      {item}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddItem} className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add pre-session rule..."
              className="flex-1 rounded-lg border border-[#252d3d] bg-[#0b0e14] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newItem.trim()}
              className="flex items-center gap-1 rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-500 disabled:opacity-40 px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
