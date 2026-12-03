"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ClipboardPaste,
  Copy,
  Edit3,
  GitCompare,
  Loader2,
  Maximize2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { evaluateFormula } from "@/lib/formula";
import { compressImageToWebP } from "@/lib/imageCompress";
import type {
  ColumnConfigDTO,
  ImageItem,
  JournalDTO,
  TradeEntryDTO,
} from "@/lib/validators";

interface TradeTableProps {
  journal: JournalDTO;
  columns: ColumnConfigDTO[];
  trades: TradeEntryDTO[];
  selectedDate: string | null;
  onClearDateFilter: () => void;
  selectedCompareIds: string[];
  onToggleCompare: (tradeId: string) => void;
  onOpenCompare: () => void;
  onClearCompare: () => void;
  onEditTradeModal: (trade: TradeEntryDTO) => void;
  onSaveInlineTrade: (
    tradeId: string,
    data: Record<string, unknown>
  ) => Promise<void>;
  onQuickAddRow: () => Promise<TradeEntryDTO | null>;
  onCopyRow: (trade: TradeEntryDTO) => Promise<TradeEntryDTO | null>;
  onDeleteTrade: (tradeId: string) => Promise<void>;
  onOpenLightbox: (tradeId: string, imageIdx?: number) => void;
}

