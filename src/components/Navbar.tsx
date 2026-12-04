"use client";

import {
  CandlestickChart,
  Columns3,
  Download,
  FolderArchive,
  Loader2,
  LogOut,
  Plus,
  Settings2,
  Upload,
} from "lucide-react";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import type { JournalDTO } from "@/lib/validators";

interface NavbarProps {
  userEmail: string;
  journals: JournalDTO[];
  activeJournalId: string;
  columnCount: number;
  onSelectJournal: (journalId: string) => void;
  onCreateJournal: (name: string) => Promise<void>;
  onDeleteJournal: (journalId: string) => Promise<void>;
  onOpenNewTrade: () => void;
  onOpenColumns: () => void;
  onOpenAnalyticsSettings: () => void;
  onOpenCsvImport: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onExportZip: () => void;
  exportingZip: boolean;
  onLogout: () => void;
}

export function Navbar({
  userEmail,
  journals,
  activeJournalId,
  columnCount,
  onSelectJournal,
  onCreateJournal,
  onDeleteJournal,
  onOpenNewTrade,
  onOpenColumns,
  onOpenAnalyticsSettings,
  onOpenCsvImport,
  onExportCsv,
  onExportJson,
  onExportZip,
  exportingZip,
  onLogout,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#222936] bg-[#0d1017]/95 backdrop-blur-md">
      <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <CandlestickChart className="h-4 w-4" />
            </div>
            <span className="hidden sm:inline text-sm font-semibold tracking-tight text-slate-100">
              EdgeLedger
            </span>
          </div>

          <div className="h-4 w-px bg-[#252d3d]" />

          <WorkspaceSwitcher
            journals={journals}
            activeJournalId={activeJournalId}
            onSelectJournal={onSelectJournal}
            onCreateJournal={onCreateJournal}
            onDeleteJournal={onDeleteJournal}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenNewTrade}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Trade</span>
            <kbd className="hidden md:inline-block rounded bg-emerald-700/80 px-1 py-0.5 font-mono text-[10px] text-emerald-100">
              N
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenColumns}
            className="flex items-center gap-1.5 rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-600 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Columns3 className="h-3.5 w-3.5 text-blue-400" />
            <span>Columns</span>
            <span className="rounded bg-[#222938] px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              {columnCount}/20
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAnalyticsSettings}
            className="flex items-center gap-1.5 rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-600 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Analytics Settings</span>
          </button>

          <div className="flex items-center rounded-lg border border-[#252d3d] bg-[#161b24] overflow-hidden">
            <button
              type="button"
              onClick={onOpenCsvImport}
              title="Import CSV"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-[#1f2633] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden md:inline">Import</span>
            </button>
            <div className="h-4 w-px bg-[#252d3d]" />
            <button
              type="button"
              onClick={onExportCsv}
              title="Export CSV"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-[#1f2633] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden md:inline">CSV</span>
            </button>
            <div className="h-4 w-px bg-[#252d3d]" />
            <button
              type="button"
              onClick={onExportJson}
              title="Export JSON"
              className="px-2 py-1.5 text-xs text-slate-400 hover:bg-[#1f2633] hover:text-slate-200 transition-colors cursor-pointer"
            >
              JSON
            </button>
            <div className="h-4 w-px bg-[#252d3d]" />
            <button
              type="button"
              disabled={exportingZip}
              onClick={onExportZip}
              title="Export Full Backup ZIP (Data + All Images)"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {exportingZip ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FolderArchive className="h-3.5 w-3.5" />
              )}
              <span>{exportingZip ? "Zipping..." : "ZIP + Images"}</span>
            </button>
          </div>

          <div className="hidden lg:flex items-center text-[11px] text-slate-500 pl-1">
            {userEmail}
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className="flex items-center gap-1 rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-rose-500/40 hover:text-rose-300 px-2.5 py-1.5 text-xs text-slate-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
