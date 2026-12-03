import type { JournalDTO, TradeEntryDTO } from "./validators";

export interface KpiSummary {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRatePct: number;
  netPnl: number;
  profitFactor: number | null;
  avgWin: number;
  avgLoss: number;
  maxConsecutiveLosses: number;
}

export interface EquityPoint {
  index: number;
  label: string;
  pnl: number;
  cumulativePnl: number;
}

export interface BucketStat {
  label: string;
  trades: number;
  wins: number;
  winRatePct: number;
  netPnl: number;
}

export interface PropTrackerStats {
  currentBalance: number;
  totalPnl: number;
  remainingDrawdown: number;
  drawdownUsedPct: number;
  highestDayPnl: number;
  consistencyPct: number;
  isConsistencyMet: boolean;
  todayPnl: number;
  dailyLossRemaining: number;
}

function getNumericPnl(
  trade: TradeEntryDTO,
  pnlColumnKey: string | null
): number | null {
  if (!pnlColumnKey) return null;
  const val = trade.data[pnlColumnKey];
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function getTradeDateStr(
  trade: TradeEntryDTO,
  dateColumnKey: string | null
): string {
  if (dateColumnKey && typeof trade.data[dateColumnKey] === "string") {
    const raw = (trade.data[dateColumnKey] as string).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  }
  return trade.createdAt.slice(0, 10);
}

function getTradeTimeStr(
  trade: TradeEntryDTO,
  timeColumnKey: string | null
): string | null {
  if (timeColumnKey && typeof trade.data[timeColumnKey] === "string") {
    const raw = (trade.data[timeColumnKey] as string).trim();
    if (/^\d{1,2}:\d{2}/.test(raw)) return raw;
  }
  return null;
}

export function sortTradesChronologically(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): TradeEntryDTO[] {
  return [...trades].sort((a, b) => {
    const da = getTradeDateStr(a, journal.dateColumnKey);
    const db = getTradeDateStr(b, journal.dateColumnKey);
    if (da !== db) return da.localeCompare(db);
    const ta = getTradeTimeStr(a, journal.timeColumnKey) ?? "";
    const tb = getTradeTimeStr(b, journal.timeColumnKey) ?? "";
    if (ta !== tb) return ta.localeCompare(tb);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function computeKpis(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): KpiSummary {
  const ordered = sortTradesChronologically(trades, journal);
  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let netPnl = 0;
  let currentLossStreak = 0;
  let maxConsecutiveLosses = 0;

  for (const trade of ordered) {
    const pnl = getNumericPnl(trade, journal.pnlColumnKey);
    const outcomeRaw = journal.outcomeColumnKey
      ? String(trade.data[journal.outcomeColumnKey] ?? "").toLowerCase()
      : "";

    let isWin = false;
    let isLoss = false;
    let isBe = false;

    if (outcomeRaw === "win") isWin = true;
    else if (outcomeRaw === "loss") isLoss = true;
    else if (outcomeRaw === "breakeven" || outcomeRaw === "be") isBe = true;
    else if (pnl !== null) {
      if (pnl > 0) isWin = true;
      else if (pnl < 0) isLoss = true;
      else isBe = true;
    }

    if (isWin) {
      wins++;
      currentLossStreak = 0;
    } else if (isLoss) {
      losses++;
      currentLossStreak++;
      if (currentLossStreak > maxConsecutiveLosses) {
        maxConsecutiveLosses = currentLossStreak;
      }
    } else if (isBe) {
      breakevens++;
      currentLossStreak = 0;
    }

    if (pnl !== null) {
      netPnl += pnl;
      if (pnl > 0) grossProfit += pnl;
      else if (pnl < 0) grossLoss += Math.abs(pnl);
    }
  }

  const decided = wins + losses;
  const winRatePct = decided > 0 ? (wins / decided) * 100 : 0;
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : null;
  const avgWin = wins > 0 ? grossProfit / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;

  return {
    totalTrades: trades.length,
    wins,
    losses,
    breakevens,
    winRatePct,
    netPnl,
    profitFactor,
    avgWin,
    avgLoss,
    maxConsecutiveLosses,
  };
}

export function computeEquityCurve(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): EquityPoint[] {
  const ordered = sortTradesChronologically(trades, journal);
  let cumulative = 0;
  const points: EquityPoint[] = [];

  ordered.forEach((trade, idx) => {
    const pnl = getNumericPnl(trade, journal.pnlColumnKey) ?? 0;
    cumulative += pnl;
    points.push({
      index: idx + 1,
      label: getTradeDateStr(trade, journal.dateColumnKey),
      pnl: Math.round(pnl * 100) / 100,
      cumulativePnl: Math.round(cumulative * 100) / 100,
    });
  });

  return points;
}

export function computeTimeAndDayBreakdown(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): { byDay: BucketStat[]; byHour: BucketStat[] } {
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayMap = new Map<number, { trades: number; wins: number; netPnl: number }>();
  for (let d = 1; d <= 5; d++) {
    dayMap.set(d, { trades: 0, wins: 0, netPnl: 0 });
  }

  const hourMap = new Map<number, { trades: number; wins: number; netPnl: number }>();

  for (const trade of trades) {
    const pnl = getNumericPnl(trade, journal.pnlColumnKey) ?? 0;
    const outcomeRaw = journal.outcomeColumnKey
      ? String(trade.data[journal.outcomeColumnKey] ?? "").toLowerCase()
      : "";
    const isWin = outcomeRaw ? outcomeRaw === "win" : pnl > 0;

    const dateStr = getTradeDateStr(trade, journal.dateColumnKey);
    const parsedDate = new Date(`${dateStr}T12:00:00Z`);
    if (!Number.isNaN(parsedDate.getTime())) {
      const dow = parsedDate.getUTCDay();
      const entry = dayMap.get(dow) ?? { trades: 0, wins: 0, netPnl: 0 };
      entry.trades++;
      if (isWin) entry.wins++;
      entry.netPnl += pnl;
      dayMap.set(dow, entry);
    }

    const timeStr = getTradeTimeStr(trade, journal.timeColumnKey);
    if (timeStr) {
      const hour = Number(timeStr.split(":")[0]);
      if (Number.isInteger(hour) && hour >= 0 && hour <= 23) {
        const entry = hourMap.get(hour) ?? { trades: 0, wins: 0, netPnl: 0 };
        entry.trades++;
        if (isWin) entry.wins++;
        entry.netPnl += pnl;
        hourMap.set(hour, entry);
      }
    }
  }

  const byDay: BucketStat[] = Array.from(dayMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([dow, stat]) => ({
      label: dayNames[dow] ?? String(dow),
      trades: stat.trades,
      wins: stat.wins,
      winRatePct: stat.trades > 0 ? (stat.wins / stat.trades) * 100 : 0,
      netPnl: Math.round(stat.netPnl * 100) / 100,
    }));

  const byHour: BucketStat[] = Array.from(hourMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([hour, stat]) => ({
      label: `${String(hour).padStart(2, "0")}:00`,
      trades: stat.trades,
      wins: stat.wins,
      winRatePct: stat.trades > 0 ? (stat.wins / stat.trades) * 100 : 0,
      netPnl: Math.round(stat.netPnl * 100) / 100,
    }));

  return { byDay, byHour };
}

export function computeDailyPnlMap(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): Map<string, { pnl: number; count: number }> {
  const map = new Map<string, { pnl: number; count: number }>();
  for (const trade of trades) {
    const dateStr = getTradeDateStr(trade, journal.dateColumnKey);
    const pnl = getNumericPnl(trade, journal.pnlColumnKey) ?? 0;
    const prev = map.get(dateStr) ?? { pnl: 0, count: 0 };
    map.set(dateStr, { pnl: prev.pnl + pnl, count: prev.count + 1 });
  }
  return map;
}

export function computePropTrackerStats(
  trades: TradeEntryDTO[],
  journal: JournalDTO
): PropTrackerStats | null {
  const rules = journal.propRules;
  if (!rules) return null;

  const ordered = sortTradesChronologically(trades, journal);
  let balance = rules.startingBalance;
  let highWaterMark = rules.startingBalance;

  const dailyTotals = new Map<string, number>();

  for (const trade of ordered) {
    const pnl = getNumericPnl(trade, journal.pnlColumnKey) ?? 0;
    const dateStr = getTradeDateStr(trade, journal.dateColumnKey);
    balance += pnl;
    dailyTotals.set(dateStr, (dailyTotals.get(dateStr) ?? 0) + pnl);

    if (rules.drawdownType === "TRAILING" && balance > highWaterMark) {
      highWaterMark = balance;
    }
  }

  if (rules.drawdownType === "EOD") {
    let eodBalance = rules.startingBalance;
    const sortedDays = Array.from(dailyTotals.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    );
    for (const [, dayPnl] of sortedDays) {
      eodBalance += dayPnl;
      if (eodBalance > highWaterMark) {
        highWaterMark = eodBalance;
      }
    }
  }

  const drawdownFloor = highWaterMark - rules.maxDrawdown;
  const remainingDrawdown = Math.max(0, balance - drawdownFloor);
  const drawdownUsed = Math.max(0, rules.maxDrawdown - remainingDrawdown);
  const drawdownUsedPct =
    rules.maxDrawdown > 0
      ? Math.min(100, (drawdownUsed / rules.maxDrawdown) * 100)
      : 0;

  const totalPnl = balance - rules.startingBalance;
  const highestDayPnl = Math.max(0, ...Array.from(dailyTotals.values()));
  const consistencyPct =
    totalPnl > 0 ? Math.min(100, (highestDayPnl / totalPnl) * 100) : 0;
  const isConsistencyMet =
    totalPnl > 0 && consistencyPct <= rules.consistencyTargetPct;

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayPnl = dailyTotals.get(todayStr) ?? 0;
  const dailyLossRemaining = Math.max(0, rules.dailyLossLimit + Math.min(0, todayPnl));

  return {
    currentBalance: balance,
    totalPnl,
    remainingDrawdown,
    drawdownUsedPct,
    highestDayPnl,
    consistencyPct,
    isConsistencyMet,
    todayPnl,
    dailyLossRemaining,
  };
}
