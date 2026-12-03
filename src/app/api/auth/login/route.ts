import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authSchema } from "@/lib/validators";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE,
  signSessionToken,
} from "@/lib/auth";
import { buildDefaultJournalData } from "@/lib/journalSeed";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = authSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;

    const defaultEmail = process.env.DEFAULT_USER_EMAIL?.trim().toLowerCase();
    const defaultPassword = process.env.DEFAULT_USER_PASSWORD;

    let user = await prisma.user.findUnique({ where: { email } });

    const matchesEnvDefault =
      Boolean(defaultEmail && defaultPassword) &&
      email === defaultEmail &&
      password === defaultPassword;

    if (!user) {
      if (!matchesEnvDefault) {
        return NextResponse.json(
          { error: "Invalid username or password" },
          { status: 401 }
        );
      }

      const passwordHash = await hashPassword(password);
      user = await prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: { email, passwordHash },
        });
        await tx.journal.create({
          data: buildDefaultJournalData(createdUser.id, "Backtest Journal"),
        });
        return createdUser;
      });
    } else {
      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        if (matchesEnvDefault) {
          const passwordHash = await hashPassword(password);
          user = await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash },
          });
        } else {
          return NextResponse.json(
            { error: "Invalid username or password" },
            { status: 401 }
          );
        }
      }
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
    });

    const response = NextResponse.json({
      user: { id: user.id, email: user.email },
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Failed to sign in" },
      { status: 500 }
    );
  }
}
