import { Expense } from "../types";

interface CreateExpenseInput {
  name: string;
  amount: number;
  paidBy: string;
  sharedBy: string[];
  currency?: string;
}

export function createExpense(input: CreateExpenseInput): Expense {
  const { name, amount, paidBy, sharedBy, currency } = input;

  if (!sharedBy.length) {
    throw new Error("Expense must include at least one participant in sharedBy.");
  }

  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    amount,
    paidBy,
    sharedBy,
    currency,
    createdAt: new Date().toISOString(),
  };
}
