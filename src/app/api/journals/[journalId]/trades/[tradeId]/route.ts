import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { updateTradeSchema } from "@/lib/validators";

type RouteContext = {
  params: Promise<{ journalId: string; tradeId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId, tradeId } = await context.params;
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const existing = await prisma.tradeEntry.findFirst({
      where: { id: tradeId, journalId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateTradeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid trade data" },
        { status: 400 }
      );
    }

    const trade = await prisma.tradeEntry.update({
      where: { id: tradeId },
      data: {
        data: parsed.data.data as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ trade });
  } catch (err) {
    console.error("PATCH /api/journals/[journalId]/trades/[tradeId] error:", err);
    return NextResponse.json(
      { error: "Failed to update trade" },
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

    const { journalId, tradeId } = await context.params;
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const existing = await prisma.tradeEntry.findFirst({
      where: { id: tradeId, journalId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    await prisma.tradeEntry.delete({ where: { id: tradeId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/journals/[journalId]/trades/[tradeId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete trade" },
      { status: 500 }
    );
  }
}
