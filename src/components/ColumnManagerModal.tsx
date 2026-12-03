"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { COLUMN_TYPES, type ColumnConfigDTO, type ColumnType } from "@/lib/validators";

interface ColumnManagerModalProps {
  columns: ColumnConfigDTO[];
  onCreateColumn: (payload: {
    name: string;
    type: ColumnType;
    options?: string[] | null;
    formula?: string | null;
  }) => Promise<void>;
  onUpdateColumn: (
    columnId: string,
    payload: {
      name?: string;
      options?: string[] | null;
      formula?: string | null;
      isVisible?: boolean;
    }
  ) => Promise<void>;
  onReorderColumns: (orderedIds: string[]) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
  onClose: () => void;
}

const MAX_COLUMNS = 20;

export function ColumnManagerModal({
  columns,
  onCreateColumn,
  onUpdateColumn,
  onReorderColumns,
  onDeleteColumn,
  onClose,
}: ColumnManagerModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<ColumnType>("TEXT");
  const [optionsText, setOptionsText] = useState("");
  const [formulaText, setFormulaText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const numericCols = sorted.filter((c) => c.type === "NUMBER");
  const atLimit = sorted.length >= MAX_COLUMNS;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || atLimit) return;
    setError(null);
    setSaving(true);
    try {
      const options =
        type === "SELECT"
          ? optionsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : null;
      await onCreateColumn({
        name: name.trim(),
        type,
        options,
        formula: type === "FORMULA" ? formulaText.trim() : null,
      });
      setName("");
      setOptionsText("");
      setFormulaText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add column");
    } finally {
      setSaving(false);
    }
  }

  async function moveColumn(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const next = [...sorted];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    await onReorderColumns(next.map((c) => c.id));
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[#283142] bg-[#11151c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#222936] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-100">
              Dynamic Column Manager
            </h2>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium ${
                atLimit
                  ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  : "bg-[#1a202c] text-emerald-400 border border-[#283142]"
              }`}
            >
              {sorted.length} / {MAX_COLUMNS} Columns
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          {/* Add Column Form */}
          <form
            onSubmit={handleAdd}
            className="rounded-xl border border-[#222936] bg-[#0b0e14] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-slate-200">
              Add New Column
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                disabled={atLimit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Column header name"
                className="rounded-lg border border-[#252d3d] bg-[#11151c] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none disabled:opacity-50"
              />
              <select
                disabled={atLimit}
                value={type}
                onChange={(e) => setType(e.target.value as ColumnType)}
                className="rounded-lg border border-[#252d3d] bg-[#11151c] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none disabled:opacity-50"
              >
                {COLUMN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={saving || atLimit || !name.trim()}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-2 text-xs font-medium text-white cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{atLimit ? "20 Column Limit" : "Add Column"}</span>
              </button>
            </div>

            {type === "SELECT" && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  placeholder="Comma-separated options (e.g. Yes, No or A+, A, B)"
                  className="w-full rounded-lg border border-[#252d3d] bg-[#11151c] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                  <span>Presets:</span>
                  {[
                    { label: "Yes / No", value: "Yes, No" },
                    { label: "Win / Loss / BE", value: "Win, Loss, Breakeven" },
                    { label: "Long / Short", value: "Long, Short" },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setOptionsText(preset.value)}
                      className="rounded bg-[#181f2c] px-2 py-0.5 text-slate-200 hover:bg-[#232d40] cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {type === "FORMULA" && (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={formulaText}
                  onChange={(e) => setFormulaText(e.target.value)}
                  placeholder="Formula e.g. {col_net_pnl} / {col_risk}"
                  className="w-full rounded-lg border border-[#252d3d] bg-[#11151c] px-3 py-2 font-mono text-xs text-blue-300 focus:border-emerald-500/60 focus:outline-none"
                />
                {numericCols.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-400">
                    <span>Click to insert key:</span>
                    {numericCols.map((nc) => (
                      <button
                        key={nc.id}
                        type="button"
                        onClick={() =>
                          setFormulaText((f) => `${f}{${nc.key}}`)
                        }
                        className="rounded bg-[#181f2c] px-1.5 py-0.5 font-mono text-blue-300 hover:bg-[#232d40] cursor-pointer"
                      >
                        {nc.name} ({`{${nc.key}}`})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Existing Columns List */}
          <div className="space-y-2">
            {sorted.map((col, idx) => (
              <ColumnRow
                key={col.id}
                column={col}
                isFirst={idx === 0}
                isLast={idx === sorted.length - 1}
                onMoveUp={() => void moveColumn(idx, -1)}
                onMoveDown={() => void moveColumn(idx, 1)}
                onUpdate={(payload) => onUpdateColumn(col.id, payload)}
                onDelete={() => onDeleteColumn(col.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ColumnRow({
  column,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onUpdate,
  onDelete,
}: {
  column: ColumnConfigDTO;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onUpdate: (payload: {
    name?: string;
    options?: string[] | null;
    formula?: string | null;
    isVisible?: boolean;
  }) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [name, setName] = useState(column.name);
  const [optionsText, setOptionsText] = useState(
    (column.options ?? []).join(", ")
  );
  const [formulaText, setFormulaText] = useState(column.formula ?? "");

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#222936] bg-[#0b0e14] px-3 py-2">
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[240px]">
        <span className="rounded bg-[#181f2c] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
          {column.type}
        </span>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() && name.trim() !== column.name) {
              void onUpdate({ name: name.trim() });
            }
          }}
          className="w-40 rounded border border-[#252d3d] bg-[#11151c] px-2 py-1 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
        />

        {column.type === "SELECT" && (
          <input
            type="text"
            value={optionsText}
            onChange={(e) => setOptionsText(e.target.value)}
            onBlur={() => {
              const opts = optionsText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              void onUpdate({ options: opts });
            }}
            placeholder="Options..."
            className="flex-1 min-w-[140px] rounded border border-[#252d3d] bg-[#11151c] px-2 py-1 text-xs text-slate-300 focus:border-emerald-500/60 focus:outline-none"
          />
        )}

        {column.type === "FORMULA" && (
          <input
            type="text"
            value={formulaText}
            onChange={(e) => setFormulaText(e.target.value)}
            onBlur={() => {
              void onUpdate({ formula: formulaText.trim() });
            }}
            placeholder="{col_a} / {col_b}"
            className="flex-1 min-w-[140px] rounded border border-[#252d3d] bg-[#11151c] px-2 py-1 font-mono text-xs text-blue-300 focus:border-emerald-500/60 focus:outline-none"
          />
        )}

        <span className="font-mono text-[10px] text-slate-600">
          {column.key}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => void onUpdate({ isVisible: !column.isVisible })}
          title={column.isVisible ? "Hide column" : "Show column"}
          className="rounded p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white cursor-pointer"
        >
          {column.isVisible ? (
            <Eye className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <EyeOff className="h-3.5 w-3.5 text-slate-600" />
          )}
        </button>
        <button
          type="button"
          disabled={isFirst}
          onClick={onMoveUp}
          title="Move Up"
          className="rounded p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={isLast}
          onClick={onMoveDown}
          title="Move Down"
          className="rounded p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white disabled:opacity-30 cursor-pointer"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void onDelete()}
          title="Delete column"
          className="rounded p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
