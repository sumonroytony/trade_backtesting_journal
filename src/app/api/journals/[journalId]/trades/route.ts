import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { createTradeSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ journalId: string }> };

export async function GET(_request: Request, context: RouteContext) {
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

    const trades = await prisma.tradeEntry.findMany({
      where: { journalId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ trades });
  } catch (err) {
    console.error("GET /api/journals/[journalId]/trades error:", err);
    return NextResponse.json(
      { error: "Failed to load trades" },
      { status: 500 }
    );
  }
}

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
    const parsed = createTradeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid trade data" },
        { status: 400 }
      );
    }

    const trade = await prisma.tradeEntry.create({
      data: {
        journalId,
        data: parsed.data.data as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({ trade }, { status: 201 });
  } catch (err) {
    console.error("POST /api/journals/[journalId]/trades error:", err);
    return NextResponse.json(
      { error: "Failed to create trade" },
      { status: 500 }
    );
  }
}
