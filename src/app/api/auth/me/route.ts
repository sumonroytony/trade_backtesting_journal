import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        createdAt: true,
        journals: {
          orderBy: { createdAt: "asc" },
          include: {
            columns: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 401 });
    }

    return NextResponse.json({
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      journals: user.journals,
    });
  } catch (err) {
    console.error("Me error:", err);
    return NextResponse.json(
      { error: "Failed to load user session" },
      { status: 500 }
    );
  }
}
