import { PrismaClient } from "@/generated/prisma/client";
import { mapEvent } from "./eventMapper";

export async function getEvent(prisma: PrismaClient, eventId: string) {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      participants: true,
      expenses: { include: { sharedBy: true } },
    },
  });
  return event ? mapEvent(event) : null;
}

export async function createEvent(prisma: PrismaClient, id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Event name is required.");
  }
  const event = await prisma.event.upsert({
    where: { id },
    update: { name: trimmed },
    create: { id, name: trimmed },
  });
  return event;
}

export async function addParticipant(
  prisma: PrismaClient,
  eventId: string,
  name: string,
) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Participant name is required.");
  }
  return prisma.participant.create({
    data: {
      name: trimmed,
      eventId,
    },
  });
}

export async function removeParticipant(
  prisma: PrismaClient,
  participantId: string,
) {
  return prisma.participant.delete({
    where: { id: participantId },
  });
}

export async function addExpense(
  prisma: PrismaClient,
  eventId: string,
  input: {
    name: string;
    amount: number;
    paidBy: string;
    sharedBy: string[];
  },
) {
  const { name, amount, paidBy, sharedBy } = input;
  if (!name.trim()) throw new Error("Expense name is required.");
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Amount must be greater than 0.");
  }
  if (!paidBy) throw new Error("paidBy is required.");
  if (!sharedBy.length) throw new Error("sharedBy cannot be empty.");

  const expense = await prisma.$transaction(async (tx) => {
    const created = await tx.expense.create({
      data: {
        name: name.trim(),
        amount,
        eventId,
        paidById: paidBy,
      },
    });

    await tx.expenseShare.createMany({
      data: sharedBy.map((participantId) => ({
        expenseId: created.id,
        participantId,
      })),
    });

    return created;
  });

  return expense;
}

export async function removeExpense(prisma: PrismaClient, expenseId: string) {
  return prisma.expense.delete({
    where: { id: expenseId },
  });
}
