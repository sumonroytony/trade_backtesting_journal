"use client";

import { X } from "lucide-react";
import { evaluateFormula } from "@/lib/formula";
import type {
  ColumnConfigDTO,
  ImageItem,
  TradeEntryDTO,
} from "@/lib/validators";

interface CompareModalProps {
  tradeA: TradeEntryDTO;
  tradeB: TradeEntryDTO;
  columns: ColumnConfigDTO[];
  onClose: () => void;
}

export function CompareModal({
  tradeA,
  tradeB,
  columns,
  onClose,
}: CompareModalProps) {
  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const imageCols = sorted.filter((c) => c.type === "IMAGE");
  const dataCols = sorted.filter((c) => c.type !== "IMAGE");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-xl border border-[#283142] bg-[#11151c] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#222936] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-100">
            Side-by-Side Trade Comparison
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1a202c] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Split-Screen Charts */}
          {imageCols.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[tradeA, tradeB].map((trade, idx) => {
                const imgs = imageCols.flatMap((col) =>
                  Array.isArray(trade.data[col.key])
                    ? (trade.data[col.key] as ImageItem[])
                    : []
                );
                return (
                  <div
                    key={trade.id}
                    className="rounded-xl border border-[#222936] bg-[#0b0e14] p-3 space-y-2"
                  >
                    <div className="text-xs font-semibold text-slate-300">
                      Trade {idx === 0 ? "A" : "B"} Charts ({imgs.length})
                    </div>
                    {imgs.length === 0 ? (
                      <div className="aspect-video flex items-center justify-center rounded-lg border border-dashed border-[#252d3d] text-xs text-slate-600">
                        No screenshots attached
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {imgs.map((img, i) => (
                          <div key={`${img.url}-${i}`} className="space-y-1">
                            <div className="text-[10px] text-slate-400">
                              {img.label}
                            </div>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.url || img.displayUrl}
                              alt={img.label}
                              className="w-full rounded-lg border border-[#222936] object-contain max-h-72 bg-black"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Column Diff Table */}
          <div className="rounded-xl border border-[#222936] overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#0d1017] border-b border-[#222936]">
                <tr>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 w-1/4">
                    Field
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300 w-[37.5%]">
                    Trade A
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300 w-[37.5%]">
                    Trade B
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c222e]">
                {dataCols.map((col) => {
                  const va =
                    col.type === "FORMULA"
                      ? evaluateFormula(col.formula, tradeA.data)
                      : tradeA.data[col.key];
                  const vb =
                    col.type === "FORMULA"
                      ? evaluateFormula(col.formula, tradeB.data)
                      : tradeB.data[col.key];
                  const strA =
                    va === null || va === undefined || va === ""
                      ? "—"
                      : String(va);
                  const strB =
                    vb === null || vb === undefined || vb === ""
                      ? "—"
                      : String(vb);
                  const differs = strA !== strB;

                  return (
                    <tr
                      key={col.id}
                      className={differs ? "bg-[#151b26]" : "bg-[#0e1219]"}
                    >
                      <td className="px-4 py-2 font-medium text-slate-400">
                        {col.name}
                      </td>
                      <td className="px-4 py-2 text-slate-100 font-mono">
                        {strA}
                      </td>
                      <td className="px-4 py-2 text-slate-100 font-mono">
                        {strB}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
