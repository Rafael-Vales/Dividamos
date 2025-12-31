import { ParticipantBalance, SettlementTransaction } from "../types";

const roundCurrency = (value: number, decimals = 2) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export function settleDebts(
  balances: ParticipantBalance[],
): SettlementTransaction[] {
  const creditors = balances
    .filter((b) => b.net > 0)
    .map((b) => ({ id: b.participantId, amount: b.net }));

  const debtors = balances
    .filter((b) => b.net < 0)
    .map((b) => ({ id: b.participantId, amount: Math.abs(b.net) }));

  const transactions: SettlementTransaction[] = [];
  let creditorIndex = 0;

  for (const debtor of debtors) {
    let remainingDebt = debtor.amount;

    while (remainingDebt > 0 && creditorIndex < creditors.length) {
      const creditor = creditors[creditorIndex];
      if (creditor.amount <= 0) {
        creditorIndex += 1;
        continue;
      }

      const amountToPay = Math.min(remainingDebt, creditor.amount);
      const rounded = roundCurrency(amountToPay);
      if (rounded <= 0) break;

      transactions.push({
        from: debtor.id,
        to: creditor.id,
        amount: rounded,
      });

      remainingDebt = roundCurrency(remainingDebt - rounded);
      creditor.amount = roundCurrency(creditor.amount - rounded);

      if (creditor.amount <= 0) {
        creditorIndex += 1;
      }
    }
  }

  return transactions;
}
