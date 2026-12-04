"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Table2 } from "lucide-react";
import { exportTradesToCsv } from "@/lib/csv";
import { exportJournalWithImagesZip } from "@/lib/exportZip";
import { Navbar } from "./Navbar";
import { PropTrackerBar } from "./PropTrackerBar";
import { AnalyticsPanel } from "./AnalyticsPanel";
import { TradeTable } from "./TradeTable";
import { PlaybookGallery } from "./PlaybookGallery";
import { TradeModal } from "./TradeModal";
import { ColumnManagerModal } from "./ColumnManagerModal";
import { LightboxModal, type LightboxSlide } from "./LightboxModal";
import { CompareModal } from "./CompareModal";
import { CsvImportModal } from "./CsvImportModal";
import { AnalyticsSettingsModal } from "./AnalyticsSettingsModal";
import type {
  ColumnConfigDTO,
  ColumnType,
  ImageItem,
  JournalDTO,
  PropRules,
  TradeEntryDTO,
} from "@/lib/validators";

interface JournalDashboardProps {
  userEmail: string;
  initialJournals: JournalDTO[];
  initialTrades: TradeEntryDTO[];
}

export function JournalDashboard({
  userEmail,
  initialJournals,
  initialTrades,
}: JournalDashboardProps) {
  const router = useRouter();
  const [journals, setJournals] = useState<JournalDTO[]>(initialJournals);
  const [activeJournalId, setActiveJournalId] = useState<string>(
    initialJournals[0]?.id ?? ""
  );
  const [trades, setTrades] = useState<TradeEntryDTO[]>(initialTrades);
  const [viewMode, setViewMode] = useState<"table" | "gallery">("table");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Modal states
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeEntryDTO | null>(null);
  const [columnsModalOpen, setColumnsModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [lightboxTarget, setLightboxTarget] = useState<{
    tradeId: string;
    imageIdx: number;
  } | null>(null);

  const activeJournal = useMemo(
    () => journals.find((j) => j.id === activeJournalId) ?? journals[0],
    [journals, activeJournalId]
  );

  const activeColumns = useMemo(
    () =>
      [...(activeJournal?.columns ?? [])].sort((a, b) => a.order - b.order),
    [activeJournal]
  );

  // Keyboard shortcut 'N' for New Trade
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (
        tradeModalOpen ||
        columnsModalOpen ||
        settingsModalOpen ||
        csvImportOpen ||
        compareModalOpen ||
        lightboxTarget
      ) {
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setEditingTrade(null);
        setTradeModalOpen(true);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    tradeModalOpen,
    columnsModalOpen,
    settingsModalOpen,
    csvImportOpen,
    compareModalOpen,
    lightboxTarget,
  ]);

  async function handleSelectJournal(journalId: string) {
    setActiveJournalId(journalId);
    setSelectedDate(null);
    setCompareIds([]);
    const res = await fetch(`/api/journals/${journalId}/trades`);
    if (res.ok) {
      const json = (await res.json()) as { trades: TradeEntryDTO[] };
      setTrades(json.trades);
    }
  }

  async function handleCreateJournal(name: string) {
    const res = await fetch("/api/journals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) return;
    const json = (await res.json()) as { journal: JournalDTO };
    setJournals((prev) => [...prev, json.journal]);
    setActiveJournalId(json.journal.id);
    setTrades([]);
    setSelectedDate(null);
    setCompareIds([]);
  }

  async function handleDeleteJournal(journalId: string) {
    const res = await fetch(`/api/journals/${journalId}`, { method: "DELETE" });
    if (!res.ok) return;
    const remaining = journals.filter((j) => j.id !== journalId);
    setJournals(remaining);
    if (activeJournalId === journalId && remaining[0]) {
      await handleSelectJournal(remaining[0].id);
    }
  }

  async function handleUpdateJournal(updates: {
    name?: string;
    pnlColumnKey?: string | null;
    outcomeColumnKey?: string | null;
    dateColumnKey?: string | null;
    timeColumnKey?: string | null;
    propRules?: PropRules | null;
    checklistItems?: string[];
  }) {
    if (!activeJournal) return;
    const res = await fetch(`/api/journals/${activeJournal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) return;
    const json = (await res.json()) as { journal: JournalDTO };
    setJournals((prev) =>
      prev.map((j) => (j.id === json.journal.id ? json.journal : j))
    );
  }

  async function handleCreateColumn(payload: {
    name: string;
    type: ColumnType;
    options?: string[] | null;
    formula?: string | null;
  }) {
    if (!activeJournal) return;
    const res = await fetch(`/api/journals/${activeJournal.id}/columns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as {
      column?: ColumnConfigDTO;
      error?: string;
    };
    if (!res.ok || !json.column) {
      throw new Error(json.error ?? "Failed to create column");
    }
    const newCol = json.column;
    setJournals((prev) =>
      prev.map((j) =>
        j.id === activeJournal.id
          ? { ...j, columns: [...(j.columns ?? []), newCol] }
          : j
      )
    );
  }

  async function handleUpdateColumn(
    columnId: string,
    payload: {
      name?: string;
      options?: string[] | null;
      formula?: string | null;
      isVisible?: boolean;
    }
  ) {
    if (!activeJournal) return;
    const res = await fetch(
      `/api/journals/${activeJournal.id}/columns/${columnId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) return;
    const json = (await res.json()) as { column: ColumnConfigDTO };
    setJournals((prev) =>
      prev.map((j) =>
        j.id === activeJournal.id
          ? {
              ...j,
              columns: (j.columns ?? []).map((c) =>
                c.id === columnId ? json.column : c
              ),
            }
          : j
      )
    );
  }

  async function handleReorderColumns(orderedIds: string[]) {
    if (!activeJournal) return;
    const res = await fetch(`/api/journals/${activeJournal.id}/columns`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds }),
    });
    if (!res.ok) return;
    const json = (await res.json()) as { columns: ColumnConfigDTO[] };
    setJournals((prev) =>
      prev.map((j) =>
        j.id === activeJournal.id ? { ...j, columns: json.columns } : j
      )
    );
  }

  async function handleDeleteColumn(columnId: string) {
    if (!activeJournal) return;
    const res = await fetch(
      `/api/journals/${activeJournal.id}/columns/${columnId}`,
      { method: "DELETE" }
    );
    if (!res.ok) return;
    setJournals((prev) =>
      prev.map((j) =>
        j.id === activeJournal.id
          ? {
              ...j,
              columns: (j.columns ?? []).filter((c) => c.id !== columnId),
            }
          : j
      )
    );
  }

  async function handleSaveTrade(
    data: Record<string, unknown>,
    tradeId?: string
  ) {
    if (!activeJournal) return;
    if (tradeId) {
      const res = await fetch(
        `/api/journals/${activeJournal.id}/trades/${tradeId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data }),
        }
      );
      const json = (await res.json()) as {
        trade?: TradeEntryDTO;
        error?: string;
      };
      if (!res.ok || !json.trade) {
        throw new Error(json.error ?? "Failed to update trade");
      }
      setTrades((prev) =>
        prev.map((t) => (t.id === tradeId ? json.trade! : t))
      );
    } else {
      const res = await fetch(`/api/journals/${activeJournal.id}/trades`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const json = (await res.json()) as {
        trade?: TradeEntryDTO;
        error?: string;
      };
      if (!res.ok || !json.trade) {
        throw new Error(json.error ?? "Failed to create trade");
      }
      setTrades((prev) => [json.trade!, ...prev]);
    }
  }

  async function handleSaveInlineTrade(
    tradeId: string,
    data: Record<string, unknown>
  ) {
    await handleSaveTrade(data, tradeId);
  }

  async function handleQuickAddRow(): Promise<TradeEntryDTO | null> {
    if (!activeJournal) return null;
    const today = new Date().toISOString().slice(0, 10);
    const initialData: Record<string, unknown> = {};
    for (const col of activeColumns) {
      if (col.type === "FORMULA") continue;
      if (col.type === "DATE") initialData[col.key] = today;
      else if (col.type === "IMAGE") initialData[col.key] = [];
      else if (col.type === "NUMBER") initialData[col.key] = null;
      else initialData[col.key] = "";
    }

    const res = await fetch(`/api/journals/${activeJournal.id}/trades`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: initialData }),
    });
    const json = (await res.json()) as { trade?: TradeEntryDTO };
    if (!res.ok || !json.trade) return null;
    setTrades((prev) => [...prev, json.trade!]);
    return json.trade;
  }

  async function handleCopyRow(
    sourceTrade: TradeEntryDTO
  ): Promise<TradeEntryDTO | null> {
    if (!activeJournal) return null;
    const clonedData = structuredClone(sourceTrade.data);
    const res = await fetch(`/api/journals/${activeJournal.id}/trades`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: clonedData }),
    });
    const json = (await res.json()) as { trade?: TradeEntryDTO };
    if (!res.ok || !json.trade) return null;
    setTrades((prev) => {
      const idx = prev.findIndex((t) => t.id === sourceTrade.id);
      if (idx === -1) return [...prev, json.trade!];
      const next = [...prev];
      next.splice(idx + 1, 0, json.trade!);
      return next;
    });
    return json.trade;
  }

  async function handleDeleteTrade(tradeId: string) {
    if (!activeJournal) return;
    const res = await fetch(
      `/api/journals/${activeJournal.id}/trades/${tradeId}`,
      { method: "DELETE" }
    );
    if (!res.ok) return;
    setTrades((prev) => prev.filter((t) => t.id !== tradeId));
    setCompareIds((prev) => prev.filter((id) => id !== tradeId));
  }

  async function handleBulkImport(rows: Array<Record<string, unknown>>) {
    if (!activeJournal) return;
    const res = await fetch(
      `/api/journals/${activeJournal.id}/trades/bulk`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      }
    );
    const json = (await res.json()) as {
      trades?: TradeEntryDTO[];
      error?: string;
    };
    if (!res.ok || !json.trades) {
      throw new Error(json.error ?? "Bulk import failed");
    }
    setTrades(json.trades);
  }

  function handleExportCsv() {
    if (!activeJournal) return;
    const csv = exportTradesToCsv(trades, activeColumns);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeJournal.name.replace(/\s+/g, "_")}_trades.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJson() {
    if (!activeJournal) return;
    const blob = new Blob([JSON.stringify(trades, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeJournal.name.replace(/\s+/g, "_")}_trades.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleExportZip() {
    if (!activeJournal || exportingZip) return;
    setExportingZip(true);
    try {
      await exportJournalWithImagesZip(activeJournal, activeColumns, trades);
    } finally {
      setExportingZip(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const lightboxSlides: LightboxSlide[] = useMemo(() => {
    const imageCols = activeColumns.filter((c) => c.type === "IMAGE");
    if (imageCols.length === 0) return [];
    const slides: LightboxSlide[] = [];
    for (const trade of trades) {
      const imgs = imageCols.flatMap((c) =>
        Array.isArray(trade.data[c.key])
          ? (trade.data[c.key] as ImageItem[])
          : []
      );
      if (imgs.length > 0) {
        const dStr = activeJournal?.dateColumnKey
          ? String(trade.data[activeJournal.dateColumnKey] ?? "")
          : trade.createdAt.slice(0, 10);
        slides.push({
          tradeId: trade.id,
          title: dStr || "Trade Chart",
          images: imgs,
        });
      }
    }
    return slides;
  }, [trades, activeColumns, activeJournal]);

  const compareTrades = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const a = trades.find((t) => t.id === compareIds[0]);
    const b = trades.find((t) => t.id === compareIds[1]);
    return a && b ? ([a, b] as const) : null;
  }, [compareIds, trades]);

  if (!activeJournal) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
        No journal workspace found.
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#090b0f] text-slate-100">
      <Navbar
        userEmail={userEmail}
        journals={journals}
        activeJournalId={activeJournal.id}
        columnCount={activeColumns.length}
        onSelectJournal={(id) => void handleSelectJournal(id)}
        onCreateJournal={handleCreateJournal}
        onDeleteJournal={handleDeleteJournal}
        onOpenNewTrade={() => {
          setEditingTrade(null);
          setTradeModalOpen(true);
        }}
        onOpenColumns={() => setColumnsModalOpen(true)}
        onOpenAnalyticsSettings={() => setSettingsModalOpen(true)}
        onOpenCsvImport={() => setCsvImportOpen(true)}
        onExportCsv={handleExportCsv}
        onExportJson={handleExportJson}
        onExportZip={() => void handleExportZip()}
        exportingZip={exportingZip}
        onLogout={() => void handleLogout()}
      />

      <main className="w-full flex-1 space-y-4 px-4 py-4">
        <PropTrackerBar
          journal={activeJournal}
          trades={trades}
          onUpdateChecklist={(items) =>
            handleUpdateJournal({ checklistItems: items })
          }
          onOpenAnalyticsSettings={() => setSettingsModalOpen(true)}
        />

        <AnalyticsPanel
          journal={activeJournal}
          trades={trades}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        {/* Dual View Switcher */}
        <div className="flex items-center justify-between">
          <div className="inline-flex rounded-lg border border-[#252d3d] bg-[#11151c] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-[#1d2534] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Data Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("gallery")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "gallery"
                  ? "bg-[#1d2534] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Playbook Gallery</span>
            </button>
          </div>
        </div>

        {viewMode === "table" ? (
          <TradeTable
            journal={activeJournal}
            columns={activeColumns}
            trades={trades}
            selectedDate={selectedDate}
            onClearDateFilter={() => setSelectedDate(null)}
            selectedCompareIds={compareIds}
            onToggleCompare={(id) =>
              setCompareIds((prev) =>
                prev.includes(id)
                  ? prev.filter((x) => x !== id)
                  : prev.length < 2
                  ? [...prev, id]
                  : prev
              )
            }
            onOpenCompare={() => setCompareModalOpen(true)}
            onClearCompare={() => setCompareIds([])}
            onEditTradeModal={(t) => {
              setEditingTrade(t);
              setTradeModalOpen(true);
            }}
            onSaveInlineTrade={handleSaveInlineTrade}
            onQuickAddRow={handleQuickAddRow}
            onCopyRow={handleCopyRow}
            onDeleteTrade={handleDeleteTrade}
            onOpenLightbox={(tradeId, imageIdx = 0) =>
              setLightboxTarget({ tradeId, imageIdx })
            }
          />
        ) : (
          <PlaybookGallery
            journal={activeJournal}
            columns={activeColumns}
            trades={trades}
            onOpenLightbox={(tradeId, imageIdx = 0) =>
              setLightboxTarget({ tradeId, imageIdx })
            }
            onEditTrade={(t) => {
              setEditingTrade(t);
              setTradeModalOpen(true);
            }}
          />
        )}
      </main>

      {tradeModalOpen && (
        <TradeModal
          columns={activeColumns}
          editingTrade={editingTrade}
          lastTrade={trades[0] ?? null}
          onSave={handleSaveTrade}
          onClose={() => setTradeModalOpen(false)}
        />
      )}

      {columnsModalOpen && (
        <ColumnManagerModal
          columns={activeColumns}
          onCreateColumn={handleCreateColumn}
          onUpdateColumn={handleUpdateColumn}
          onReorderColumns={handleReorderColumns}
          onDeleteColumn={handleDeleteColumn}
          onClose={() => setColumnsModalOpen(false)}
        />
      )}

      {settingsModalOpen && (
        <AnalyticsSettingsModal
          journal={activeJournal}
          columns={activeColumns}
          onSave={handleUpdateJournal}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}

      {csvImportOpen && (
        <CsvImportModal
          columns={activeColumns}
          onImportRows={handleBulkImport}
          onClose={() => setCsvImportOpen(false)}
        />
      )}

      {compareModalOpen && compareTrades && (
        <CompareModal
          tradeA={compareTrades[0]}
          tradeB={compareTrades[1]}
          columns={activeColumns}
          onClose={() => setCompareModalOpen(false)}
        />
      )}

      {lightboxTarget && lightboxSlides.length > 0 && (
        <LightboxModal
          slides={lightboxSlides}
          initialTradeId={lightboxTarget.tradeId}
          initialImageIndex={lightboxTarget.imageIdx}
          onClose={() => setLightboxTarget(null)}
        />
      )}
    </div>
  );
}
