import JSZip from "jszip";
import { evaluateFormula } from "./formula";
import type {
  ColumnConfigDTO,
  ImageItem,
  JournalDTO,
  TradeEntryDTO,
} from "./validators";

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = typeof val === "object" ? JSON.stringify(val) : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getExtFromMimeOrUrl(mime: string, url: string): string {
  if (mime.includes("webp")) return "webp";
  if (mime.includes("png")) return "png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("gif")) return "gif";
  const match = url.match(/\.(webp|png|jpe?g|gif)(?:\?|$)/i);
  return match ? match[1].toLowerCase() : "webp";
}

export async function exportJournalWithImagesZip(
  journal: JournalDTO,
  columns: ColumnConfigDTO[],
  trades: TradeEntryDTO[]
): Promise<{ totalImages: number; downloadedImages: number }> {
  const zip = new JSZip();
  const imagesFolder = zip.folder("images");
  const sortedCols = [...columns].sort((a, b) => a.order - b.order);

  let totalImages = 0;
  let downloadedImages = 0;

  const csvHeaders = sortedCols.map((c) => escapeCsvCell(c.name));
  const csvLines = [csvHeaders.join(",")];

  const jsonTrades: Array<{
    id: string;
    createdAt: string;
    updatedAt: string;
    data: Record<string, unknown>;
  }> = [];

  for (let tIdx = 0; tIdx < trades.length; tIdx++) {
    const trade = trades[tIdx];
    const clonedData: Record<string, unknown> = { ...trade.data };
    const datePrefix =
      journal.dateColumnKey && typeof trade.data[journal.dateColumnKey] === "string"
        ? (trade.data[journal.dateColumnKey] as string).slice(0, 10)
        : trade.createdAt.slice(0, 10);

    const rowCells: string[] = [];

    for (const col of sortedCols) {
      if (col.type === "FORMULA") {
        const computed = evaluateFormula(col.formula, trade.data);
        rowCells.push(escapeCsvCell(computed ?? ""));
        continue;
      }

      if (col.type === "IMAGE") {
        const imgs = Array.isArray(trade.data[col.key])
          ? (trade.data[col.key] as ImageItem[])
          : [];
        const localPaths: string[] = [];
        const updatedImgs: Array<ImageItem & { localFile?: string }> = [];

        for (let iIdx = 0; iIdx < imgs.length; iIdx++) {
          const img = imgs[iIdx];
          const srcUrl = img.url || img.displayUrl;
          if (!srcUrl) continue;
          totalImages++;

          let localFile: string | undefined;
          try {
            const res = await fetch(srcUrl);
            if (res.ok) {
              const blob = await res.blob();
              const ext = getExtFromMimeOrUrl(blob.type, srcUrl);
              const safeLabel = (img.label || `chart_${iIdx + 1}`)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_+|_+$/g, "");
              const fileName = `trade_${tIdx + 1}_${datePrefix}_${safeLabel || "chart"}_${iIdx + 1}.${ext}`;
              imagesFolder?.file(fileName, blob);
              localFile = `images/${fileName}`;
              localPaths.push(localFile);
              downloadedImages++;
            }
          } catch {
            // Keep original URL if fetch fails
          }

          updatedImgs.push({
            ...img,
            ...(localFile ? { localFile } : {}),
          });
        }

        clonedData[col.key] = updatedImgs;
        rowCells.push(
          escapeCsvCell(
            localPaths.length > 0
              ? localPaths.join(" | ")
              : imgs.map((i) => i.url).join(" | ")
          )
        );
        continue;
      }

      rowCells.push(escapeCsvCell(trade.data[col.key] ?? ""));
    }

    csvLines.push(rowCells.join(","));
    jsonTrades.push({
      id: trade.id,
      createdAt: trade.createdAt,
      updatedAt: trade.updatedAt,
      data: clonedData,
    });
  }

  zip.file("trades.csv", csvLines.join("\n"));
  zip.file(
    "journal.json",
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        journal: {
          id: journal.id,
          name: journal.name,
          pnlColumnKey: journal.pnlColumnKey,
          outcomeColumnKey: journal.outcomeColumnKey,
          dateColumnKey: journal.dateColumnKey,
          timeColumnKey: journal.timeColumnKey,
          propRules: journal.propRules,
          checklistItems: journal.checklistItems,
        },
        columns: sortedCols,
        trades: jsonTrades,
      },
      null,
      2
    )
  );

  const zipBlob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = url;
  const dateTag = new Date().toISOString().slice(0, 10);
  a.download = `${journal.name.replace(/\s+/g, "_")}_backup_${dateTag}.zip`;
  a.click();
  URL.revokeObjectURL(url);

  return { totalImages, downloadedImages };
}
