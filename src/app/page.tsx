import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { JournalDashboard } from "@/components/JournalDashboard";
import type {
  ColumnConfigDTO,
  JournalDTO,
  PropRules,
  TradeEntryDTO,
} from "@/lib/validators";

export default async function HomePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const dbJournals = await prisma.journal.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "asc" },
    include: {
      columns: {
        orderBy: { order: "asc" },
      },
    },
  });

  if (dbJournals.length === 0) {
    redirect("/login");
  }

  const firstJournalId = dbJournals[0].id;
  const dbTrades = await prisma.tradeEntry.findMany({
    where: { journalId: firstJournalId },
    orderBy: { createdAt: "desc" },
  });

  const initialJournals: JournalDTO[] = dbJournals.map((j) => ({
    id: j.id,
    userId: j.userId,
    name: j.name,
    pnlColumnKey: j.pnlColumnKey,
    outcomeColumnKey: j.outcomeColumnKey,
    dateColumnKey: j.dateColumnKey,
    timeColumnKey: j.timeColumnKey,
    propRules: (j.propRules as PropRules | null) ?? null,
    checklistItems: (j.checklistItems as string[] | null) ?? null,
    createdAt: j.createdAt.toISOString(),
    columns: j.columns.map(
      (c): ColumnConfigDTO => ({
        id: c.id,
        journalId: c.journalId,
        name: c.name,
        key: c.key,
        type: c.type,
        options: (c.options as string[] | null) ?? null,
        formula: c.formula,
        order: c.order,
        isVisible: c.isVisible,
        createdAt: c.createdAt.toISOString(),
      })
    ),
  }));

  const initialTrades: TradeEntryDTO[] = dbTrades.map((t) => ({
    id: t.id,
    journalId: t.journalId,
    data: (t.data as Record<string, unknown>) ?? {},
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));

  return (
    <JournalDashboard
      userEmail={session.email}
      initialJournals={initialJournals}
      initialTrades={initialTrades}
    />
  );
}
