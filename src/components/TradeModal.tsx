"use client";

import { useEffect, useState } from "react";
import { Copy, Loader2, X } from "lucide-react";
import { evaluateFormula } from "@/lib/formula";
import { ImageUploader } from "./ImageUploader";
import type {
  ColumnConfigDTO,
  ImageItem,
  TradeEntryDTO,
} from "@/lib/validators";

interface TradeModalProps {
  columns: ColumnConfigDTO[];
  editingTrade: TradeEntryDTO | null;
  lastTrade: TradeEntryDTO | null;
  onSave: (data: Record<string, unknown>, tradeId?: string) => Promise<void>;
  onClose: () => void;
}

export function TradeModal({
  columns,
  editingTrade,
  lastTrade,
  onSave,
  onClose,
}: TradeModalProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>(() => {
    if (editingTrade) return { ...editingTrade.data };
    const initial: Record<string, unknown> = {};
    const today = new Date().toISOString().slice(0, 10);
    for (const col of columns) {
      if (col.type === "DATE") initial[col.key] = today;
      else if (col.type === "IMAGE") initial[col.key] = [];
      else initial[col.key] = "";
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedColumns = [...columns].sort((a, b) => a.order - b.order);

  async function submitForm() {
    setError(null);
    setSaving(true);
    try {
      const cleaned: Record<string, unknown> = {};
      for (const col of sortedColumns) {
        if (col.type === "FORMULA") continue;
        const val = formData[col.key];
        if (col.type === "NUMBER") {
          cleaned[col.key] =
            val === "" || val === null || val === undefined ? null : Number(val);
        } else {
          cleaned[col.key] = val;
        }
      }
      await onSave(cleaned, editingTrade?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save trade");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        void submitForm();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  function handleDuplicateLast() {
    if (!lastTrade) return;
    const next = { ...formData };
    for (const col of sortedColumns) {
      if (col.type === "TEXT" || col.type === "SELECT") {
        const prevVal = lastTrade.data[col.key];
        if (prevVal !== undefined && prevVal !== null) {
          next[col.key] = prevVal;
        }
      }
    }
    setFormData(next);
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[#283142] bg-[#11151c] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#222936] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              {editingTrade ? "Edit Trade Entry" : "Log New Trade"}
            </h2>
            <p className="text-[11px] text-slate-400">
              Press <kbd className="font-mono text-slate-300">Ctrl+Enter</kbd> to save ·{" "}
              <kbd className="font-mono text-slate-300">Ctrl+V</kbd> to paste chart
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!editingTrade && lastTrade && (
              <button
                type="button"
                onClick={handleDuplicateLast}
                className="flex items-center gap-1.5 rounded-lg border border-[#283142] bg-[#161b24] hover:border-blue-500/50 px-2.5 py-1.5 text-xs text-blue-300 transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate Last Trade</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitForm();
          }}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sortedColumns.map((col) => {
              const isWide = col.type === "IMAGE" || col.type === "TEXTAREA";
              const rawVal = formData[col.key];

              return (
                <div
                  key={col.id}
                  className={isWide ? "sm:col-span-2" : undefined}
                >
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {col.name}
                    {col.type === "FORMULA" && (
                      <span className="ml-1.5 font-mono text-[10px] text-blue-400">
                        (Auto Formula)
                      </span>
                    )}
                  </label>

                  {col.type === "TEXT" && (
                    <input
                      type="text"
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    />
                  )}

                  {col.type === "NUMBER" && (
                    <input
                      type="number"
                      step="any"
                      value={rawVal === null || rawVal === undefined ? "" : String(rawVal)}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 font-mono text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    />
                  )}

                  {col.type === "DATE" && (
                    <input
                      type="date"
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    />
                  )}

                  {col.type === "TIME" && (
                    <input
                      type="time"
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    />
                  )}

                  {col.type === "SELECT" && (
                    <select
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    >
                      <option value="">Select...</option>
                      {(col.options ?? []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}

                  {col.type === "TEXTAREA" && (
                    <textarea
                      rows={3}
                      value={String(rawVal ?? "")}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, [col.key]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    />
                  )}

                  {col.type === "FORMULA" && (
                    <div className="rounded-lg border border-[#202734] bg-[#0b0e14]/70 px-3 py-2 font-mono text-sm text-blue-300">
                      {evaluateFormula(col.formula, formData) ?? "—"}
                    </div>
                  )}

                  {col.type === "IMAGE" && (
                    <ImageUploader
                      value={Array.isArray(rawVal) ? (rawVal as ImageItem[]) : []}
                      onChange={(imgs) =>
                        setFormData((p) => ({ ...p, [col.key]: imgs }))
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#222936] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-500 px-4 py-2 text-xs font-medium text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{editingTrade ? "Update Trade" : "Save Trade"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
