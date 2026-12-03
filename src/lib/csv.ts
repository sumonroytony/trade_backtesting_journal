import { evaluateFormula } from "./formula";
import type { ColumnConfigDTO, TradeEntryDTO } from "./validators";

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = typeof val === "object" ? JSON.stringify(val) : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTradesToCsv(
  trades: TradeEntryDTO[],
  columns: ColumnConfigDTO[]
): string {
  const headers = columns.map((c) => escapeCsvCell(c.name));
  const lines = [headers.join(",")];

  for (const trade of trades) {
    const row = columns.map((col) => {
      if (col.type === "FORMULA") {
        const computed = evaluateFormula(col.formula, trade.data);
        return escapeCsvCell(computed ?? "");
      }
      if (col.type === "IMAGE") {
        const imgs = Array.isArray(trade.data[col.key])
          ? (trade.data[col.key] as Array<{ url?: string }>)
              .map((i) => i.url)
              .filter(Boolean)
              .join(" | ")
          : "";
        return escapeCsvCell(imgs);
      }
      return escapeCsvCell(trade.data[col.key] ?? "");
    });
    lines.push(row.join(","));
  }

  return lines.join("\n");
}

export function parseCsvText(text: string): {
  headers: string[];
  rows: string[][];
} {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i++;
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== "")) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (currentField !== "" || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== "")) {
      rows.push(currentRow);
    }
  }

  if (rows.length === 0) {
    return { headers: [], rows: [] };
  }

  return {
    headers: rows[0],
    rows: rows.slice(1),
  };
}
