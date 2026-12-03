"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, FolderPlus, Layers, Plus, Trash2 } from "lucide-react";
import type { JournalDTO } from "@/lib/validators";

interface WorkspaceSwitcherProps {
  journals: JournalDTO[];
  activeJournalId: string;
  onSelectJournal: (journalId: string) => void;
  onCreateJournal: (name: string) => Promise<void>;
  onDeleteJournal: (journalId: string) => Promise<void>;
}

export function WorkspaceSwitcher({
  journals,
  activeJournalId,
  onSelectJournal,
  onCreateJournal,
  onDeleteJournal,
}: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeJournal =
    journals.find((j) => j.id === activeJournalId) ?? journals[0];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setCreating(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    try {
      await onCreateJournal(newName.trim());
      setNewName("");
      setCreating(false);
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg border border-[#252d3d] bg-[#161b24] hover:border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
      >
        <Layers className="h-3.5 w-3.5 text-emerald-400" />
        <span className="max-w-[170px] truncate">
          {activeJournal?.name ?? "Select Journal"}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-72 rounded-xl border border-[#283142] bg-[#11151c] p-1.5 shadow-2xl z-50">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Workspaces ({journals.length})
          </div>

          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {journals.map((j) => {
              const isActive = j.id === activeJournalId;
              return (
                <div
                  key={j.id}
                  className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "text-slate-300 hover:bg-[#1a202c]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectJournal(j.id);
                      setOpen(false);
                    }}
                    className="flex flex-1 items-center gap-2 text-left truncate cursor-pointer"
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? "opacity-100 text-emerald-400" : "opacity-0"
                      }`}
                    />
                    <span className="truncate">{j.name}</span>
                  </button>
                  {journals.length > 1 && (
                    <button
                      type="button"
                      title="Delete workspace"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteJournal(j.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-1.5 border-t border-[#222936] pt-1.5">
            {creating ? (
              <form onSubmit={handleCreate} className="flex gap-1.5 p-1">
                <input
                  type="text"
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Prop Evaluation"
                  className="flex-1 rounded-md border border-[#2b3446] bg-[#0b0e14] px-2 py-1 text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting || !newName.trim()}
                  className="rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-emerald-400 hover:bg-[#1a202c] transition-colors cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Workspace</span>
                <Plus className="h-3 w-3 ml-auto" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