export function TradeTable({
  journal,
  columns,
  trades,
  selectedDate,
  onClearDateFilter,
  selectedCompareIds,
  onToggleCompare,
  onOpenCompare,
  onClearCompare,
  onEditTradeModal,
  onSaveInlineTrade,
  onQuickAddRow,
  onCopyRow,
  onDeleteTrade,
  onOpenLightbox,
}: TradeTableProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [draftData, setDraftData] = useState<Record<string, unknown>>({});
  const [savingRow, setSavingRow] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingRow, setDeletingRow] = useState(false);

  const visibleColumns = useMemo(
    () =>
      columns
        .filter((c) => c.isVisible)
        .sort((a, b) => a.order - b.order),
    [columns]
  );

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trades.filter((t) => {
      if (selectedDate) {
        const dKey = journal.dateColumnKey;
        const tDate =
          dKey && typeof t.data[dKey] === "string"
            ? (t.data[dKey] as string).slice(0, 10)
            : t.createdAt.slice(0, 10);
        if (tDate !== selectedDate) return false;
      }
      if (!q) return true;
      return visibleColumns.some((col) => {
        if (col.type === "IMAGE") return false;
        const val =
          col.type === "FORMULA"
            ? evaluateFormula(col.formula, t.data)
            : t.data[col.key];
        return String(val ?? "").toLowerCase().includes(q);
      });
    });
  }, [trades, search, selectedDate, journal.dateColumnKey, visibleColumns]);

  const sortedTrades = useMemo(() => {
    if (!sortKey) return filteredTrades;
    const col = visibleColumns.find((c) => c.key === sortKey);
    if (!col) return filteredTrades;

    return [...filteredTrades].sort((a, b) => {
      const va =
        col.type === "FORMULA"
          ? evaluateFormula(col.formula, a.data)
          : a.data[col.key];
      const vb =
        col.type === "FORMULA"
          ? evaluateFormula(col.formula, b.data)
          : b.data[col.key];

      if (col.type === "NUMBER" || col.type === "FORMULA") {
        const na = Number(va ?? -Infinity);
        const nb = Number(vb ?? -Infinity);
        return sortDir === "asc" ? na - nb : nb - na;
      }
      const sa = String(va ?? "");
      const sb = String(vb ?? "");
      return sortDir === "asc" ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [filteredTrades, sortKey, sortDir, visibleColumns]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function startInlineEdit(trade: TradeEntryDTO) {
    setEditingRowId(trade.id);
    setDraftData({ ...trade.data });
  }

  function cancelInlineEdit() {
    setEditingRowId(null);
    setDraftData({});
  }

  async function saveInlineEdit(tradeId: string) {
    setSavingRow(true);
    try {
      const cleaned: Record<string, unknown> = { ...draftData };
      for (const col of visibleColumns) {
        if (col.type === "NUMBER") {
          const v = cleaned[col.key];
          cleaned[col.key] =
            v === "" || v === null || v === undefined ? null : Number(v);
        }
      }
      await onSaveInlineTrade(tradeId, cleaned);
      setEditingRowId(null);
      setDraftData({});
    } finally {
      setSavingRow(false);
    }
  }

  async function handleAddRow() {
    const created = await onQuickAddRow();
    if (created) {
      setSortKey(null);
      startInlineEdit(created);
    }
  }

  async function handleCopyRow(trade: TradeEntryDTO) {
    const copied = await onCopyRow(trade);
    if (copied) {
      setSortKey(null);
      startInlineEdit(copied);
    }
  }

  return (
    <div className="rounded-xl border border-[#222936] bg-[#11151c] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222936] px-4 py-2.5">
        <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search setups, instruments, notes..."
              className="w-full rounded-lg border border-[#252d3d] bg-[#0b0e14] pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          {selectedDate && (
            <button
              type="button"
              onClick={onClearDateFilter}
              className="flex items-center gap-1 rounded-md border border-blue-500/40 bg-blue-500/10 px-2 py-1 text-[11px] text-blue-300 cursor-pointer"
            >
              <span>Date: {selectedDate}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          <span className="text-[11px] text-slate-500 tabular-nums">
            {sortedTrades.length} trade{sortedTrades.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {selectedCompareIds.length > 0 && (
            <>
              <button
                type="button"
                disabled={selectedCompareIds.length !== 2}
                onClick={onOpenCompare}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <GitCompare className="h-3.5 w-3.5" />
                <span>Compare ({selectedCompareIds.length}/2)</span>
              </button>
              <button
                type="button"
                onClick={onClearCompare}
                className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Clear
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => void handleAddRow()}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Row</span>
          </button>
        </div>
      </div>

      {/* Scrollable Table */}
      <div className="overflow-x-auto max-h-[65vh]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20 bg-[#0d1017] border-b border-[#222936]">
            <tr>
              <th className="w-8 px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Cmp
              </th>
              {visibleColumns.map((col) => (
                <th
                  key={col.id}
                  onClick={() => toggleSort(col.key)}
                  className="px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-1">
                    <span>{col.name}</span>
                    <ArrowUpDown className="h-3 w-3 opacity-40 shrink-0" />
                  </div>
                </th>
              ))}
              <th className="sticky right-0 z-20 bg-[#0d1017] border-l border-[#222936] px-2 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c222e]">
            {sortedTrades.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + 2}
                  className="px-4 py-10 text-center text-xs text-slate-500"
                >
                  No trades match your filters. Click &quot;+ Add Row&quot; below to start logging.
                </td>
              </tr>
            ) : (
              sortedTrades.map((trade) => {
                const isChecked = selectedCompareIds.includes(trade.id);
                const isEditing = editingRowId === trade.id;

                return (
                  <tr
                    key={trade.id}
                    className={`group transition-colors ${
                      isEditing
                        ? "bg-[#151c28]"
                        : "hover:bg-[#161c26]/80"
                    }`}
                    onKeyDown={(e) => {
                      if (!isEditing) return;
                      if (e.key === "Escape") {
                        e.preventDefault();
                        cancelInlineEdit();
                      } else if (
                        e.key === "Enter" &&
                        (e.target as HTMLElement).tagName !== "TEXTAREA"
                      ) {
                        e.preventDefault();
                        void saveInlineEdit(trade.id);
                      }
                    }}
                  >
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={!isChecked && selectedCompareIds.length >= 2}
                        onChange={() => onToggleCompare(trade.id)}
                        className="h-3.5 w-3.5 rounded border-slate-600 bg-[#0b0e14] accent-blue-500 cursor-pointer"
                      />
                    </td>

                    {visibleColumns.map((col) => (
                      <td
                        key={col.id}
                        onDoubleClick={() => {
                          if (!isEditing && col.type !== "IMAGE" && col.type !== "FORMULA") {
                            startInlineEdit(trade);
                          }
                        }}
                        className="px-2 py-1.5 text-slate-200"
                      >
                        {isEditing
                          ? renderInlineInput(
                              col,
                              draftData,
                              (val) =>
                                setDraftData((prev) => ({
                                  ...prev,
                                  [col.key]: val,
                                })),
                              (imgIdx) => onOpenLightbox(trade.id, imgIdx)
                            )
                          : renderCell(
                              col,
                              trade,
                              journal,
                              (imgIdx) => onOpenLightbox(trade.id, imgIdx)
                            )}
                      </td>
                    ))}

                    <td
                      className={`sticky right-0 border-l border-[#222936] px-2 py-1.5 text-right whitespace-nowrap ${
                        isEditing
                          ? "bg-[#151c28]"
                          : "bg-[#11151c] group-hover:bg-[#161c26]"
                      }`}
                    >
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={savingRow}
                            onClick={() => void saveInlineEdit(trade.id)}
                            title="Save row (Enter)"
                            className="rounded bg-emerald-600 hover:bg-emerald-500 p-1 text-white cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelInlineEdit}
                            title="Cancel (Esc)"
                            className="rounded bg-[#222938] hover:bg-[#2d364a] p-1 text-slate-300 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTradeModal(trade)}
                            title="Open full modal (upload images)"
                            className="rounded p-1 text-slate-400 hover:bg-[#222938] hover:text-blue-300 cursor-pointer"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startInlineEdit(trade)}
                            title="Edit row inline"
                            className="rounded p-1 text-slate-400 hover:bg-[#222938] hover:text-blue-300 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyRow(trade)}
                            title="Copy & paste as new row"
                            className="rounded p-1 text-slate-400 hover:bg-[#222938] hover:text-emerald-300 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(trade.id)}
                            title="Delete trade"
                            className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Row Footer Button */}
      <button
        type="button"
        onClick={() => void handleAddRow()}
        className="flex w-full items-center justify-center gap-1.5 border-t border-[#222936] bg-[#0d1117] hover:bg-[#141a24] py-2 text-xs font-medium text-emerald-400 transition-colors cursor-pointer"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add Row Below</span>
      </button>

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#283142] bg-[#11151c] p-5 shadow-2xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-100">
                Delete Trade Entry?
              </h3>
              <p className="text-xs text-slate-400">
                Are you sure you want to delete this trade row? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingRow}
                onClick={() => setDeleteTargetId(null)}
                className="rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-500 px-3.5 py-1.5 text-xs font-medium text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingRow}
                onClick={async () => {
                  setDeletingRow(true);
                  try {
                    await onDeleteTrade(deleteTargetId);
                    setDeleteTargetId(null);
                  } finally {
                    setDeletingRow(false);
                  }
                }}
                className="rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                {deletingRow ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InlineImageCell({
  images,
  onChange,
  onOpenImage,
}: {
  images: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  onOpenImage: (idx: number) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadFiles(files: File[]) {
    const remaining = 3 - images.length;
    if (remaining <= 0) return;
    const queue = files
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, remaining);
    if (queue.length === 0) return;

    setUploading(true);
    try {
      const uploaded: ImageItem[] = [];
      for (let i = 0; i < queue.length; i++) {
        const compressed = await compressImageToWebP(queue[i]);
        const formData = new FormData();
        formData.append("file", compressed);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const json = (await res.json()) as {
          url?: string;
          displayUrl?: string;
          thumbUrl?: string;
          deleteUrl?: string;
        };
        if (res.ok && json.url) {
          const chartNum = images.length + uploaded.length + 1;
          uploaded.push({
            label: `Chart ${chartNum}`,
            url: json.url,
            displayUrl: json.displayUrl ?? json.url,
            thumbUrl: json.thumbUrl ?? json.url,
            deleteUrl: json.deleteUrl,
          });
        }
      }
      if (uploaded.length > 0) {
        onChange([...images, ...uploaded]);
      }
    } finally {
      setUploading(false);
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      void uploadFiles(files);
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      {images.slice(0, 3).map((img, idx) => (
        <div
          key={`${img.url}-${idx}`}
          className="relative h-10 w-16 shrink-0 overflow-hidden rounded border border-[#2a3344] bg-[#090b0f] group/img"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenImage(idx);
            }}
            title={`View ${img.label}`}
            className="h-full w-full cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.thumbUrl || img.displayUrl}
              alt={img.label}
              className="h-full w-full object-cover"
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (img.url) {
                void fetch("/api/upload", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ url: img.url }),
                }).catch(() => {});
              }
              onChange(images.filter((_, i) => i !== idx));
            }}
            title="Delete image"
            className="absolute top-0.5 right-0.5 rounded bg-black/80 hover:bg-rose-600 p-0.5 text-white transition-colors cursor-pointer"
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </div>
      ))}

      {images.length < 3 && (
        <div
          tabIndex={0}
          onPaste={handlePaste}
          onClick={() => fileRef.current?.click()}
          title="Click to upload or focus & press Ctrl+V to paste image"
          className="flex h-10 items-center gap-1 rounded border border-dashed border-[#344056] bg-[#0b0e14] hover:border-emerald-500/70 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/50 focus:outline-none px-2 text-[10px] text-slate-300 cursor-pointer select-none"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length > 0) void uploadFiles(files);
              e.target.value = "";
            }}
          />
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          ) : (
            <>
              <ClipboardPaste className="h-3 w-3 text-emerald-400 shrink-0" />
              <span>Paste / +</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function renderInlineInput(
  col: ColumnConfigDTO,
  draftData: Record<string, unknown>,
  onChange: (val: unknown) => void,
  onOpenImage: (idx: number) => void
) {
  if (col.type === "FORMULA") {
    const val = evaluateFormula(col.formula, draftData);
    return (
      <span className="font-mono text-blue-300 tabular-nums">
        {val === null ? "—" : val}
      </span>
    );
  }

  const raw = draftData[col.key];

  if (col.type === "IMAGE") {
    const imgs = Array.isArray(raw) ? (raw as ImageItem[]) : [];
    return (
      <InlineImageCell
        images={imgs}
        onChange={onChange}
        onOpenImage={onOpenImage}
      />
    );
  }

  if (col.type === "SELECT") {
    return (
      <select
        value={String(raw ?? "")}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-[90px] rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 focus:outline-none"
      >
        <option value="">--</option>
        {(col.options ?? []).map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  if (col.type === "DATE") {
    return (
      <input
        type="date"
        value={String(raw ?? "")}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 focus:outline-none"
      />
    );
  }

  if (col.type === "TIME") {
    return (
      <input
        type="time"
        value={String(raw ?? "")}
        onChange={(e) => onChange(e.target.value)}
        className="rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 focus:outline-none"
      />
    );
  }

  if (col.type === "NUMBER") {
    return (
      <input
        type="number"
        step="any"
        value={raw === null || raw === undefined ? "" : String(raw)}
        onChange={(e) => onChange(e.target.value)}
        className="w-24 rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 font-mono text-xs text-slate-100 focus:outline-none"
      />
    );
  }

  if (col.type === "TEXTAREA") {
    return (
      <textarea
        rows={2}
        value={String(raw ?? "")}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-[180px] rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 focus:outline-none"
      />
    );
  }

  return (
    <input
      type="text"
      value={String(raw ?? "")}
      onChange={(e) => onChange(e.target.value)}
      className="w-full min-w-[110px] rounded border border-emerald-500/50 bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 focus:outline-none"
    />
  );
}

function renderCell(
  col: ColumnConfigDTO,
  trade: TradeEntryDTO,
  journal: JournalDTO,
  onOpenImage: (idx: number) => void
) {
  if (col.type === "FORMULA") {
    const val = evaluateFormula(col.formula, trade.data);
    return (
      <span className="font-mono text-blue-300 tabular-nums">
        {val === null ? "—" : val}
      </span>
    );
  }

  const raw = trade.data[col.key];

  if (col.type === "IMAGE") {
    const imgs = Array.isArray(raw) ? (raw as ImageItem[]) : [];
    if (imgs.length === 0) {
      return <span className="text-slate-600">—</span>;
    }
    return (
      <div className="flex items-center gap-1.5">
        {imgs.slice(0, 3).map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenImage(idx);
            }}
            title={`View ${img.label}`}
            className="relative h-10 w-16 overflow-hidden rounded border border-[#2a3344] bg-[#090b0f] hover:border-emerald-400 transition-colors cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.thumbUrl || img.displayUrl}
              alt={img.label}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
    );
  }

  if (col.type === "NUMBER") {
    if (raw === null || raw === undefined || raw === "") {
      return <span className="text-slate-600">—</span>;
    }
    const num = Number(raw);
    const isPnl = col.key === journal.pnlColumnKey;
    const color = !isPnl
      ? "text-slate-200"
      : num > 0
      ? "text-emerald-400 font-semibold"
      : num < 0
      ? "text-rose-400 font-semibold"
      : "text-slate-400";
    return (
      <span className={`font-mono tabular-nums ${color}`}>
        {isPnl && num > 0 ? `+${num}` : num}
      </span>
    );
  }

  if (col.type === "SELECT") {
    const str = String(raw ?? "");
    if (!str) return <span className="text-slate-600">—</span>;
    const lower = str.toLowerCase();
    let badge = "bg-[#1a202c] text-slate-200 border-[#2b3446]";
    if (lower === "win" || lower === "long" || lower === "yes") {
      badge = "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    } else if (lower === "loss" || lower === "short" || lower === "no") {
      badge = "bg-rose-500/15 text-rose-300 border-rose-500/30";
    } else if (lower === "breakeven" || lower === "be") {
      badge = "bg-amber-500/15 text-amber-300 border-amber-500/30";
    }
    return (
      <span
        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${badge}`}
      >
        {str}
      </span>
    );
  }

  const text = String(raw ?? "");
  if (col.type === "TEXTAREA") {
    return text ? (
      <span className="whitespace-pre-wrap line-clamp-2 block max-w-[260px] text-slate-300">
        {text}
      </span>
    ) : (
      <span className="text-slate-600">—</span>
    );
  }

  return text ? (
    <span className="truncate block max-w-[240px]">{text}</span>
  ) : (
    <span className="text-slate-600">—</span>
  );
}
