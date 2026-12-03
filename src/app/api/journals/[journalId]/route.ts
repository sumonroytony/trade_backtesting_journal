import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { updateJournalSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ journalId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId } = await context.params;
    const journal = await prisma.journal.findFirst({
      where: { id: journalId, userId: session.userId },
      include: {
        columns: { orderBy: { order: "asc" } },
        trades: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ journal });
  } catch (err) {
    console.error("GET /api/journals/[journalId] error:", err);
    return NextResponse.json(
      { error: "Failed to load journal" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId } = await context.params;
    const existing = await getOwnedJournal(journalId, session.userId);
    if (!existing) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateJournalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const data: Prisma.JournalUpdateInput = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.pnlColumnKey !== undefined)
      data.pnlColumnKey = parsed.data.pnlColumnKey;
    if (parsed.data.outcomeColumnKey !== undefined)
      data.outcomeColumnKey = parsed.data.outcomeColumnKey;
    if (parsed.data.dateColumnKey !== undefined)
      data.dateColumnKey = parsed.data.dateColumnKey;
    if (parsed.data.timeColumnKey !== undefined)
      data.timeColumnKey = parsed.data.timeColumnKey;
    if (parsed.data.propRules !== undefined) {
      data.propRules =
        parsed.data.propRules === null
          ? Prisma.JsonNull
          : (parsed.data.propRules as Prisma.InputJsonValue);
    }
    if (parsed.data.checklistItems !== undefined) {
      data.checklistItems = parsed.data.checklistItems as Prisma.InputJsonValue;
    }

    const journal = await prisma.journal.update({
      where: { id: journalId },
      data,
      include: {
        columns: { orderBy: { order: "asc" } },
      },
    });

    return NextResponse.json({ journal });
  } catch (err) {
    console.error("PATCH /api/journals/[journalId] error:", err);
    return NextResponse.json(
      { error: "Failed to update journal" },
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

    const { journalId } = await context.params;
    const existing = await getOwnedJournal(journalId, session.userId);
    if (!existing) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const count = await prisma.journal.count({
      where: { userId: session.userId },
    });
    if (count <= 1) {
      return NextResponse.json(
        { error: "You must keep at least one journal workspace" },
        { status: 400 }
      );
    }

    await prisma.journal.delete({ where: { id: journalId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/journals/[journalId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete journal" },
      { status: 500 }
    );
  }
}
