import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { bulkImportTradesSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ journalId: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { journalId } = await context.params;
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = bulkImportTradesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid CSV import data" },
        { status: 400 }
      );
    }

    const result = await prisma.tradeEntry.createMany({
      data: parsed.data.rows.map((row) => ({
        journalId,
        data: row as Prisma.InputJsonValue,
      })),
    });

    const trades = await prisma.tradeEntry.findMany({
      where: { journalId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      { insertedCount: result.count, trades },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/journals/[journalId]/trades/bulk error:", err);
    return NextResponse.json(
      { error: "Failed to import trades" },
      { status: 500 }
    );
  }
}
