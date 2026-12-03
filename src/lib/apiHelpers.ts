import { prisma } from "@/lib/prisma";

export async function getOwnedJournal(journalId: string, userId: string) {
  return prisma.journal.findFirst({
    where: { id: journalId, userId },
  });
}
