import { z } from "zod";

export const COLUMN_TYPES = [
  "TEXT",
  "NUMBER",
  "DATE",
  "TIME",
  "IMAGE",
  "SELECT",
  "TEXTAREA",
  "FORMULA",
] as const;

export const columnTypeSchema = z.enum(COLUMN_TYPES);
export type ColumnType = z.infer<typeof columnTypeSchema>;

export const authSchema = z.object({
  email: z.string().trim().min(1, "Username or email is required"),
  password: z.string().min(1, "Password is required"),
});
export type AuthInput = z.infer<typeof authSchema>;

export const propRulesSchema = z.object({
  startingBalance: z.number().positive("Starting balance must be positive"),
  maxDrawdown: z.number().nonnegative("Max drawdown must be 0 or greater"),
  dailyLossLimit: z.number().nonnegative("Daily loss limit must be 0 or greater"),
  consistencyTargetPct: z.number().min(1).max(100),
  drawdownType: z.enum(["EOD", "TRAILING"]),
});
export type PropRules = z.infer<typeof propRulesSchema>;

export const imageItemSchema = z.object({
  label: z.string().trim().min(1).max(40),
  url: z.string().url(),
  displayUrl: z.string().url(),
  thumbUrl: z.string().url(),
  deleteUrl: z.string().url().optional(),
});
export type ImageItem = z.infer<typeof imageItemSchema>;

export const createJournalSchema = z.object({
  name: z.string().trim().min(1, "Journal name is required").max(80),
});
export type CreateJournalInput = z.infer<typeof createJournalSchema>;

export const updateJournalSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  pnlColumnKey: z.string().nullable().optional(),
  outcomeColumnKey: z.string().nullable().optional(),
  dateColumnKey: z.string().nullable().optional(),
  timeColumnKey: z.string().nullable().optional(),
  propRules: propRulesSchema.nullable().optional(),
  checklistItems: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
});
export type UpdateJournalInput = z.infer<typeof updateJournalSchema>;

export const createColumnSchema = z.object({
  name: z.string().trim().min(1, "Column name is required").max(50),
  type: columnTypeSchema,
  options: z.array(z.string().trim().min(1).max(50)).max(30).nullable().optional(),
  formula: z.string().trim().max(200).nullable().optional(),
  isVisible: z.boolean().optional(),
});
export type CreateColumnInput = z.infer<typeof createColumnSchema>;

export const updateColumnSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  options: z.array(z.string().trim().min(1).max(50)).max(30).nullable().optional(),
  formula: z.string().trim().max(200).nullable().optional(),
  isVisible: z.boolean().optional(),
  order: z.number().int().nonnegative().optional(),
});
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;

export const reorderColumnsSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1).max(20),
});

export const tradeDataSchema = z.record(z.string(), z.unknown());

export const createTradeSchema = z.object({
  data: tradeDataSchema,
});
export type CreateTradeInput = z.infer<typeof createTradeSchema>;

export const updateTradeSchema = z.object({
  data: tradeDataSchema,
});
export type UpdateTradeInput = z.infer<typeof updateTradeSchema>;

export const bulkImportTradesSchema = z.object({
  rows: z.array(tradeDataSchema).min(1, "At least one row is required").max(1000),
});
export type BulkImportTradesInput = z.infer<typeof bulkImportTradesSchema>;

export interface ColumnConfigDTO {
  id: string;
  journalId: string;
  name: string;
  key: string;
  type: ColumnType;
  options: string[] | null;
  formula: string | null;
  order: number;
  isVisible: boolean;
  createdAt: string;
}

export interface JournalDTO {
  id: string;
  userId: string;
  name: string;
  pnlColumnKey: string | null;
  outcomeColumnKey: string | null;
  dateColumnKey: string | null;
  timeColumnKey: string | null;
  propRules: PropRules | null;
  checklistItems: string[] | null;
  createdAt: string;
  columns?: ColumnConfigDTO[];
}

export interface TradeEntryDTO {
  id: string;
  journalId: string;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}
