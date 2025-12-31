import { Event, ParticipantBalance } from "../types";

export function calculateBalances(event: Event): ParticipantBalance[] {
  const paidTotals: Record<string, number> = {};
  const shareTotals: Record<string, number> = {};

  event.participants.forEach((p) => {
    paidTotals[p.id] = 0;
    shareTotals[p.id] = 0;
  });

  for (const expense of event.expenses) {
    if (!expense.sharedBy.length) continue;
    const sharePerPerson = expense.amount / expense.sharedBy.length;

    paidTotals[expense.paidBy] = (paidTotals[expense.paidBy] ?? 0) + expense.amount;

    for (const participantId of expense.sharedBy) {
      if (shareTotals[participantId] === undefined) {
        // Ignore participants not present in the event list to avoid corrupting state.
        continue;
      }
      shareTotals[participantId] += sharePerPerson;
    }
  }

  return event.participants.map((participant) => {
    const paid = paidTotals[participant.id] ?? 0;
    const share = shareTotals[participant.id] ?? 0;
    return {
      participantId: participant.id,
      paid,
      share,
      net: paid - share,
    };
  });
}
