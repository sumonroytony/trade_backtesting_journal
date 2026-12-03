import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { updateColumnSchema } from "@/lib/validators";

type RouteContext = {
  params: Promise<{ journalId: string; columnId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId, columnId } = await context.params;
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const existing = await prisma.columnConfig.findFirst({
      where: { id: columnId, journalId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Column not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateColumnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid column update" },
        { status: 400 }
      );
    }

    const data: Prisma.ColumnConfigUpdateInput = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.isVisible !== undefined)
      data.isVisible = parsed.data.isVisible;
    if (parsed.data.order !== undefined) data.order = parsed.data.order;
    if (parsed.data.formula !== undefined) data.formula = parsed.data.formula;
    if (parsed.data.options !== undefined) {
      data.options =
        parsed.data.options === null
          ? Prisma.JsonNull
          : (parsed.data.options as Prisma.InputJsonValue);
    }

    const column = await prisma.columnConfig.update({
      where: { id: columnId },
      data,
    });

    return NextResponse.json({ column });
  } catch (err) {
    console.error("PATCH /api/journals/[journalId]/columns/[columnId] error:", err);
    return NextResponse.json(
      { error: "Failed to update column" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId, columnId } = await context.params;
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const existing = await prisma.columnConfig.findFirst({
      where: { id: columnId, journalId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Column not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.columnConfig.delete({ where: { id: columnId } });

      const journalUpdates: Prisma.JournalUpdateInput = {};
      if (journal.pnlColumnKey === existing.key) journalUpdates.pnlColumnKey = null;
      if (journal.outcomeColumnKey === existing.key)
        journalUpdates.outcomeColumnKey = null;
      if (journal.dateColumnKey === existing.key)
        journalUpdates.dateColumnKey = null;
      if (journal.timeColumnKey === existing.key)
        journalUpdates.timeColumnKey = null;

      if (Object.keys(journalUpdates).length > 0) {
        await tx.journal.update({
          where: { id: journalId },
          data: journalUpdates,
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/journals/[journalId]/columns/[columnId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete column" },
      { status: 500 }
    );
  }
}
