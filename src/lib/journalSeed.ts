import type { Prisma } from "@prisma/client";

export const STARTER_CHECKLIST_ITEMS = [
  "Higher timeframe bias confirmed",
  "Key liquidity & session levels marked",
  "Economic news calendar checked",
  "Position size & max risk verified",
  "No emotional or revenge trading",
];

export const STARTER_COLUMNS: Array<{
  name: string;
  key: string;
  type: "TEXT" | "NUMBER" | "DATE" | "TIME" | "IMAGE" | "SELECT" | "TEXTAREA" | "FORMULA";
  options?: string[];
  order: number;
}> = [
  { name: "Date", key: "col_date", type: "DATE", order: 0 },
  { name: "Time", key: "col_time", type: "TIME", order: 1 },
  {
    name: "Instrument",
    key: "col_instrument",
    type: "SELECT",
    options: ["NQ", "ES", "GC", "CL", "EURUSD", "BTCUSD"],
    order: 2,
  },
  {
    name: "Direction",
    key: "col_direction",
    type: "SELECT",
    options: ["Long", "Short"],
    order: 3,
  },
  { name: "Setup", key: "col_setup", type: "TEXT", order: 4 },
  { name: "Risk ($)", key: "col_risk", type: "NUMBER", order: 5 },
  { name: "Net P&L ($)", key: "col_net_pnl", type: "NUMBER", order: 6 },
  {
    name: "Outcome",
    key: "col_outcome",
    type: "SELECT",
    options: ["Win", "Loss", "Breakeven"],
    order: 7,
  },
  { name: "Chart Screenshots", key: "col_charts", type: "IMAGE", order: 8 },
];

export function buildDefaultJournalData(
  userId: string,
  name = "Backtest Journal"
): Prisma.JournalCreateInput {
  return {
    user: { connect: { id: userId } },
    name,
    pnlColumnKey: "col_net_pnl",
    outcomeColumnKey: "col_outcome",
    dateColumnKey: "col_date",
    timeColumnKey: "col_time",
    checklistItems: STARTER_CHECKLIST_ITEMS,
    columns: {
      create: STARTER_COLUMNS.map((col) => ({
        name: col.name,
        key: col.key,
        type: col.type,
        options: col.options ?? undefined,
        order: col.order,
        isVisible: true,
      })),
    },
  };
}
