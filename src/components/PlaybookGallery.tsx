"use client";

import { Edit3, ImageOff } from "lucide-react";
import type {
  ColumnConfigDTO,
  ImageItem,
  JournalDTO,
  TradeEntryDTO,
} from "@/lib/validators";

interface PlaybookGalleryProps {
  journal: JournalDTO;
  columns: ColumnConfigDTO[];
  trades: TradeEntryDTO[];
  onOpenLightbox: (tradeId: string, imageIdx?: number) => void;
  onEditTrade: (trade: TradeEntryDTO) => void;
}

export function PlaybookGallery({
  journal,
  columns,
  trades,
  onOpenLightbox,
  onEditTrade,
}: PlaybookGalleryProps) {
  const imageCol = columns.find((c) => c.type === "IMAGE");
  const setupCol = columns.find(
    (c) => c.key === "col_setup" || c.name.toLowerCase().includes("setup")
  );
  const instrumentCol = columns.find(
    (c) =>
      c.key === "col_instrument" ||
      c.name.toLowerCase().includes("instrument") ||
      c.name.toLowerCase().includes("symbol")
  );

  if (trades.length === 0) {
    return (
      <div className="rounded-xl border border-[#222936] bg-[#11151c] p-12 text-center text-xs text-slate-500">
        No trades logged yet. Add trades with chart screenshots to review your Playbook Gallery.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {trades.map((trade) => {
        const imgs =
          imageCol && Array.isArray(trade.data[imageCol.key])
            ? (trade.data[imageCol.key] as ImageItem[])
            : [];
        const firstImg = imgs[0];

        const pnlRaw = journal.pnlColumnKey
          ? trade.data[journal.pnlColumnKey]
          : null;
        const pnlNum =
          pnlRaw !== null && pnlRaw !== undefined && pnlRaw !== ""
            ? Number(pnlRaw)
            : null;

        const outcome = journal.outcomeColumnKey
          ? String(trade.data[journal.outcomeColumnKey] ?? "")
          : "";
        const dateStr = journal.dateColumnKey
          ? String(trade.data[journal.dateColumnKey] ?? "")
          : trade.createdAt.slice(0, 10);
        const setup = setupCol ? String(trade.data[setupCol.key] ?? "") : "";
        const instrument = instrumentCol
          ? String(trade.data[instrumentCol.key] ?? "")
          : "";

        return (
          <div
            key={trade.id}
            className="group rounded-xl border border-[#222936] bg-[#11151c] overflow-hidden hover:border-slate-600 transition-colors flex flex-col"
          >
            <div
              onClick={() => firstImg && onOpenLightbox(trade.id, 0)}
              className={`relative aspect-video w-full bg-[#090b0f] overflow-hidden ${
                firstImg ? "cursor-pointer" : ""
              }`}
            >
              {firstImg ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={firstImg.displayUrl || firstImg.thumbUrl}
                    alt={firstImg.label}
                    className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                  {imgs.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                      +{imgs.length - 1} more
                    </span>
                  )}
                </>
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center gap-1 text-slate-600">
                  <ImageOff className="h-5 w-5" />
                  <span className="text-[11px]">No Chart</span>
                </div>
              )}
            </div>

            <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    {instrument && (
                      <span className="font-mono text-xs font-semibold text-slate-100">
                        {instrument}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-slate-500">
                      {dateStr}
                    </span>
                  </div>
                  {setup && (
                    <div className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                      {setup}
                    </div>
                  )}
                </div>

                {outcome && (
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                      outcome.toLowerCase() === "win"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : outcome.toLowerCase() === "loss"
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    {outcome}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#1e2430]">
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    pnlNum === null
                      ? "text-slate-500"
                      : pnlNum > 0
                      ? "text-emerald-400"
                      : pnlNum < 0
                      ? "text-rose-400"
                      : "text-slate-300"
                  }`}
                >
                  {pnlNum === null
                    ? "—"
                    : `${pnlNum >= 0 ? "+" : ""}$${pnlNum.toFixed(2)}`}
                </span>
                <button
                  type="button"
                  onClick={() => onEditTrade(trade)}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-300 cursor-pointer"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
