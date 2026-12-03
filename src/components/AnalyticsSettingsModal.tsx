"use client";

import { useState } from "react";
import { Loader2, Settings2, X } from "lucide-react";
import type { ColumnConfigDTO, JournalDTO, PropRules } from "@/lib/validators";

interface AnalyticsSettingsModalProps {
  journal: JournalDTO;
  columns: ColumnConfigDTO[];
  onSave: (updates: {
    name: string;
    pnlColumnKey: string | null;
    outcomeColumnKey: string | null;
    dateColumnKey: string | null;
    timeColumnKey: string | null;
    propRules: PropRules | null;
  }) => Promise<void>;
  onClose: () => void;
}

export function AnalyticsSettingsModal({
  journal,
  columns,
  onSave,
  onClose,
}: AnalyticsSettingsModalProps) {
  const [name, setName] = useState(journal.name);
  const [pnlKey, setPnlKey] = useState(journal.pnlColumnKey ?? "");
  const [outcomeKey, setOutcomeKey] = useState(journal.outcomeColumnKey ?? "");
  const [dateKey, setDateKey] = useState(journal.dateColumnKey ?? "");
  const [timeKey, setTimeKey] = useState(journal.timeColumnKey ?? "");

  const [enableProp, setEnableProp] = useState(!!journal.propRules);
  const [startingBalance, setStartingBalance] = useState(
    String(journal.propRules?.startingBalance ?? 50000)
  );
  const [maxDrawdown, setMaxDrawdown] = useState(
    String(journal.propRules?.maxDrawdown ?? 2000)
  );
  const [dailyLossLimit, setDailyLossLimit] = useState(
    String(journal.propRules?.dailyLossLimit ?? 1000)
  );
  const [consistencyTargetPct, setConsistencyTargetPct] = useState(
    String(journal.propRules?.consistencyTargetPct ?? 30)
  );
  const [drawdownType, setDrawdownType] = useState<"EOD" | "TRAILING">(
    journal.propRules?.drawdownType ?? "EOD"
  );
  const [saving, setSaving] = useState(false);

  const numberCols = columns.filter(
    (c) => c.type === "NUMBER" || c.type === "FORMULA"
  );
  const selectCols = columns.filter((c) => c.type === "SELECT");
  const dateCols = columns.filter((c) => c.type === "DATE");
  const timeCols = columns.filter((c) => c.type === "TIME");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim() || journal.name,
        pnlColumnKey: pnlKey || null,
        outcomeColumnKey: outcomeKey || null,
        dateColumnKey: dateKey || null,
        timeColumnKey: timeKey || null,
        propRules: enableProp
          ? {
              startingBalance: Number(startingBalance) || 50000,
              maxDrawdown: Number(maxDrawdown) || 2000,
              dailyLossLimit: Number(dailyLossLimit) || 1000,
              consistencyTargetPct: Number(consistencyTargetPct) || 30,
              drawdownType,
            }
          : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-xl border border-[#283142] bg-[#11151c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#222936] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Workspace &amp; Analytics Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Workspace Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField
              label="Net P&L Column"
              value={pnlKey}
              onChange={setPnlKey}
              options={numberCols}
            />
            <SelectField
              label="Outcome Column (Win/Loss)"
              value={outcomeKey}
              onChange={setOutcomeKey}
              options={selectCols}
            />
            <SelectField
              label="Date Column (Calendar)"
              value={dateKey}
              onChange={setDateKey}
              options={dateCols}
            />
            <SelectField
              label="Time Column (Session)"
              value={timeKey}
              onChange={setTimeKey}
              options={timeCols}
            />
          </div>

          <div className="rounded-xl border border-[#222936] bg-[#0b0e14] p-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">
                Enable Prop Firm Evaluation Tracker
              </span>
              <input
                type="checkbox"
                checked={enableProp}
                onChange={(e) => setEnableProp(e.target.checked)}
                className="h-4 w-4 accent-emerald-500 cursor-pointer"
              />
            </label>

            {enableProp && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#1e2430]">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Starting Balance ($)
                  </label>
                  <input
                    type="number"
                    value={startingBalance}
                    onChange={(e) => setStartingBalance(e.target.value)}
                    className="w-full rounded border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Max Drawdown ($)
                  </label>
                  <input
                    type="number"
                    value={maxDrawdown}
                    onChange={(e) => setMaxDrawdown(e.target.value)}
                    className="w-full rounded border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Daily Loss Limit ($)
                  </label>
                  <input
                    type="number"
                    value={dailyLossLimit}
                    onChange={(e) => setDailyLossLimit(e.target.value)}
                    className="w-full rounded border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Consistency Target (%)
                  </label>
                  <input
                    type="number"
                    value={consistencyTargetPct}
                    onChange={(e) => setConsistencyTargetPct(e.target.value)}
                    className="w-full rounded border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Drawdown Calculation
                  </label>
                  <select
                    value={drawdownType}
                    onChange={(e) =>
                      setDrawdownType(e.target.value as "EOD" | "TRAILING")
                    }
                    className="w-full rounded border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="EOD">End of Day (EOD)</option>
                    <option value="TRAILING">Intraday / Trailing</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#252d3d] bg-[#161b24] px-4 py-2 text-xs font-medium text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ColumnConfigDTO[];
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-300 mb-1.5">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
      >
        <option value="">-- Not mapped --</option>
        {options.map((c) => (
          <option key={c.id} value={c.key}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );
}
