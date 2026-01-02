import { Event } from "@/domain";
import { Prisma } from "@/generated/prisma/client";

type EventWithRelations = Prisma.EventGetPayload<{
  include: {
    participants: true;
    expenses: { include: { sharedBy: true } };
  };
}>;

export function mapEvent(event: EventWithRelations): Event {
  return {
    id: event.id,
    name: event.name,
    participants: event.participants.map((p) => ({
      id: p.id,
      name: p.name,
      email: undefined,
      avatarUrl: undefined,
    })),
    expenses: event.expenses.map((expense) => ({
      id: expense.id,
      name: expense.name,
      amount: expense.amount,
      paidBy: expense.paidById,
      sharedBy: expense.sharedBy.map((s) => s.participantId),
      createdAt: expense.createdAt.toISOString(),
    })),
  };
}
