"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ImageItem } from "@/lib/validators";

export interface LightboxSlide {
  tradeId: string;
  title: string;
  images: ImageItem[];
}

interface LightboxModalProps {
  slides: LightboxSlide[];
  initialTradeId: string | null;
  initialImageIndex?: number;
  onClose: () => void;
}

export function LightboxModal({
  slides,
  initialTradeId,
  initialImageIndex = 0,
  onClose,
}: LightboxModalProps) {
  const [tradeIdx, setTradeIdx] = useState(() => {
    const found = slides.findIndex((s) => s.tradeId === initialTradeId);
    return found >= 0 ? found : 0;
  });
  const [imageIdx, setImageIdx] = useState(initialImageIndex);
  const [zoomed, setZoomed] = useState(false);

  const currentSlide = slides[tradeIdx];
  const currentImage = currentSlide?.images[imageIdx] ?? currentSlide?.images[0];

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft") {
        setTradeIdx((idx) => (idx > 0 ? idx - 1 : slides.length - 1));
        setImageIdx(0);
        setZoomed(false);
      } else if (e.key === "ArrowRight") {
        setTradeIdx((idx) => (idx < slides.length - 1 ? idx + 1 : 0));
        setImageIdx(0);
        setZoomed(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, slides.length]);

  if (!currentSlide || !currentImage) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Top Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d1017]/90 px-4 py-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-100">
            {currentSlide.title}
          </span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            Trade {tradeIdx + 1} / {slides.length}
          </span>
        </div>

        {/* Multi-screenshot tabs */}
        <div className="flex items-center gap-1.5">
          {currentSlide.images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              onClick={() => {
                setImageIdx(idx);
                setZoomed(false);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                idx === imageIdx
                  ? "bg-emerald-600 text-white"
                  : "bg-[#171c26] text-slate-300 hover:bg-[#212836]"
              }`}
            >
              {img.label || `Chart ${idx + 1}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title="Toggle Zoom"
            className="flex items-center gap-1 rounded-md border border-white/15 bg-[#161b24] px-2.5 py-1 text-xs text-slate-200 hover:bg-[#1f2633] cursor-pointer"
          >
            {zoomed ? (
              <ZoomOut className="h-3.5 w-3.5" />
            ) : (
              <ZoomIn className="h-3.5 w-3.5" />
            )}
            <span>{zoomed ? "Fit" : "Zoom"}</span>
          </button>

          <a
            href={currentImage.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-md border border-white/15 bg-[#161b24] px-2.5 py-1 text-xs text-slate-200 hover:bg-[#1f2633]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Original</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 bg-[#161b24] p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Image Area */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {slides.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setTradeIdx((idx) => (idx > 0 ? idx - 1 : slides.length - 1));
              setImageIdx(0);
              setZoomed(false);
            }}
            className="fixed left-4 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/70 p-2.5 text-slate-200 hover:bg-black hover:text-white cursor-pointer z-10"
            title="Previous Trade (←)"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={currentImage.url || currentImage.displayUrl}
          alt={currentImage.label}
          onClick={() => setZoomed((z) => !z)}
          className={`rounded-lg border border-white/10 shadow-2xl transition-transform ${
            zoomed
              ? "max-w-none max-h-none w-auto h-auto cursor-zoom-out"
              : "max-h-[88vh] max-w-[94vw] w-auto h-auto object-contain cursor-zoom-in"
          }`}
        />

        {slides.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setTradeIdx((idx) => (idx < slides.length - 1 ? idx + 1 : 0));
              setImageIdx(0);
              setZoomed(false);
            }}
            className="fixed right-4 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/70 p-2.5 text-slate-200 hover:bg-black hover:text-white cursor-pointer z-10"
            title="Next Trade (→)"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
