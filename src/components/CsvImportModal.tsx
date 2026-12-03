"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { parseCsvText } from "@/lib/csv";
import type { ColumnConfigDTO } from "@/lib/validators";

interface CsvImportModalProps {
  columns: ColumnConfigDTO[];
  onImportRows: (rows: Array<Record<string, unknown>>) => Promise<void>;
  onClose: () => void;
}

export function CsvImportModal({
  columns,
  onImportRows,
  onClose,
}: CsvImportModalProps) {
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<number, string>>({});
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const importableCols = columns.filter(
    (c) => c.type !== "IMAGE" && c.type !== "FORMULA"
  );

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const parsed = parseCsvText(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError("CSV file appears empty or invalid.");
        return;
      }
      setHeaders(parsed.headers);
      setRows(parsed.rows);

      // Auto-map matching column names
      const autoMap: Record<number, string> = {};
      parsed.headers.forEach((h, idx) => {
        const match = importableCols.find(
          (c) => c.name.toLowerCase() === h.toLowerCase()
        );
        if (match) autoMap[idx] = match.key;
      });
      setMapping(autoMap);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    setError(null);
    setImporting(true);
    try {
      const mappedRows = rows.map((row) => {
        const obj: Record<string, unknown> = {};
        Object.entries(mapping).forEach(([colIdxStr, targetKey]) => {
          if (!targetKey) return;
          const idx = Number(colIdxStr);
          const rawVal = row[idx] ?? "";
          const targetCol = importableCols.find((c) => c.key === targetKey);
          if (targetCol?.type === "NUMBER") {
            const cleaned = rawVal.replace(/[$,]/g, "");
            const num = Number(cleaned);
            obj[targetKey] =
              cleaned === "" || Number.isNaN(num) ? null : num;
          } else {
            obj[targetKey] = rawVal;
          }
        });
        return obj;
      });

      await onImportRows(mappedRows);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import CSV");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-[#283142] bg-[#11151c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#222936] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Import Trades from CSV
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

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#2b3446] bg-[#0b0e14] p-6 hover:border-emerald-500/50 cursor-pointer">
            <Upload className="h-5 w-5 text-emerald-400" />
            <span className="text-xs text-slate-300">
              Choose a `.csv` file to map and bulk-import
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {headers.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-300">
                Map CSV Columns ({rows.length} rows detected)
              </div>
              <div className="space-y-2">
                {headers.map((header, idx) => (
                  <div
                    key={`${header}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#222936] bg-[#0b0e14] px-3 py-2"
                  >
                    <span className="text-xs text-slate-200 truncate">
                      {header}
                    </span>
                    <select
                      value={mapping[idx] ?? ""}
                      onChange={(e) =>
                        setMapping((m) => ({ ...m, [idx]: e.target.value }))
                      }
                      className="w-56 rounded-lg border border-[#252d3d] bg-[#11151c] px-2.5 py-1.5 text-xs text-slate-100 focus:border-emerald-500/60 focus:outline-none"
                    >
                      <option value="">-- Skip column --</option>
                      {importableCols.map((col) => (
                        <option key={col.id} value={col.key}>
                          {col.name} ({col.type})
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#222936] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#252d3d] bg-[#161b24] px-4 py-2 text-xs font-medium text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || rows.length === 0}
            onClick={() => void handleImport()}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Import {rows.length} Rows</span>
          </button>
        </div>
      </div>
    </div>
  );
}
