"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ClipboardPaste, ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";
import { compressImageToWebP } from "@/lib/imageCompress";
import type { ImageItem } from "@/lib/validators";

interface ImageUploaderProps {
  value: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  isActivePasteTarget?: boolean;
}

const MAX_IMAGES = 3;

export function ImageUploader({
  value,
  onChange,
  isActivePasteTarget = true,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const remaining = MAX_IMAGES - value.length;
      if (remaining <= 0) {
        setError(`Maximum of ${MAX_IMAGES} screenshots allowed per cell`);
        return;
      }

      const queue = files
        .filter((f) => f.type.startsWith("image/"))
        .slice(0, remaining);

      if (queue.length === 0) return;

      setError(null);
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
            error?: string;
          };

          if (!res.ok || !json.url) {
            throw new Error(json.error ?? "Upload failed");
          }

          const chartIndex = value.length + uploaded.length + 1;
          uploaded.push({
            label: `Chart ${chartIndex}`,
            url: json.url,
            displayUrl: json.displayUrl ?? json.url,
            thumbUrl: json.thumbUrl ?? json.url,
            deleteUrl: json.deleteUrl,
          });
        }
        onChange([...value, ...uploaded]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to upload image");
      } finally {
        setUploading(false);
      }
    },
    [value, onChange]
  );

  useEffect(() => {
    if (!isActivePasteTarget) return;
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        void uploadFiles(files);
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isActivePasteTarget, uploadFiles]);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) void uploadFiles(files);
  }

  function updateLabel(idx: number, label: string) {
    const next = value.map((item, i) => (i === idx ? { ...item, label } : item));
    onChange(next);
  }

  function removeItem(idx: number) {
    const target = value[idx];
    if (target?.url) {
      void fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target.url }),
      }).catch(() => {});
    }
    onChange(value.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2.5">
      {value.length < MAX_IMAGES && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-4 text-center transition-colors cursor-pointer ${
            dragOver
              ? "border-emerald-400 bg-emerald-500/10"
              : "border-[#2c3547] bg-[#0b0e14] hover:border-slate-500"
          }`}
        >
          <input
            ref={fileInputRef}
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
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Optimizing WebP &amp; uploading...</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <UploadCloud className="h-4 w-4 text-emerald-400" />
                <span>Drop chart screenshot, click to browse, or</span>
                <span className="inline-flex items-center gap-1 rounded bg-[#181f2c] px-1.5 py-0.5 font-mono text-[10px] text-slate-200 border border-[#2a3344]">
                  <ClipboardPaste className="h-3 w-3 text-blue-400" />
                  Ctrl+V
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                {value.length} / {MAX_IMAGES} screenshots attached (auto-compressed to WebP)
              </p>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
          {error}
        </div>
      )}

      {value.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {value.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              className="rounded-lg border border-[#252d3d] bg-[#0c0f15] p-2 space-y-1.5"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded bg-[#07090d]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.thumbUrl || item.displayUrl}
                  alt={item.label}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  title="Remove screenshot"
                  className="absolute top-1 right-1 rounded bg-black/70 p-1 text-slate-300 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <ImagePlus className="h-3 w-3 text-slate-500 shrink-0" />
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => updateLabel(idx, e.target.value)}
                  placeholder={`Chart ${idx + 1}`}
                  className="w-full rounded border border-[#222936] bg-[#11151c] px-1.5 py-0.5 text-[11px] text-slate-200 focus:border-emerald-500/60 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
