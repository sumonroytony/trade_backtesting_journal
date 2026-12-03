import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedJournal } from "@/lib/apiHelpers";
import { createColumnSchema, reorderColumnsSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ journalId: string }> };

const MAX_COLUMNS = 20;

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

    const existingCount = await prisma.columnConfig.count({
      where: { journalId },
    });
    if (existingCount >= MAX_COLUMNS) {
      return NextResponse.json(
        { error: `Maximum limit of ${MAX_COLUMNS} columns reached` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createColumnSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid column data" },
        { status: 400 }
      );
    }

    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 20);
    const key = `col_${slug || "field"}_${Date.now().toString(36)}`;

    const column = await prisma.columnConfig.create({
      data: {
        journalId,
        name: parsed.data.name,
        key,
        type: parsed.data.type,
        options:
          parsed.data.options && parsed.data.options.length > 0
            ? (parsed.data.options as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        formula: parsed.data.formula ?? null,
        order: existingCount,
        isVisible: parsed.data.isVisible ?? true,
      },
    });

    return NextResponse.json({ column }, { status: 201 });
  } catch (err) {
    console.error("POST /api/journals/[journalId]/columns error:", err);
    return NextResponse.json(
      { error: "Failed to create column" },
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
    const journal = await getOwnedJournal(journalId, session.userId);
    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = reorderColumnsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid column order payload" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      parsed.data.orderedIds.map((id, index) =>
        prisma.columnConfig.updateMany({
          where: { id, journalId },
          data: { order: index },
        })
      )
    );

    const columns = await prisma.columnConfig.findMany({
      where: { journalId },
      orderBy: { order: "asc" },
    });

    return NextResponse.json({ columns });
  } catch (err) {
    console.error("PATCH /api/journals/[journalId]/columns error:", err);
    return NextResponse.json(
      { error: "Failed to reorder columns" },
      { status: 500 }
    );
  }
}
