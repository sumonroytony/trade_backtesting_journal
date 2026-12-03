import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createJournalSchema } from "@/lib/validators";
import { buildDefaultJournalData } from "@/lib/journalSeed";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const journals = await prisma.journal.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "asc" },
      include: {
        columns: {
          orderBy: { order: "asc" },
        },
      },
    });

    return NextResponse.json({ journals });
  } catch (err) {
    console.error("GET /api/journals error:", err);
    return NextResponse.json(
      { error: "Failed to load journals" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createJournalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid journal name" },
        { status: 400 }
      );
    }

    const journal = await prisma.journal.create({
      data: buildDefaultJournalData(session.userId, parsed.data.name),
      include: {
        columns: {
          orderBy: { order: "asc" },
        },
      },
    });

    return NextResponse.json({ journal }, { status: 201 });
  } catch (err) {
    console.error("POST /api/journals error:", err);
    return NextResponse.json(
      { error: "Failed to create journal" },
      { status: 500 }
    );
  }
}
