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

export async function createEvent(
  prisma: PrismaClient,
  id: string,
  name: string,
  createdById: string,
) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Event name is required.");
  }
  return prisma.$transaction(async (tx) => {
    const existing = await tx.event.findUnique({ where: { id }, select: { id: true } });
    if (existing) {
      const membership = await tx.eventMember.findUnique({
        where: { eventId_userId: { eventId: id, userId: createdById } },
      });
      if (!canEditEvent(membership?.role)) throw new EventAccessDenied();
      return tx.event.update({ where: { id }, data: { name: trimmed } });
    }
    return tx.event.create({
      data: {
        id, name: trimmed, createdById,
        members: { create: { userId: createdById, role: "owner" } },
      },
    });
  });
}

export class EventAccessDenied extends Error {}

export function canEditEvent(role?: string | null) {
  return role === "owner" || role === "editor";
}

export async function listUserEvents(prisma: PrismaClient, userId: string) {
  return prisma.eventMember.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getEventMember(
  prisma: PrismaClient,
  eventId: string,
  userId: string,
) {
  return prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
  });
}

export async function requireEventMember(
  prisma: PrismaClient,
  eventId: string,
  userId: string,
) {
  const membership = await getEventMember(prisma, eventId, userId);
  if (!canEditEvent(membership?.role)) {
    throw new EventAccessDenied();
  }
  return membership;
}

export async function deleteEvent(prisma: PrismaClient, eventId: string, userId: string) {
  const membership = await prisma.eventMember.findUnique({
    where: { eventId_userId: { eventId, userId } },
  });

  if (!membership || membership.role !== "owner") {
    throw new EventAccessDenied();
  }

  await prisma.event.delete({ where: { id: eventId } });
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
  eventId: string,
  participantId: string,
) {
  return prisma.participant.delete({
    where: { id: participantId, eventId },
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
    const people = [...new Set([paidBy, ...sharedBy])];
    const valid = await tx.participant.count({ where: { eventId, id: { in: people } } });
    if (valid !== people.length) throw new EventAccessDenied();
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

export async function removeExpense(prisma: PrismaClient, eventId: string, expenseId: string) {
  return prisma.expense.delete({
    where: { id: expenseId, eventId },
  });
}
